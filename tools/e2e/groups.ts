/** The five groups of the end-to-end test: what each does and what has to be in the saved file afterwards (D4). */
import { sendCommand, takeCopy, withPort, type ChannelDeps } from "../../src/channel.ts";
import { loadConfig } from "../../src/config.ts";
import { FetchFailure, type WriteRefusal } from "../../src/errors.ts";
import { PPQ } from "../../src/model.ts";
import { parseProject } from "../../src/parse.ts";
import type { Deps } from "../../src/source.ts";
import { takeBackClip, writeClip, type NoteInput } from "../../src/write.ts";
import { decodeXpj } from "../../src/xpj.ts";
import { clipsOf, difference, expected, type FoundClip } from "./compare.ts";

/** A group that found something else than expected. */
export class Mismatch extends Error {}

export interface GroupContext {
  /** Writes allowed. */
  deps: Deps;
  readOnly: Deps;
  /** Has the test project saved and returns the file. */
  save: () => Promise<Buffer>;
  /** One step of tempo, as a change by someone else. */
  change: () => Promise<void>;
  wait: (ms: number) => Promise<void>;
  /** Times for the report: the median of the answers and the time of the two writes. */
  times: { ping?: number; state?: number; write8?: number; write256?: number };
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

const check = (difference: string | undefined) => {
  if (difference !== undefined) throw new Mismatch(difference);
};

async function refused(attempt: Promise<unknown>, code: WriteRefusal["code"], what: string): Promise<WriteRefusal> {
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

const clip = (track: string, scene: number, count: number, from = 0) => {
  const notes = testNotes(count, from);
  return { input: { track, scene, beats: Math.ceil((from + count) / 4), notes }, want: expected(track, scene, notes) };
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

async function copy(c: GroupContext) {
  const original = clip("Lead", 1, 8);
  await writeClip(c.deps, original.input);
  check(difference([original.want], clipsOf(await c.save())));
  const added = testNotes(2, 8);
  await writeClip(c.deps, { track: "Lead 2", scene: 2, copyOf: { track: "Lead", scene: 1 }, notes: added });
  const both = expected("Lead 2", 2, [...original.input.notes, ...added]);
  check(difference([original.want, both], clipsOf(await c.save())));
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
  await refused(writeClip(c.deps, at("Drums", 1)), "trackType", "a drum kit");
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

/** The groups after Install, each on the freshly loaded test project. */
export const GROUPS: { name: string; run: (c: GroupContext) => Promise<void> }[] = [
  { name: "Write", run: write },
  { name: "Copy", run: copy },
  { name: "Refuse", run: refuse },
  { name: "Take back", run: takeBack },
];
