/** A made-up MPC for the end-to-end test: a folder for its files, the real `sh` for the calls, both scripts behind the port. */
import { spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import type { BuiltScript } from "../src/install.ts";
import type { OpenPort, Port } from "../src/midi.ts";
import type { SshRunner } from "../src/ssh.ts";
import { E2E_REQUEST, runE2e, type E2eOptions } from "../tools/e2e/run.ts";
import { makeXpj, parseLua, tempEnv } from "./helpers.ts";

export const TEST_PROJECT = "/nvme/mpc-mate-e2e/mpc-mate-test.xpj";
const TRACKS = ["Lead", "Lead 2", "DrmSynth", "Drums"];

type Note = [number, number, number, number];
export interface Faults {
  /** Notes start one pulse later than asked. */
  late?: boolean;
  /** The notes added to a copy are left out. */
  noAdded?: boolean;
  /** Any track takes notes. */
  anyTrack?: boolean;
  /** Taking back does not look at the history. */
  noHistory?: boolean;
  /** `reload` answers but the new script never reports. */
  noReady?: boolean;
  /** The new script loads but cannot reload itself. */
  noSecondReady?: boolean;
  /** The second reload brings up another script. */
  otherSecond?: boolean;
}

export interface FakeOptions {
  faults?: Faults;
  /** Answers instead of the script: the key is the command, the test script's as `e2e:<cmd>`; `null` is no answer. */
  answers?: Record<string, string | null>;
  playing?: boolean;
  recording?: boolean;
  /** Called before a command is answered, with how often it has come: the user or the app does something meanwhile. */
  before?: (name: string, nth: number, mpc: Meanwhile) => void;
  settings?: Record<string, unknown>;
  popup?: () => string;
  /** The open project; "" was never saved. */
  project?: string;
  /** Sample paths the copy names, and the files that are there. */
  samples?: { named: string[]; there: string[] };
  ping?: number;
}

/** What can happen on the MPC during a run. */
export interface Meanwhile {
  open: (project: string) => void;
  restart: () => void;
  put: (path: string, data: string) => void;
  /** The folder for files on their way cannot be made any more. */
  blockInstall: () => void;
}

const built = (name: string, buildId: string): BuiltScript => ({
  name,
  lua: Buffer.from(`local BUILD_ID = "${buildId}"\n`),
  ini: Buffer.from("[info]\n"),
  buildId,
});

export function fakeE2eMpc(o: FakeOptions = {}) {
  const root = mkdtempSync(join(tmpdir(), "mpc-mate-e2e-mpc-"));
  const bin = join(root, "bin");
  const at = (path: string) => join(root, path);
  for (const dir of ["bin", "tmp", "data/Settings/MPC", "nvme/MPC Documents", "nvme/mpc-mate"])
    mkdirSync(at(dir), { recursive: true });
  writeFileSync(join(bin, "systemctl"), `#!/bin/sh\ncat '${root}/app'\n`);
  chmodSync(join(bin, "systemctl"), 0o755);
  writeFileSync(at("app"), "start-1\n");

  const calls: string[] = [];
  const commands: string[] = [];
  const setCurrent = (project: string) => {
    const file = at("data/Settings/MPC/CurrentProject");
    writeFileSync(file, `<VALUE name="lastProjectPath" val="${project.replaceAll("&", "&amp;")}"/>\n`);
    utimesSync(file, Date.now() / 1000 - 100, Date.now() / 1000 - 100);
  };
  setCurrent(o.project ?? "/media/x/Projects/My Song.xpj");

  let clips = new Map<string, { track: string; row: number; notes: Note[] }>();
  let history = 0;
  let record: { key: string; history: number } | undefined;

  const xpj = () =>
    makeXpj({
      tracks: TRACKS.map((name) => ({ name, program: { name, type: name === "Drums" ? 0 : 3 } })),
      samples: (o.samples?.named ?? []).map((path) => ({ name: path, path })),
      sequences: [],
      sharedClipMatrixData: Array.from({ length: 8 }, (_, i) => ({
        clips: [...clips.values()]
          .filter((c) => c.row === i + 1)
          .map((c) => ({
            key: c.track,
            value: {
              eventList: {
                events: c.notes.map(([note, start, velocity, length]) => ({
                  type: 3,
                  time: start,
                  note: { note, velocity, length },
                })),
              },
            },
          })),
      })),
    });
  const put = (path: string, data: Buffer | string) => {
    mkdirSync(dirname(at(path)), { recursive: true });
    writeFileSync(at(path), data);
  };

  const write = (r: Record<string, unknown>): string => {
    const track = r.track as string;
    const row = r.row as number;
    const notes = r.notes as Note[];
    const from = r.from as { track: string; row: number } | undefined;
    if (notes.some((n) => n[0] > 127)) return "refused invalid";
    if (!TRACKS.includes(track)) return "refused track-unknown known=Lead";
    if (row < 1 || row > 8) return `refused row-unknown rows=8 scene=${row}`;
    if (track === "Drums" && !o.faults?.anyTrack) return "refused track-type type=Drum";
    const key = `${track},${row}`;
    if (clips.has(key)) return "refused occupied free=2";
    const base = from ? clips.get(`${from.track},${from.row}`)!.notes : [];
    const added = (from && o.faults?.noAdded ? [] : notes).map((n): Note => [
      n[0],
      n[1] + (o.faults?.late ? 1 : 0),
      n[2],
      n[3],
    ]);
    clips.set(key, { track, row, notes: [...base, ...added] });
    record = { key, history: ++history };
    return `written slot=0,${row} notes=${notes.length} events=${notes.length} selection=restored name=none steps=${history - 1}-${history}`;
  };

  const mpcMate = (cmd: string, r: Record<string, unknown>): string => {
    if (cmd === "ping") return "pong 4";
    if (cmd === "save") {
      put("nvme/mpc-mate/copy.xpj", xpj());
      for (const s of o.samples?.there ?? []) put(`nvme/mpc-mate/copy_[ProjectData]/${s}`, "wav");
      return "saved";
    }
    if (cmd === "write") return write(r);
    if (cmd === "takeback") {
      if (!record) return "refused nothing-to-take-back";
      if (record.history !== history && !o.faults?.noHistory) return "refused history-changed";
      clips.delete(record.key);
      record = undefined;
      return "taken-back slot=0,1";
    }
    if (cmd === "reload") return "reloading";
    return "refused outdated";
  };

  const testScript = (cmd: string): string => {
    if (!existsSync(at("nvme/MPC Documents/Devices/mpc-mate-e2e/mpce2e.lua"))) return "";
    if (cmd === "ping") return "pong";
    if (cmd === "open" || cmd === "again") {
      if (cmd === "again") put("nvme/mpc-mate-e2e/after.xpj", xpj());
      clips = new Map();
      record = undefined;
      setCurrent(TEST_PROJECT);
      return "opened slots=0";
    }
    if (cmd === "save") {
      put("nvme/mpc-mate-e2e/after.xpj", xpj());
      return "saved";
    }
    history++;
    return "changed";
  };

  const local = (text: string) => text.replace(/'\/(nvme|tmp|data)\//g, (_, top) => `'${root}/${top}/`);
  const run: SshRunner = async (args, { input }) => {
    const command = args.slice(args.findIndex((a) => a === "sh" || a.startsWith("cat "))).join(" ");
    const isScript = command.startsWith("sh");
    const script = isScript ? local(String(input)) : input;
    calls.push(isScript ? String(input) : command);
    const r = spawnSync("sh", isScript ? ["-s"] : ["-c", local(command)], {
      input: script,
      env: { PATH: `${bin}:${process.env.PATH}` },
    });
    return { stdout: r.stdout, stderr: r.stderr.toString(), code: r.status ?? 255 };
  };

  let reloads = 0;
  const port: Port = {
    async request(id, text, _timeout, kind) {
      const r = parseLua(text.replace(/^return /, "")) as Record<string, unknown>;
      const cmd = String(r.cmd);
      const test = kind === E2E_REQUEST;
      const name = test ? `e2e:${cmd}` : cmd;
      commands.push(name);
      o.before?.(name, commands.filter((c) => c === name).length, {
        open: setCurrent,
        restart: () => writeFileSync(at("app"), "start-2\n"),
        put,
        blockInstall: () => {
          rmSync(at("tmp"), { recursive: true });
          writeFileSync(at("tmp"), "");
        },
      });
      const made = o.answers && name in o.answers ? o.answers[name] : test ? testScript(cmd) : mpcMate(cmd, r);
      if (made === null || made === "") return { kind: "none" };
      const state =
        !test && cmd === "state"
          ? `state ${id} playing=${o.playing ? "yes" : "no"} record=${o.recording ? 1 : 0} popup=${encodeURIComponent(o.popup?.() ?? "No Popup")}\n`
          : "";
      const words = !test && cmd === "state" ? "state" : made;
      return { kind: "answer", text: `${state}answer ${id} ${words}` };
    },
    async waitFor(match) {
      const again = reloads++ > 0;
      const ready = o.faults?.otherSecond && again ? "ready 4 oldbuild" : "ready 4 newbuild";
      const deaf = o.faults?.noReady || (o.faults?.noSecondReady && again);
      return !deaf && match(ready) ? ready : undefined;
    },
    drain() {},
    close() {},
  };
  const midi: OpenPort = async () => port;

  const env = tempEnv({}, { readOnly: true, ...o.settings });
  const lines: string[] = [];
  let now = Date.UTC(2026, 11, 29, 21, 5, 0);
  let ticks = 0;
  const outDir = join(root, "out");
  const e2e = (extra: Partial<E2eOptions> = {}) =>
    runE2e({
      deps: { run, midi, env, now: () => new Date((now += 1000)), sleep: async () => {} },
      project: makeXpj(),
      script: built("mpcmate", "newbuild"),
      testScript: built("mpce2e", "testbuild"),
      outDir,
      source: "branch test",
      out: (line) => lines.push(line),
      clock: () => (ticks += (o.ping ?? 10) / 1),
      ...extra,
    });
  const ls = (path: string) => (existsSync(at(path)) ? readdirSync(at(path)).sort() : []);
  const read = (path: string) => readFileSync(at(path), "utf8");
  return { root, e2e, lines, calls, commands, ls, read, put, at, env, outDir };
}
