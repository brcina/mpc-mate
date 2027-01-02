/** Commands and queries to the script on the MPC: requests over USB MIDI, the copy of the project over SSH. */
import { randomUUID } from "node:crypto";
import type { Config } from "./config.ts";
import { parseSampleHeaders, sampleHeadersScript } from "./device.ts";
import { FetchFailure } from "./errors.ts";
import { MAX_REQUEST_BYTES, messageBytes, type OpenPort, type Port, type Reply } from "./midi.ts";
import { refuseWhileWriting } from "./writing.ts";
import { ssh, shellQuote, type SshRunner } from "./ssh.ts";
import type { WavInfo } from "./wav.ts";

/** Of the protocol between the script and this tool. */
export const PROTOCOL = 5;

/** What a command needs from the outside: the SSH call for files, the USB MIDI port, the clock. */
export interface ChannelDeps {
  run: SshRunner;
  midi: OpenPort;
  now: () => Date;
  /** Waits; tests pass one that does not. */
  sleep?: (ms: number) => Promise<void>;
}

/** Where the copy lies on the MPC, and the file that says which project is open. */
export interface ChannelRoots {
  currentProject: string;
  /** Where the script saves the copy, on the SSD and not in memory; the folder is made by `script install`. */
  copy: string;
}
export const CHANNEL_ROOTS: ChannelRoots = {
  currentProject: "/data/Settings/MPC/CurrentProject",
  copy: "/nvme/mpc-mate",
};

/** Why there is no new copy, as the source line says it. */
export type NoCopy =
  | "MPC is playing"
  | "MPC is recording"
  | "a dialog or menu is open on the MPC"
  | "script not installed"
  | "script does not answer"
  | "script is outdated"
  | "answer cut"
  | "saving failed";

const REFUSED: Record<string, NoCopy> = {
  playing: "MPC is playing",
  recording: "MPC is recording",
  dialog: "a dialog or menu is open on the MPC",
  outdated: "script is outdated",
  failed: "saving failed",
};

/** The port, opened for as long as `use` takes; waits for another program that holds it (`saveSeconds` plus 10). */
export async function withPort<T>(open: OpenPort, config: Config, use: (port: Port) => Promise<T>): Promise<T> {
  refuseWhileWriting(open, "long");
  return usePort(open, config, use);
}

/** `withPort` for the write itself, which a running write does not hold back. */
export async function usePort<T>(open: OpenPort, config: Config, use: (port: Port) => Promise<T>): Promise<T> {
  const port = await open((config.saveSeconds + 10) * 1000);
  try {
    return await use(port);
  } finally {
    port.close();
  }
}

/** The answer of the script to one request: the words after `answer <id>`, and the state line before it, if any. */
type Exchange = { kind: "answer"; words: string; state?: string } | { kind: "none" } | { kind: "cut" };

/** A request as the Lua table text the script reads; `fields` are added to it. */
export function requestText(id: string, cmd: string, fields: Record<string, unknown> = {}): string {
  const extra = Object.entries(fields)
    .filter(([, x]) => x !== undefined)
    .map(([k, x]) => `, ${k} = ${luaValue(x)}`)
    .join("");
  return `return { id = "${id}", cmd = "${cmd}", protocol = ${PROTOCOL}${extra} }`;
}

const SUM_MODULUS = 2147483647;

/** The text of a message of a write with the line that lets the script see whether it arrived as sent. */
export function withSum(id: string, text: string): string {
  const body = `${text}\n`;
  let sum = 0;
  for (const b of Buffer.from(body, "utf8")) sum = (sum * 31 + b) % SUM_MODULUS;
  return `${body}--sum ${id} ${sum}`;
}

/** What a character of a request text costs as part of the string of a part, after `luaValue` and `encodeRequest`. */
const cost = (c: string) => (c === '"' ? 4 : c === "\\" ? 6 : c === "%" || c === "'" ? 3 : 1);

/** A write as one message, or, when that would be too long, as the parts of its request. */
export function writeMessages(id: string, fields: Record<string, unknown>): string | string[] {
  const text = requestText(id, "write", fields);
  const one = withSum(id, text);
  if (messageBytes(one) <= MAX_REQUEST_BYTES) return one;
  const part = (k: number, n: number, data: string) => withSum(id, requestText(id, "part", { k, n, data }));
  // room for the data, with the longest numbers a part can carry
  const room =
    MAX_REQUEST_BYTES -
    messageBytes(`${requestText(id, "part", { k: 99999, n: 99999, data: "" })}\n--sum ${id} ${SUM_MODULUS}`);
  const pieces: string[] = [];
  let start = 0;
  let used = 0;
  for (let i = 0; i < text.length; i++) {
    used += cost(text[i]!);
    if (used <= room) continue;
    pieces.push(text.slice(start, i));
    start = i;
    used = cost(text[i]!);
  }
  pieces.push(text.slice(start));
  return pieces.map((data, i) => part(i + 1, pieces.length, data));
}

/** Takes what a long write says while it runs. */
export type Progress = (message: string) => void;

/** How often a write that waits says so, and about how long the MPC takes for a note. */
const REPORT_SECONDS = 5;
const EXPECTED_NOTE_SECONDS = 0.015;

/** Reports the parts of one sending as they go, and after the last the time that passes until `stop`. */
function waiting(progress: Progress, notes: number) {
  let timer: NodeJS.Timeout | undefined;
  return {
    sent(k: number, n: number) {
      if (n > 1) progress(`sent part ${k} of ${n}`);
      if (k < n) return;
      let passed = 0;
      timer = setInterval(() => {
        passed += REPORT_SECONDS;
        const expected = Math.max(1, Math.round(notes * EXPECTED_NOTE_SECONDS));
        progress(`waiting for the MPC: about ${passed} s passed, about ${expected} s expected`);
      }, REPORT_SECONDS * 1000);
    },
    stop: () => clearInterval(timer),
  };
}

/** Sends one request over the port and reads the answer. */
async function exchange(
  port: Port,
  config: Config,
  cmd: string,
  fields: Record<string, unknown> = {},
  seconds: number = config.answerSeconds,
  progress?: Progress,
): Promise<Exchange> {
  const id = randomUUID();
  const sent = cmd === "write" ? writeMessages(id, fields) : requestText(id, cmd, fields);
  const watch = progress && waiting(progress, Array.isArray(fields.notes) ? fields.notes.length : 0);
  let reply: Reply;
  try {
    reply = await port.request(id, sent, seconds * 1000, undefined, watch?.sent);
  } finally {
    watch?.stop();
  }
  if (reply.kind !== "answer") return reply;
  let words = "";
  let state: string | undefined;
  for (const line of reply.text.split("\n")) {
    if (line.startsWith(`answer ${id} `)) words = line.slice(`answer ${id} `.length);
    else if (line.startsWith(`state ${id} `)) state = line.slice(`state ${id} `.length);
  }
  return { kind: "answer", words, ...(state !== undefined && { state }) };
}

/** The reason for an exchange that brought no answer; `ifNone` is what a missing answer means for this command. */
const silent = <T extends string>(e: Exchange & { kind: "none" | "cut" }, ifNone: T): T | "answer cut" =>
  e.kind === "cut" ? "answer cut" : ifNone;

/** What is in front of the user. A field that is missing could not be read; an empty name is an empty name. */
export interface CurrentState {
  /** Clock of the computer, in seconds, when the answer arrived. */
  at: number;
  /** Column from 0 and row as the MPC counts them: row 0 is the arrangement, row n scene n. */
  slot?: { column: number; row: number };
  hasClip?: boolean;
  clipName?: string;
  /** Index of the selected track, from 0. */
  track?: number;
  trackName?: string;
  trackType?: string;
  preset?: string;
  mode?: string;
  popup?: string;
  playing?: boolean;
  record?: "off" | "waiting" | "running";
  tempo?: number;
  /** Clips that are started; they stay so after the Stop key, and one reading can miss one. */
  started?: { column: number; row: number; trackName?: string }[];
}

/** Why there is no state. */
export type NoState = NoCopy | "no answer in time" | "the script could not read it";

/** What the script says about the MPC, or why it does not. */
export type SentState = { kind: "state"; state: CurrentState } | { kind: "none"; reason: NoState };
/** Also: not asked, because a write of this process runs. */
export type StateAnswer = SentState | { kind: "writing"; running: string };

const RECORD = { "0": "off", "1": "waiting", "2": "running" } as const;

/** The `key=value` pairs of a state line. Unknown keys are ignored; what is double or does not decode counts as not read. */
export function parseState(at: number, line: string): CurrentState {
  const values = new Map<string, string | undefined>();
  for (const pair of line.trim().split(/\s+/)) {
    const eq = pair.indexOf("=");
    if (eq > 0) values.set(pair.slice(0, eq), values.has(pair.slice(0, eq)) ? undefined : pair.slice(eq + 1));
  }
  const text = (v: string | undefined) => {
    if (v === undefined || !/^(?:[\w.~-]|%[0-9A-F]{2})*$/.test(v)) return undefined;
    try {
      return decodeURIComponent(v);
    } catch {
      return undefined;
    }
  };
  const number = (key: string) => {
    const v = values.get(key) ?? "";
    return /^-?\d+(\.\d+)?$/.test(v) ? Number(v) : undefined;
  };
  const flag = (key: string) => ({ yes: true, no: false })[values.get(key) ?? ""];
  const slot = (v: string | undefined) => {
    const m = /^(\d+),(\d+)$/.exec(v ?? "");
    return m ? { column: Number(m[1]), row: Number(m[2]) } : undefined;
  };
  const list = values.get("started");
  const started =
    list === ""
      ? []
      : list?.split(";").map((item) => {
          const [column, row, name] = item.split(",");
          const at = slot(`${column},${row}`);
          return at && { ...at, trackName: text(name) };
        });
  return {
    at,
    slot: slot(values.get("clip")),
    hasClip: flag("hasclip"),
    clipName: text(values.get("clipname")),
    track: number("track"),
    trackName: text(values.get("trackname")),
    trackType: text(values.get("tracktype")),
    preset: text(values.get("preset")),
    mode: text(values.get("mode")),
    popup: text(values.get("popup")),
    playing: flag("playing"),
    record: RECORD[(values.get("record") ?? "") as keyof typeof RECORD],
    tempo: number("tempo"),
    started: started?.every((s) => s !== undefined) ? started : undefined,
  };
}

/** Asks the script for the state alone. It only reads, so the MPC may play, record or show a dialog. */
export async function sendState(port: Port, config: Config, now: () => Date = () => new Date()): Promise<SentState> {
  const got = await exchange(port, config, "state");
  const at = Math.floor(now().getTime() / 1000);
  if (got.kind !== "answer") return { kind: "none", reason: silent(got, "no answer in time") };
  if (got.state === undefined) return { kind: "none", reason: "script is outdated" };
  if (got.state === "failed") return { kind: "none", reason: "the script could not read it" };
  return { kind: "state", state: parseState(at, got.state) };
}

export type PingResult = { kind: "pong"; version: number } | { kind: "failed"; reason: NoCopy };

export async function ping(port: Port, config: Config, seconds?: number): Promise<PingResult> {
  const got = await exchange(port, config, "ping", {}, seconds);
  if (got.kind !== "answer") return { kind: "failed", reason: silent(got, "script does not answer") };
  const [word, version] = got.words.split(" ");
  return word === "pong"
    ? { kind: "pong", version: Number(version) }
    : { kind: "failed", reason: "script is outdated" };
}

/** Has the script save its copy and leaves it on the MPC: the words of the answer, undefined if none came. */
export async function sendSave(port: Port, config: Config): Promise<string | undefined> {
  const got = await exchange(port, config, "save", {}, config.saveSeconds);
  return got.kind === "answer" ? got.words : undefined;
}

export interface Copy {
  /** Clock of the MPC. */
  takenAt: number;
  currentMtime: number;
  xpj: Buffer;
  /** Null when the copy has no sample folder. */
  samples: Record<string, WavInfo | "unreadable"> | null;
}

/** `state` only when it was asked for and the script answered at all. */
export type CopyResult = ({ kind: "copy"; copy: Copy } | { kind: "failed"; reason: NoCopy }) & { state?: StateAnswer };

/**
 * The one SSH call after `saved`: the clock of the MPC, when `CurrentProject` was written, the copy and its sample
 * headers, and then the copy is deleted again. The folder stays: the script saves into it.
 */
export function fetchScript(roots: ChannelRoots): string {
  const q = shellQuote;
  const xpj = `${roots.copy}/copy.xpj`;
  return `# mpc-mate fetch
main() {
  now=$(date +%s)
  written=$(stat -c %Y ${q(roots.currentProject)} 2>/dev/null)
  trap 'rm -rf ${q(xpj)} ${q(`${roots.copy}/copy_[ProjectData]`)}' EXIT
  size=$(stat -c %s ${q(xpj)}) || return 1
  echo "COPY $now \${written:-0} $size"
  cat ${q(xpj)} || return 1
  (
${sampleHeadersScript(`${roots.copy}/copy_[ProjectData]`)}
  )
}
main
`;
}

/** A project saved by the script, fetched with its sample headers and deleted on the MPC again. */
export async function takeCopy(
  deps: ChannelDeps,
  config: Config,
  roots = CHANNEL_ROOTS,
  /** Also what is in front of the user, read just before it saves, with the port kept for both. */
  { state = false } = {},
): Promise<CopyResult> {
  return withPort(deps.midi, config, async (port) => {
    const answer = state ? await sendState(port, config, deps.now) : undefined;
    // the script did not answer at all: that is the reason, and it says nothing about its age
    if (answer?.kind === "none" && (answer.reason === "no answer in time" || answer.reason === "answer cut"))
      return { kind: "failed", reason: answer.reason === "answer cut" ? "answer cut" : "script does not answer" };
    if (!state) {
      // without a state nothing has shown yet that the script is there: a silent save would be blamed on the save
      const alive = await ping(port, config);
      if (alive.kind === "failed") return { kind: "failed", reason: alive.reason };
    }
    const sentAt = deps.now().getTime();
    const got = await exchange(port, config, "save", {}, config.saveSeconds);
    const withState = (r: CopyResult): CopyResult => ({ ...r, ...(answer && { state: answer }) });
    // a save that is not answered in time is a failed save, as it was before the script answered over MIDI
    if (got.kind !== "answer") return withState({ kind: "failed", reason: silent(got, "saving failed") });
    if (got.words !== "saved") {
      const [word, why = ""] = got.words.split(" ");
      return withState({
        kind: "failed",
        reason: word === "refused" ? (REFUSED[why] ?? "saving failed") : "saving failed",
      });
    }
    const out = await ssh(deps.run, config, ["sh", "-s"], fetchScript(roots));
    return withState(parseCopy(out, (deps.now().getTime() - sentAt) / 1000));
  });
}

/**
 * The first line says what follows; a stream that is cut off counts as a failed save. A `CurrentProject` written
 * after the save was sent (the clock of the MPC, minus the seconds since, with one second of margin) means that
 * another project may have been loaded meanwhile (007/D9).
 */
export function parseCopy(out: Buffer, secondsSinceSave: number): CopyResult {
  const failed = (reason: NoCopy): CopyResult => ({ kind: "failed", reason });
  const eol = out.indexOf(10);
  const [word = "", a, b, c] = out
    .subarray(0, eol < 0 ? out.length : eol)
    .toString("utf8")
    .split(" ");
  if (word !== "COPY") return failed("saving failed");
  const size = Number(c);
  const start = eol + 1;
  if (!Number.isInteger(size) || out.length < start + size) return failed("saving failed");
  if (Number(b) >= Number(a) - Math.ceil(secondsSinceSave) - 1) return failed("saving failed");
  try {
    const samples = parseSampleHeaders(out.subarray(start + size)) ?? null;
    return {
      kind: "copy",
      copy: { takenAt: Number(a), currentMtime: Number(b), xpj: out.subarray(start, start + size), samples },
    };
  } catch {
    return failed("saving failed");
  }
}

/** What the script answered to a command that changes the MPC; the words are those of the script. */
export type CommandAnswer =
  | {
      kind: "written";
      column: number;
      row: number;
      notes: number;
      events: number;
      selection: "restored" | "moved";
      name: "set" | "failed" | "none";
      /** What the MPC said when the name was refused. */
      nameReason?: string;
      stepsBefore: number;
      stepsAfter: number;
      /** A copy: the tool does not know how long the clip is. */
      lengthUnknown: boolean;
    }
  | { kind: "takenBack"; column: number; row: number }
  /**
   * The script did not do it: `reason` is its word (`occupied`, `playing`, …); `ours` when the slot is the one of its
   * last write. What else it says: `free` scenes, `known` track names, `scenes`, the `type` of a track, the `track` and
   * `scene` it means.
   */
  | {
      kind: "refused";
      reason: string;
      ours: boolean;
      rolledBack?: boolean;
      /** What the MPC said when the call failed. */
      detail?: string;
      free?: number[];
      known?: string[];
      scenes?: number;
      type?: string;
      track?: string;
      scene?: number;
    }
  /** The command did not get through; `late` when the script took it but did not answer in time (it may have run). */
  | { kind: "failed"; reason: NoCopy | "late" };

/** Why a script word stands for a state of the MPC, as the source line says it. */
export const REFUSED_STATE: Record<string, NoCopy> = REFUSED;

/** The words of a script answer as pairs `key=value`; a word without `=` is a key with an empty value. */
function pairs(words: string[]): Map<string, string> {
  return new Map(
    words.map((w) => (w.includes("=") ? [w.slice(0, w.indexOf("=")), w.slice(w.indexOf("=") + 1)] : [w, ""])),
  );
}

/** A name as the script sends it, percent-encoded; one that does not decode is kept as it is. */
function decodeName(v: string): string {
  try {
    return decodeURIComponent(v);
  } catch {
    return v;
  }
}

/** The answer line of the script, after `answer <id> `. An answer that is not understood is an outdated script. */
export function parseCommandAnswer(text: string): CommandAnswer {
  const [word = "", ...rest] = text.trim().split(/\s+/);
  const kv = pairs(rest);
  const slot = /^(\d+),(\d+)$/.exec(kv.get("slot") ?? "");
  const outdated: CommandAnswer = { kind: "failed", reason: "script is outdated" };
  if (word === "written" && slot) {
    const steps = /^(\d+)-(\d+)$/.exec(kv.get("steps") ?? "");
    const selection = kv.get("selection");
    const name = kv.get("name");
    if (!steps || (selection !== "restored" && selection !== "moved")) return outdated;
    if (name !== "set" && name !== "failed" && name !== "none") return outdated;
    return {
      kind: "written",
      column: Number(slot[1]),
      row: Number(slot[2]),
      notes: Number(kv.get("notes")),
      events: Number(kv.get("events")),
      selection,
      name,
      stepsBefore: Number(steps[1]),
      stepsAfter: Number(steps[2]),
      lengthUnknown: kv.get("length") === "unknown",
      ...(kv.has("reason") && { nameReason: decodeName(kv.get("reason")!) }),
    };
  }
  if (word === "taken-back" && slot) return { kind: "takenBack", column: Number(slot[1]), row: Number(slot[2]) };
  if (word === "refused" && rest[0]) {
    const reason = rest[0];
    if (reason === "failed")
      return {
        kind: "refused",
        reason,
        ours: false,
        rolledBack: rest[1] === "rolled-back",
        ...(kv.has("reason") && { detail: decodeName(kv.get("reason")!) }),
      };
    const names = (v: string | undefined) => (v ? v.split(",").map(decodeName) : []);
    const whole = (v: string | undefined) => (v !== undefined && /^\d+$/.test(v) ? Number(v) : undefined);
    const free = kv.get("free");
    const scenes = whole(kv.get("rows"));
    const scene = whole(kv.get("scene"));
    const track = kv.get("track");
    return {
      kind: "refused",
      reason,
      ours: kv.get("ours") === "yes",
      ...(free !== undefined && { free: free === "" ? [] : free.split(",").map(Number) }),
      ...(kv.has("known") && { known: names(kv.get("known")) }),
      ...(scenes !== undefined && { scenes }),
      ...(scene !== undefined && { scene }),
      ...(kv.has("type") && { type: decodeName(kv.get("type")!) }),
      ...(track !== undefined && { track: decodeName(track) }),
    };
  }
  return outdated;
}

/** Turns data into Lua text that a request can hold: numbers, strings, lists and tables, nothing to call. */
export function luaValue(v: unknown): string {
  if (typeof v === "number") {
    if (!Number.isFinite(v)) throw new Error("not a finite number");
    return String(v);
  }
  if (typeof v === "boolean") return String(v);
  if (typeof v === "string") {
    // every byte that is not plain printable ASCII as \ddd (decimal, three digits), so no quote or line break gets through
    const bytes = Buffer.from(v, "utf8");
    let out = '"';
    for (const b of bytes) {
      if (b === 0x5c || b === 0x22) out += "\\" + String.fromCharCode(b);
      else if (b >= 0x20 && b <= 0x7e) out += String.fromCharCode(b);
      else out += "\\" + String(b).padStart(3, "0");
    }
    return out + '"';
  }
  if (Array.isArray(v)) return `{ ${v.map(luaValue).join(", ")} }`;
  if (v && typeof v === "object") {
    const parts = Object.entries(v as Record<string, unknown>)
      .filter(([, x]) => x !== undefined)
      .map(([k, x]) => {
        if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(k)) throw new Error("not a name");
        return `${k} = ${luaValue(x)}`;
      });
    return `{ ${parts.join(", ")} }`;
  }
  throw new Error("cannot be written as Lua");
}

/** The MPC has taken 2.1 s to write 256 notes; a write or take-back waits at least this long. */
const COMMAND_SECONDS = 5;
/** On top of that for each note of a write. */
const NOTE_SECONDS = 0.025;
/** How often a write is sent when the script says that it arrived changed or incomplete. */
const ATTEMPTS = 3;

export const smallCommandSeconds = (config: Config): number => Math.max(config.answerSeconds, COMMAND_SECONDS);

/** How long the answer to a write of so many notes is waited for. */
export const writeSeconds = (config: Config, notes: number): number =>
  smallCommandSeconds(config) + NOTE_SECONDS * notes;

/**
 * Sends a command that changes the MPC and waits for the answer. `fields` are added to the request. A command that was
 * sent may have run, whatever came back, so no answer in time is `late`; only a write that the script has refused as
 * changed or incomplete is sent again.
 */
export async function sendCommand(
  port: Port,
  config: Config,
  cmd: "write" | "takeback",
  fields: Record<string, unknown>,
  progress?: Progress,
): Promise<CommandAnswer> {
  const notes = Array.isArray(fields.notes) ? fields.notes.length : 0;
  const seconds = cmd === "write" ? writeSeconds(config, notes) : smallCommandSeconds(config);
  for (let attempt = 1; ; attempt++) {
    let got: Exchange;
    try {
      got = await exchange(port, config, cmd, fields, seconds, progress);
    } catch (err) {
      // the cable went while the request was on its way: the script may have got it
      if (err instanceof FetchFailure && err.error.kind === "noCable") return { kind: "failed", reason: "late" };
      throw err;
    }
    if (got.kind !== "answer") return { kind: "failed", reason: "late" };
    const answer = parseCommandAnswer(got.words);
    const damaged = answer.kind === "refused" && (answer.reason === "damaged" || answer.reason === "parts");
    if (!damaged || attempt === ATTEMPTS) return answer;
  }
}

/** What a `reload` came to (037/D4). `refused` is a state of the MPC or an old script, as the source line says it. */
export type ReloadResult =
  | { kind: "reloaded"; version: number; buildId: string }
  | { kind: "refused"; reason: NoCopy }
  | { kind: "failed"; reason: "script not installed" | "script does not answer" | "no ready" | "reload failed" };

/** Makes the script switch the enhancement off and on and waits for the `ready` of the new one. Changes what runs on the MPC. */
export async function sendReload(port: Port, config: Config): Promise<ReloadResult> {
  const got = await exchange(port, config, "reload");
  if (got.kind !== "answer") return { kind: "failed", reason: "script does not answer" };
  const [word = "", why = ""] = got.words.split(" ");
  if (word === "refused") return { kind: "refused", reason: REFUSED[why] ?? "script is outdated" };
  if (word !== "reloading") return { kind: "failed", reason: "script does not answer" };
  const message = await port.waitFor(
    (t) => /^(ready \d+ \S+|reload failed \w+)\s*$/.test(t),
    config.reloadSeconds * 1000,
  );
  if (message === undefined) return { kind: "failed", reason: "no ready" };
  const ready = /^ready (\d+) (\S+)/.exec(message);
  return ready
    ? { kind: "reloaded", version: Number(ready[1]), buildId: ready[2]! }
    : { kind: "failed", reason: "reload failed" };
}
