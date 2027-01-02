/** The groups of the end-to-end test: what each does and what has to be in the saved file afterwards (038/D4, 065). */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { luaValue, requestText, sendCommand, takeCopy, withPort, type ChannelDeps } from "../../src/channel.ts";
import { configFile, loadConfig, type Config } from "../../src/config.ts";
import { FetchFailure, type WriteRefusal } from "../../src/errors.ts";
import { encodeRequest, MAX_REQUEST_BYTES, type OpenPort, type Port } from "../../src/midi.ts";
import { PPQ } from "../../src/model.ts";
import { parseProject } from "../../src/parse.ts";
import type { Deps } from "../../src/source.ts";
import { notesFor, takeBackClip, writeClip, type NoteInput } from "../../src/write.ts";
import { ssh } from "../../src/ssh.ts";
import { decodeXpj } from "../../src/xpj.ts";
import { callTool } from "./client.ts";
import { clipsOf, difference, expected, type FoundClip } from "./compare.ts";
import { textOf } from "./crash.ts";
import type { Times } from "./report.ts";

/** A group that found something else than expected. */
export class Mismatch extends Error {}

/** What the script of the test says about the MPC, also while something plays or a menu is open. */
export interface State {
  mode: string;
  popup: string;
  playing: boolean;
  record: boolean;
  project: boolean;
}

/** 1303 functions and 89 properties on firmware 3.11.0.12: an empty result of the pass must not pass, nor be kept. */
export const MIN_NAMES = 1300;

/** What the measuring of one recording says (065/design, "Sound"). */
export interface Heard {
  sound: boolean;
  /** dBFS */
  peak: number;
  /** Seconds from the first block of the recording. */
  starts: number[];
  end?: number;
  gaps: number;
}

/**
 * Screen and sound of the MPC. `screen` is the screen or menu of the map that has to be shown, `area` a name there or on
 * every screen; if another one is shown, nothing is sent and the call throws.
 */
export interface Operate {
  state: () => Promise<State>;
  /** Opens a screen by script and waits until the picture is still. */
  show: (mode: string) => Promise<void>;
  tap: (screen: string, area: string) => Promise<void>;
  drag: (screen: string, area: string) => Promise<void>;
  /** Tap on the field, the keys, then Enter or Esc. */
  type: (screen: string, area: string, text: string, end?: "enter" | "esc") => Promise<void>;
  /** Stops whatever plays. */
  stop: () => Promise<void>;
  /** Records while `during` runs; `position` is the second of the recording received last. */
  record: (during: (position: () => number) => Promise<void>) => Promise<Heard>;
}

/** The script of the test refused a call of the script interface. */
export class CallRefused extends Error {
  readonly reason: string;
  constructor(path: string, reason: string) {
    super(`${path}: refused ${reason}`);
    this.reason = reason;
  }
}

/** The pass over the script interface, compared with the kept result. */
export interface PassResult {
  /** Names the MPC has. */
  there: string[];
  gone: string[];
  added: string[];
  /** Names with the text of the error. */
  errors: string[];
}

export type Value = string | number | boolean;

export interface GroupContext {
  /** An entry of the list of calls; `#` in the path takes the first arguments. */
  mpc: (path: string, ...args: (string | number)[]) => Promise<Value | undefined>;
  operate: Operate;
  /** A picture of the area for the report, with the question it has to answer. */
  ask: (screen: string, area: string, question: string) => Promise<void>;
  pass: () => Promise<PassResult>;
  /** Writes allowed. */
  deps: Deps;
  readOnly: Deps;
  /** Has the test project saved and returns the file. */
  save: () => Promise<Buffer>;
  /** False if the app was restarted: nothing is sent to it then. */
  alive: () => Promise<boolean>;
  /** One step of tempo, as a change by someone else. */
  change: () => Promise<void>;
  wait: (ms: number) => Promise<void>;
  /** Times for the report: the median of the answers and the time of the two writes. */
  times: {
    ping?: number;
    state?: number;
    write8?: number;
    write256?: number;
    write256Long?: number;
    write256LongAttempts?: number;
    writeParts?: number;
    writePartsAttempts?: number;
    longWrites?: Times["longWrites"];
  };
  clock: () => number;
}

/** Notes that differ in pitch, start, length and velocity as far as the ranges allow, so that mixed-up values show. */
export function testNotes(count: number, from = 0): NoteInput[] {
  return Array.from({ length: count }, (_, i) => {
    const n = from + i;
    return {
      note: 36 + ((n * 5) % 60),
      start: n * 0.25,
      length: ((n % 7) + 1) / 32,
      velocity: 1 + ((20 + n * 11) % 127),
    };
  });
}

/** The same notes on pads of bank A and B, for a drum track. */
export function testPads(count: number, from = 0): NoteInput[] {
  return testNotes(count, from).map(({ start, length, velocity }, i) => {
    const pad = ((from + i) * 5) % 32;
    return { pad: `${pad < 16 ? "A" : "B"}${String((pad % 16) + 1).padStart(2, "0")}`, start, length, velocity };
  });
}

const check = (difference: string | undefined) => {
  if (difference !== undefined) throw new Mismatch(difference);
};

type Code = WriteRefusal["code"] | "padsNeeded" | "noPads";

async function refused(attempt: Promise<unknown>, code: Code, what: string): Promise<WriteRefusal> {
  try {
    await attempt;
  } catch (err) {
    if (!(err instanceof FetchFailure && err.error.kind === "refused")) throw err;
    const got = err.error.refusal;
    if (got.code !== code) throw new Mismatch(`${what}: expected the refusal "${code}", got "${got.code}"`);
    return got;
  }
  throw new Mismatch(`${what}: expected the refusal "${code}", but it was done`);
}

const clip = (track: string, scene: number, count: number, from = 0, make = testNotes) => {
  const notes = make(count, from);
  const beats = Math.ceil((from + count) / 4);
  return { input: { track, scene, beats, notes }, want: expected(track, scene, notes, beats) };
};

export const median = (values: number[]) => {
  const s = [...values].sort((a, b) => a - b);
  return (s[Math.floor((s.length - 1) / 2)]! + s[Math.ceil((s.length - 1) / 2)]!) / 2;
};

async function timed<T>(clock: () => number, run: () => Promise<T>): Promise<[number, T]> {
  const started = clock();
  const result = await run();
  return [clock() - started, result];
}

/** After the install and the first loading: the answers are timed, and the new script has to be able to copy. */
export async function installGroup(c: GroupContext, ping: () => Promise<void>, state: () => Promise<void>) {
  const times = async (run: () => Promise<void>) => {
    const all: number[] = [];
    for (let i = 0; i < 20; i++) all.push((await timed(c.clock, run))[0]);
    return median(all);
  };
  c.times.ping = await times(ping);
  c.times.state = await times(state);
  // a copy made right after a project was opened is refused (007/D9)
  await c.wait(3000);
  const config = loadConfig(c.deps.env);
  const got = await takeCopy(c.deps as ChannelDeps, config);
  if (got.kind !== "copy") throw new Mismatch(`the installed script makes no copy: ${got.reason}`);
  const tracks = parseProject(decodeXpj(got.copy.xpj)).tracks.map((t) => t.name);
  for (const name of ["Lead", "Lead 2", "DrmSynth", "Drums"])
    if (!tracks.includes(name)) throw new Mismatch(`the copy has no track "${name}"`);
}

async function write(c: GroupContext) {
  const clips = [clip("Lead", 1, 8), clip("Lead 2", 1, 256), clip("DrmSynth", 1, 8)];
  [c.times.write8] = await timed(c.clock, () => writeClip(c.deps, clips[0]!.input));
  [c.times.write256] = await timed(c.clock, () => writeClip(c.deps, clips[1]!.input));
  await writeClip(c.deps, clips[2]!.input);
  check(
    difference(
      clips.map((x) => x.want),
      clipsOf(await c.save()),
    ),
  );
}

/** A note in the first and one in the last beat of a clip of this length. */
const ends = (beats: number): NoteInput[] => [
  { note: 60, start: 0, length: 0.5, velocity: 100 },
  { note: 67, start: beats - 1, length: 0.5, velocity: 90 },
];

/**
 * Whether a message begins a sending of a write: the write in one message, or the first of its parts. Another attempt
 * sends it from the start again.
 */
export function startsAttempt(message: string): boolean {
  const cmd = /^return \{ id = "[^"]*", cmd = "(\w+)"/.exec(message)?.[1];
  return cmd === "write" || (cmd === "part" && /\bk = 1\b/.test(message));
}

/** The port as it is, with every text that is handed to it shown to `seen`, whichever method sends it. */
function watched(open: OpenPort, seen: (text: string) => void): OpenPort {
  return async (waitMs) =>
    new Proxy(await open(waitMs), {
      get: (port, key) => {
        const value: unknown = Reflect.get(port, key);
        if (typeof value !== "function") return value;
        return (...args: unknown[]) => {
          for (const arg of args.flat()) if (typeof arg === "string") seen(arg);
          return Reflect.apply(value, port, args) as unknown;
        };
      },
    });
}

/** 20 free slots on tracks that take note numbers, apart from the slots of the other checks of the long clips. */
const LONG_WRITE_SLOTS: [string, number][] = [
  ...[5, 6, 7, 8].map((scene): [string, number] => ["Lead", scene]),
  ...["DrmSynth", "Keygroup 001"].flatMap((track) =>
    Array.from({ length: 8 }, (_, i): [string, number] => [track, i + 1]),
  ),
];

/** The line with the check sum that ends every message of a write (056/D36), computed here apart from the tool. */
function withSum(id: string, text: string, off = 0): string {
  const body = `${text}\n`;
  let sum = 0;
  for (const b of Buffer.from(body, "utf8")) sum = (sum * 31 + b) % 2147483647;
  return `${body}--sum ${id} ${sum + off}`;
}

/** Sends the script what the tool never sends and expects the refusal that ends the exchange (056/AK32). */
async function refusedRaw(port: Port, config: Config, id: string, message: string, want: string) {
  const reply = await port.request(id, message, config.answerSeconds * 1000);
  const got = reply.kind === "answer" ? reply.text.trim() : reply.kind;
  if (!got.endsWith(`answer ${id} ${want}`)) throw new Mismatch(`expected "${want}", got "${got}"`);
}

const rawFields = { track: "Lead 2", row: 4, pulses: PPQ, notes: [[60, 0, 0.5, 240]] };

async function wrongSum(c: GroupContext) {
  const config = loadConfig(c.deps.env);
  const id = "e2e-damaged";
  const message = withSum(id, requestText(id, "write", rawFields), 1);
  await withPort(c.deps.midi, config, (port) => refusedRaw(port, config, id, message, "refused damaged"));
}

/** A write in three parts, sent without the second. */
async function missingPart(c: GroupContext) {
  const config = loadConfig(c.deps.env);
  const id = "e2e-parts";
  const text = requestText(id, "write", rawFields);
  const third = Math.ceil(text.length / 3);
  const part = (k: number) => {
    const fields = { k, n: 3, data: text.slice((k - 1) * third, k * third) };
    return withSum(id, requestText(id, "part", fields));
  };
  await withPort(c.deps.midi, config, async (port) => {
    // the script says nothing before the last part
    const first = await port.request(id, part(1), 1000);
    if (first.kind !== "none")
      throw new Mismatch(`part 1 of 3: expected no answer, got "${first.kind === "answer" ? first.text : first.kind}"`);
    await refusedRaw(port, config, id, part(3), "refused parts");
  });
}

/**
 * Clips longer than the sequence of the test project, the longest one, and as many notes as one clip takes (056).
 * Every check runs, whatever the ones before it found; the failures are reported together.
 */
async function longClips(c: GroupContext) {
  // a configuration of its own: what the user has set for `maxNotes` must not count
  const dirs: string[] = [];
  const failures: string[] = [];
  const configured = (maxNotes?: number): GroupContext["deps"] => {
    let settings: Record<string, unknown> = {};
    try {
      settings = JSON.parse(readFileSync(configFile(c.deps.env), "utf8")) as Record<string, unknown>;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
    }
    delete settings.maxNotes;
    const dir = mkdtempSync(join(tmpdir(), "mpc-mate-e2e-"));
    dirs.push(dir);
    mkdirSync(join(dir, "mpc-mate"));
    writeFileSync(join(dir, "mpc-mate", "config.json"), JSON.stringify({ ...settings, maxNotes }));
    return { ...c.deps, env: { ...c.deps.env, XDG_CONFIG_HOME: dir } };
  };
  try {
    const long = 128;
    const longest = 40_000;
    const attempt = async (label: string, run: () => void | Promise<void>) => {
      try {
        await run();
      } catch (err) {
        failures.push(`${label}: ${textOf(err)}`);
        if (!(await c.alive())) throw new Mismatch(failures.join("; "));
      }
    };

    await attempt("AK2 setup", async () => {
      const project = parseProject(decodeXpj(await c.save()));
      const sequence = project.sequences.find((s) => s.index === project.currentSequenceIndex);
      if (!sequence || sequence.lengthBars * 4 >= long)
        throw new Mismatch(`the sequence of the test project has to be shorter than ${long} beats, or nothing is proven`);
    });

    const at = (label: string, track: string, scene: number, beats: number, notes: NoteInput[]) => ({
      label,
      input: { track, scene, beats, notes },
      want: expected(track, scene, notes, beats),
    });
    const first = at("AK1", "Lead", 1, long, ends(long));
    // notes only in the first 32 beats
    const short = at("AK2", "Lead", 2, long, testNotes(8));
    const huge = at("AK3", "Lead", 3, longest, ends(longest));
    const tool = at("AK1 over MCP", "Lead", 4, long, ends(long));
    const full = at("AK5", "Lead 2", 1, long, testNotes(256));
    // more than one message: a velocity of 100 is a long number in the request
    const manyNotes = testNotes(600).map((n) => ({ ...n, velocity: 100 }));
    const many = at("AK20", "Lead 2", 3, 150, manyNotes);

    for (const x of [first, short, huge])
      await attempt(`${x.label} write`, async () => void (await writeClip(c.deps, x.input)));
    await attempt(`${tool.label} write`, async () => {
      const answer = await callTool(c.deps, "write_clip", tool.input);
      if (answer.isError) throw new Mismatch(answer.text);
    });
    /** `deps` with every sending of a write counted. */
    const counting = (deps: GroupContext["deps"]) => {
      const count = { attempts: 0 };
      const midi = watched(deps.midi, (text) => {
        if (startsAttempt(text)) count.attempts++;
      });
      return { count, deps: { ...deps, midi } };
    };
    await attempt("AK5 write", async () => {
      const t = counting(configured());
      [c.times.write256Long] = await timed(c.clock, () => writeClip(t.deps, full.input));
      c.times.write256LongAttempts = t.count.attempts;
      // the time the tool waits for a write
      if (c.times.write256Long! > 5000)
        throw new Mismatch(
          `256 notes: expected an answer within 5000 ms, it took ${Math.round(c.times.write256Long!)} ms`,
        );
    });

    await attempt("AK20 setup", () => {
      const bytes = encodeRequest(luaValue(notesFor(manyNotes, many.input.beats * PPQ))).length;
      if (bytes <= MAX_REQUEST_BYTES)
        throw new Mismatch(`the notes have to be larger than one message, they are ${bytes} bytes, or nothing is proven`);
    });
    await attempt("AK20 write", async () => {
      const t = counting(configured(1024));
      [c.times.writeParts] = await timed(c.clock, () => writeClip(t.deps, many.input));
      c.times.writePartsAttempts = t.count.attempts;
    });

    // nothing of this may end up in a clip: "other slots" sees it
    await attempt("AK32 check sum", () => wrongSum(c));
    await attempt("AK32 parts", () => missingPart(c));

    // every write starts a quarter beat later than the one before, so that no two clips are alike
    const repeated = LONG_WRITE_SLOTS.map(([track, scene], i) =>
      at(`AK33 #${i + 1}`, track, scene, Math.ceil((1024 + i) / 4), testNotes(1024, i)),
    );
    c.times.longWrites = [];
    for (const x of repeated)
      await attempt(`${x.label} write`, async () => {
        const t = counting(configured(1024));
        const started = c.clock();
        let done = false;
        try {
          await writeClip(t.deps, x.input);
          done = true;
        } finally {
          const slot = `${x.want.track}, scene ${x.want.scene}`;
          c.times.longWrites!.push({ slot, ms: c.clock() - started, attempts: t.count.attempts, done });
        }
        if (t.count.attempts === 0)
          throw new Mismatch("written, but no attempt was seen at the port: they cannot be counted");
      });

    const all = [first, short, huge, tool, full, many, ...repeated];
    let before: FoundClip[] | undefined;
    await attempt("saving", async () => {
      before = clipsOf(await c.save());
    });
    const slot = (x: FoundClip) => `${x.track},${x.scene}`;
    for (const x of all)
      await attempt(x.label, () => {
        if (!before) throw new Mismatch("not compared, there is no saved file");
        check(
          difference(
            [x.want],
            before.filter((found) => slot(found) === slot(x.want)),
          ),
        );
      });
    await attempt("other slots", () => {
      const asked = new Set(all.map((x) => slot(x.want)));
      check(difference([], before?.filter((found) => !asked.has(slot(found))) ?? []));
    });

    await attempt("AK6 refusal", async () => {
      const deps = configured();
      const answer = await callTool(deps, "write_clip", at("AK6", "Lead 2", 2, long, testNotes(257)).input);
      if (!answer.isError) throw new Mismatch("257 notes: expected a refusal, but it was done");
      const missing = ["maxNotes", "256", configFile(deps.env)].filter((part) => !answer.text.includes(part));
      if (missing.length)
        throw new Mismatch(`257 notes: expected the answer to name ${missing.join(", ")}, got: ${answer.text}`);
    });
    await attempt("AK6 unchanged", async () => {
      if (!before) throw new Mismatch("not compared, there is no saved file");
      check(difference(before, clipsOf(await c.save())));
    });
  } finally {
    for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
  }
  if (failures.length) throw new Mismatch(failures.join("; "));
}

/** One clip on each type that "Write" does not have, all of different lengths (048). */
async function trackTypes(c: GroupContext) {
  const clips = [
    clip("Drums", 1, 4, 0, testPads),
    clip("Keygroup 001", 1, 8),
    clip("MIDI 001", 1, 12),
    clip("CV 001", 1, 16),
  ];
  for (const x of clips) await writeClip(c.deps, x.input);
  check(
    difference(
      clips.map((x) => x.want),
      clipsOf(await c.save()),
    ),
  );
}

/** The answer to a copy between types says nothing about them (048/D8); the names of the tracks do not count. */
function noWordOnTypes(answer: string) {
  if (/type|drum|keygroup|plugin/i.test(answer.replace(/Drums|Keygroup 001/g, "")))
    throw new Mismatch(`the answer of a copy speaks of the track types: ${answer}`);
}

async function copy(c: GroupContext) {
  const original = clip("Lead", 1, 8);
  await writeClip(c.deps, original.input);
  check(difference([original.want], clipsOf(await c.save())));
  const added = testNotes(2, 8);
  await writeClip(c.deps, { track: "Lead 2", scene: 2, copyOf: { track: "Lead", scene: 1 }, notes: added });
  const both = expected("Lead 2", 2, [...original.input.notes, ...added], original.input.beats);
  check(difference([original.want, both], clipsOf(await c.save())));

  const pads = testPads(1, 8);
  noWordOnTypes(
    await writeClip(c.deps, { track: "Drums", scene: 2, copyOf: { track: "Lead", scene: 1 }, notes: pads }),
  );
  const onDrums = [...original.input.notes, ...pads];
  const more = testNotes(1, 9);
  noWordOnTypes(
    await writeClip(c.deps, { track: "Keygroup 001", scene: 2, copyOf: { track: "Drums", scene: 2 }, notes: more }),
  );
  const drums = expected("Drums", 2, onDrums, original.input.beats);
  const keygroup = expected("Keygroup 001", 2, [...onDrums, ...more], original.input.beats);
  check(difference([original.want, both, drums, keygroup], clipsOf(await c.save())));
}

async function refuse(c: GroupContext) {
  const there = clip("Lead", 1, 8);
  await writeClip(c.deps, there.input);
  const before: FoundClip[] = clipsOf(await c.save());
  check(difference([there.want], before));
  const notes = testNotes(2);
  const at = (track: string, scene: number) => ({ track, scene, beats: 1, notes });
  await refused(writeClip(c.deps, at("Lead", 1)), "occupied", "an occupied slot");
  await refused(writeClip(c.deps, at("No Such Track", 1)), "trackUnknown", "an unknown track");
  await refused(writeClip(c.deps, at("Lead", 99)), "sceneUnknown", "scene 99");
  await refused(writeClip(c.deps, at("Drums", 1)), "padsNeeded", "note numbers on the drum track");
  const pads = { ...at("Keygroup 001", 1), notes: testPads(2) };
  await refused(writeClip(c.deps, pads), "noPads", "pads on the keygroup track");
  await refused(writeClip(c.deps, at("Audio 001", 1)), "trackType", "an audio track as target");
  const fromAudio = { track: "Lead", scene: 2, copyOf: { track: "Audio 001", scene: 1 }, notes };
  await refused(writeClip(c.deps, fromAudio), "trackType", "an audio track as source");
  const bad = { track: "Lead", scene: 2, beats: 1, notes: [{ note: 128, start: 0, length: 0.25, velocity: 100 }] };
  await refused(writeClip(c.deps, bad), "invalid", "a note 128");
  // the script has to refuse it as well, not only the tool
  const config = loadConfig(c.deps.env);
  const answer = await withPort(c.deps.midi, config, (port) =>
    sendCommand(port, config, "write", { track: "Lead", row: 2, pulses: PPQ, notes: [[128, 0, 0.5, 240]] }),
  );
  if (answer.kind !== "refused" || answer.reason !== "invalid")
    throw new Mismatch(
      `a note 128 straight to the script: expected "invalid", got "${answer.kind === "refused" ? answer.reason : answer.kind}"`,
    );
  await refused(writeClip(c.readOnly, at("Lead", 2)), "readOnly", "read-only mode");
  check(difference(before, clipsOf(await c.save())));
}

async function takeBack(c: GroupContext) {
  // on each of the other types; only the last write can be taken back
  for (const x of [
    clip("Drums", 1, 4, 0, testPads),
    clip("Keygroup 001", 1, 4),
    clip("MIDI 001", 1, 4),
    clip("CV 001", 1, 4),
  ]) {
    await writeClip(c.deps, x.input);
    await takeBackClip(c.deps);
  }
  const first = clip("Lead", 1, 8);
  await writeClip(c.deps, first.input);
  await takeBackClip(c.deps);
  check(difference([], clipsOf(await c.save())));
  await writeClip(c.deps, first.input);
  await c.change();
  const refusal = await refused(takeBackClip(c.deps), "takeBack", "taking back after a change by someone else");
  if (refusal.code === "takeBack" && refusal.why !== "history")
    throw new Mismatch(`taking back after a change by someone else: expected "history", got "${refusal.why}"`);
  check(difference([first.want], clipsOf(await c.save())));
}

const fail: (what: string) => never = (what) => {
  throw new Mismatch(what);
};

/** The names of the eight normal tracks of the test project, in the order of the project. */
async function trackNames(c: GroupContext): Promise<string[]> {
  const names: string[] = [];
  for (let i = 0; i < 8; i++) names.push(String(await c.mpc("mpc.tracks.normalTracks[#].Name", i)));
  return names;
}

const indexOf = (names: string[], name: string) => {
  const i = names.indexOf(name);
  return i >= 0 ? i : fail(`the test project has no track "${name}": ${names.join(", ")}`);
};

/** A menu opens and closes a moment after the tap. */
async function popup(c: GroupContext, want: string) {
  let got = "";
  for (let i = 0; i < 15; i++) {
    got = (await c.operate.state()).popup;
    if (got === want) return;
    await c.wait(200);
  }
  fail(`menu: expected "${want}", found "${got}"`);
}

/** Of the four tracks on the pictures; the strips of a MIDI and a CV track have no such fader. */
async function volumes(c: GroupContext): Promise<number[]> {
  const all: number[] = [];
  for (let i = 0; i < 4; i++) all.push(Number(await c.mpc("mpc.tracks.normalTracks[#].VolumeDB", i)));
  return all;
}

async function screen(c: GroupContext) {
  // a tap works
  await c.operate.show("Main Mode");
  await c.operate.tap("Main Mode", "menu");
  await popup(c, "Mode Select");
  await c.operate.tap("Mode Select", "menu");
  await popup(c, "No Popup");

  // with another screen than expected nothing is sent: the tap would open the menu
  const why = await c.operate.tap("Track Mixer", "menu").then(
    () => fail("an input for the Track Mixer was accepted while Main Mode is open"),
    (err: unknown) => err,
  );
  if (!(why instanceof Mismatch && /^expected Track Mixer .*found Main Mode;/.test(why.message))) throw why;
  await c.wait(1000);
  await popup(c, "No Popup");

  // pictures and a drag
  const names = await trackNames(c);
  const dragged = indexOf(names, "Lead 2");
  await c.operate.show("Track Mixer");
  await c.operate.tap("Track Mixer", "volume tab");
  await c.ask("Track Mixer", "strips", "Are the four strips readable as Lead, Lead 2, DrmSynth and Drums?");
  await c.ask("Track Mixer", "strip Lead 2", 'Does the picture show the strip of "Lead 2" and no other one?');
  const before = await volumes(c);
  await c.operate.drag("Track Mixer", "fader Lead 2");
  await c.wait(1000);
  const after = await volumes(c);
  after.forEach((db, i) => {
    const found = `${names[i]}: ${before[i]} dB before, ${db} dB after`;
    if (i === dragged && !(db < before[i]!)) fail(`the drag did not lower the fader. ${found}`);
    if (i !== dragged && db !== before[i]) fail(`the drag moved another fader. ${found}`);
  });
  await c.ask("Track Mixer", "strips", 'Is the fader of "Lead 2" clearly lower than that of "Lead"?');

  // typing; which track is the current one depends on the project
  const typed = "e2e 65";
  await c.operate.show("Main Mode");
  await c.operate.tap("Main Mode", "track edit");
  await c.operate.tap("Track Edit", "track settings");
  await c.operate.type("Track Settings", "name", typed);
  await c.operate.tap("Track Settings", "close");
  await popup(c, "No Popup");
  const renamed = await trackNames(c);
  const changed = renamed.flatMap((name, i) => (name === names[i] ? [] : [name]));
  if (changed.length !== 1 || changed[0] !== typed)
    fail(`typing: expected one track renamed to "${typed}", found ${renamed.join(", ")}`);
  const saved = parseProject(decodeXpj(await c.save())).tracks.map((t) => t.name);
  if (!saved.includes(typed)) fail(`the saved project has no track "${typed}": ${saved.join(", ")}`);
}

/** How long a clip plays and how long the recording goes on after the stop. */
const PLAY_MS = 1700;
const TAIL_MS = 1500;
/** The stop works at once, but the quiet rest of the sound takes this long at most. Without a stop the clip repeats. */
const FADE_S = 1.2;

/** Records one clip of `Lead`: silence, launch, stop. `launched` and `stopped` are seconds of the recording. */
async function played(c: GroupContext, column: number, scene: number) {
  let launched = 0;
  let stopped = 0;
  const heard = await c.operate.record(async (position) => {
    await c.wait(500);
    launched = position();
    await c.mpc("mpc.clipMatrix.TriggerClip", column, scene);
    await c.wait(PLAY_MS);
    stopped = position();
    await c.operate.stop();
    await c.wait(TAIL_MS);
  });
  const what = `scene ${scene}`;
  if (!heard.sound) fail(`${what}: silent; is the volume of the MPC turned up?`);
  const first = heard.starts[0];
  if (first === undefined) fail(`${what}: sound without a start`);
  if (first < launched - 0.05)
    fail(`${what}: no silence before the launch, a start at ${first} s, launch at ${launched} s`);
  if (first - launched > 0.5) fail(`${what}: the start comes ${first - launched} s after the launch`);
  if (heard.end === undefined) fail(`${what}: no end, it still sounds ${TAIL_MS} ms after the stop at ${stopped} s`);
  // the clips of the check sound until they are stopped, so the end says whether the stop had an effect
  if (heard.end < stopped - 0.05) fail(`${what}: it ends at ${heard.end} s, before the stop at ${stopped} s`);
  if (heard.end - stopped > FADE_S) fail(`${what}: it still sounds ${heard.end - stopped} s after the stop`);
  return heard;
}

async function sound(c: GroupContext) {
  const column = indexOf(await trackNames(c), "Lead");
  const note = (start: number, length: number, velocity: number) => ({ note: 60, start, length, velocity });
  // the last note of each reaches the end of the clip
  const clips = [[note(0, 4, 100)], [note(0, 0.5, 100), note(2, 2, 100)], [note(0, 4, 120)], [note(0, 4, 20)]];
  for (const [i, notes] of clips.entries()) await writeClip(c.deps, { track: "Lead", scene: i + 1, beats: 4, notes });
  const tempo = Number(await c.mpc("mpc.project.BPM"));

  await played(c, column, 1);

  const two = await played(c, column, 2);
  const apart = two.starts[1] === undefined ? undefined : two.starts[1] - two.starts[0]!;
  const want = (2 * 60) / tempo;
  // this way round, so that a tempo that cannot be read fails as well
  if (apart === undefined || !(Math.abs(apart - want) <= 0.05))
    fail(`two notes: expected two starts ${want.toFixed(3)} s apart, found starts at ${two.starts.join(", ")} s`);

  const loud = await played(c, column, 3);
  const quiet = await played(c, column, 4);
  if (!(loud.peak - quiet.peak >= 6))
    fail(`velocity: expected 20 to be 6 dB quieter than 120, found ${quiet.peak} and ${loud.peak} dBFS`);
}

async function settingsSum(c: GroupContext): Promise<string> {
  const script = "md5sum '/data/Settings/MPC/MPC.settings'\n";
  const out = await ssh(c.deps.run, loadConfig(c.deps.env), ["sh", "-s"], script);
  return out.toString("utf8").split(" ")[0]!;
}

async function scriptInterface(c: GroupContext) {
  const sum = await settingsSum(c);
  const before = await c.save();

  const unlisted = "mpc.example.GetThing";
  const refusal = await c.mpc(unlisted).then(
    () => fail(`${unlisted} is not on the list and was called`),
    (err: unknown) => err,
  );
  if (!(refusal instanceof CallRefused && refusal.reason === "closed"))
    fail(`${unlisted}: expected "refused closed", got ${refusal instanceof Error ? refusal.message : String(refusal)}`);

  const got = await c.pass();
  if (got.gone.length) fail(`gone since the kept result: ${got.gone.join(", ")}`);
  if (got.errors.length) fail(`errors: ${got.errors.join(", ")}`);
  if (got.there.length < MIN_NAMES) fail(`the pass found only ${got.there.length} names`);

  const after = await c.save();
  if (!after.equals(before)) fail("the pass changed the project: the file saved after it is another one");
  if ((await settingsSum(c)) !== sum) fail("the settings file of the MPC has changed during the pass");
}

/** The groups after Install, each on the freshly loaded test project. */
export const GROUPS: { name: string; run: (c: GroupContext) => Promise<void> }[] = [
  { name: "Write", run: write },
  { name: "Long clips", run: longClips },
  { name: "Track types", run: trackTypes },
  { name: "Copy", run: copy },
  { name: "Refuse", run: refuse },
  { name: "Take back", run: takeBack },
  { name: "Screen", run: screen },
  { name: "Sound", run: sound },
  // last: if a call should crash the app, everything else has run
  { name: "Interface", run: scriptInterface },
];
