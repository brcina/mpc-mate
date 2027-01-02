/** A made-up MPC for the end-to-end test: a folder for its files, the real `sh` for the calls, both scripts behind the port. */
import { spawnSync } from "node:child_process";
import {
  appendFileSync,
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
import { PPQ } from "../src/model.ts";
import type { OpenPort, Port } from "../src/midi.ts";
import type { SshRunner } from "../src/ssh.ts";
import { E2E_REQUEST, runE2e, type E2eOptions } from "../tools/e2e/run.ts";
import { SWITCHES } from "../tools/e2e/ready.ts";
import { sdkNames } from "../tools/e2e/interface.ts";
import { connectScreen } from "../tools/e2e/screen.ts";
import { seconds } from "../tools/e2e/sound.ts";
import { readCalls, readSdk } from "../tools/e2e/script.ts";
import { makeXpj, scriptReader, tempEnv, type ScriptRead } from "./helpers.ts";
import { screenServer, RATE, type Input, type ScreenServerOptions } from "./screen-server.ts";

export const TEST_PROJECT = "/nvme/mpc-mate-e2e/mpc-mate-test.xpj";
export const TRACKS = ["Lead", "Lead 2", "DrmSynth", "Drums", "Keygroup 001", "MIDI 001", "CV 001", "Audio 001"];

/** The type of each, as the MPC gives it, and as the project file has it. */
const TYPES = ["Plugin", "Plugin", "Plugin", "Drum", "Keygroup", "MIDI", "CV", "Audio"];
const PROGRAM_TYPES: Record<string, number> = { Drum: 0, Keygroup: 1, Plugin: 3, MIDI: 4, CV: 5, Audio: 6 };
/** The types that hold notes (048). */
const NOTE_TYPES = ["Drum", "Keygroup", "Plugin", "MIDI", "CV"];
const typeOf = (track: string) => TYPES[TRACKS.indexOf(track)]!;

type Note = [number, number, number, number];
/** The key codes the test types with, as the keyboard of the made-up MPC reads them. */
const KEY_NAMES: Record<number, string> = { 3: "2", 6: "5", 7: "6", 18: "e", 57: " " };
/** What the made-up firmware does not have, as 3.11.0.12. */
export const NOT_THERE = /^mpc\.(filesystem\.|tui\.Open$|example\.)/;
export const FIRMWARE = "3.11.0.12";
export const DUMP = "data/sentry/.sentry-db/pending/1a2b.dmp";

export interface Faults {
  /** A written clip is one pulse short. */
  short?: boolean;
  /** Only a clip of more than 64 beats gets too short (056). */
  shortLong?: boolean;
  /** Notes start one pulse later than asked. */
  late?: boolean;
  /** The notes added to a copy are left out. */
  noAdded?: boolean;
  /** Any track takes notes. */
  anyTrack?: boolean;
  /** A new clip on the drum track is one note off. */
  wrongPad?: boolean;
  /** Taking back leaves a clip that is not on a plugin track. */
  keptOnTakeBack?: boolean;
  /** Taking back does not look at the history. */
  noHistory?: boolean;
  /** `reload` answers but the new script never reports. */
  noReady?: boolean;
  /** The new script loads but cannot reload itself. */
  noSecondReady?: boolean;
  /** The second reload brings up another script. */
  otherSecond?: boolean;
  /** A tap on the name of a track opens no keyboard. */
  noKeyboard?: boolean;
  /** The connection to the screen breaks at the first drag. */
  cutAtDrag?: boolean;
  /** A tap on the menu button opens nothing. */
  deadMenu?: boolean;
  /** The script reads no tempo. */
  noTempo?: boolean;
  /** The tempo comes as a table. */
  tableTempo?: boolean;
  /** `kinds` finds no name at all. */
  nothingThere?: boolean;
  /** What a call outside the list is answered with. */
  unlisted?: string;
  /** A launch starts the playback and then answers with an error. */
  launchFails?: boolean;
  /** The minidump of a crash is written in this many further steps, one per look at it. */
  dumpGrows?: number;
}

/** How what is played differs from the clips. */
export interface SoundFaults {
  /** A short sound before anything is launched. */
  early?: boolean;
  /** Seconds between the launch and the sound. */
  delay?: number;
  /** The clip is over after this many seconds by itself. */
  over?: number;
  /** Seconds it still sounds after the stop. */
  tail?: number;
  /** How loud that is, as a velocity; full if not given. */
  tailLevel?: number;
  /** The stop has no effect. */
  endless?: boolean;
  /** The second note of a clip comes this many seconds later. */
  shift?: number;
  /** Every note sounds as loud as one of velocity 100. */
  flat?: boolean;
}

export interface FakeOptions {
  faults?: Faults;
  /** Answers instead of the script: the key is the command, the test script's as `e2e:<cmd>`; `null` is no answer. */
  answers?: Record<string, string | null>;
  playing?: boolean;
  recording?: boolean;
  /** Called before a command is answered, with how often it has come: the user or the app does something meanwhile. */
  before?: (name: string, nth: number, mpc: Meanwhile, request: Record<string, unknown>) => void;
  /** Changes the kept result of the pass that the run starts with; `null` is no file. */
  kept?: null | ((kept: { there: string[]; missing: string[] }) => void);
  /** The call of this entry answers with an error. */
  callError?: string;
  settings?: Record<string, unknown>;
  popup?: () => string;
  /** The open project; "" was never saved. */
  project?: string;
  /** Sample paths the copy names, and the files that are there. */
  samples?: { named: string[]; there: string[] };
  ping?: number;
  /** A launched clip makes no sound, as with the volume of the MPC turned down. */
  mute?: boolean;
  sound?: SoundFaults;
  /** Called with each input of the screen, before the MPC takes it. */
  onInput?: (input: Input, outDir: string) => void;
  /** How the screen of the MPC behaves. */
  screen?: ScreenServerOptions;
  /** Names of switches that are off; `null` is one the settings do not have. */
  switches?: Record<string, "0" | null>;
  /** The password on the computer; `null` if it has none. */
  password?: string | null;
}

/** What can happen on the MPC during a run. */
export interface Meanwhile {
  open: (project: string) => void;
  restart: () => void;
  /** The app dies: another process, no answer any more, and the enhancements are off. */
  crash: (o?: { dump?: boolean }) => void;
  put: (path: string, data: string) => void;
  /** The request that has just come gets no answer. */
  ignore: () => void;
  /** The journal of the app cannot be read any more. */
  blockJournal: () => void;
  /** Someone adds a clip to the open project. */
  addClip: () => void;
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
  const program = (name: string, body: string) => {
    writeFileSync(join(bin, name), `#!/bin/sh\n${body}\n`);
    chmodSync(join(bin, name), 0o755);
  };
  program("systemctl", `case "$*" in *MainPID*) cat '${root}/pid';; *) cat '${root}/app';; esac`);
  // a cursor is the number of lines the journal had
  program(
    "journalctl",
    `[ -e '${root}/journal' ] || { echo "no journal files" >&2; exit 1; }
case "$*" in
  *--show-cursor*) echo "-- cursor: $(wc -l < '${root}/journal')";;
  *--after-cursor=*) for a; do case "$a" in --after-cursor=*) n=\${a#*=};; esac; done; tail -n +$((n + 1)) '${root}/journal';;
  *) cat '${root}/journal';;
esac`,
  );
  writeFileSync(at("app"), "start-1\n");
  writeFileSync(at("pid"), "100\n");
  writeFileSync(at("journal"), "from before the run\n");
  const switches = SWITCHES.map(([name]) => [name, name in (o.switches ?? {}) ? o.switches![name] : "1"]);
  writeFileSync(
    at("data/Settings/MPC/MPC.settings"),
    [...switches, ["RemoteScreenPassword", "1"]]
      .filter(([, val]) => val !== null)
      .map(([name, val]) => `  <VALUE name="Enhancements.${name}" val="${val}"/>\n`)
      .concat(
        '  <VALUE name="Enhancements.Launchers" val="1"/>\n',
        '  <VALUE name="Enhancements.VST2Support" val="0"/>\n',
      )
      .join(""),
  );
  /** What the made-up app shows; a loading puts it back. */
  const fresh = () => ({
    mode: "Main Mode",
    popup: "No Popup",
    keyboard: false,
    typed: "",
    names: [...TRACKS],
    volumes: [0.64, -7.02, 0, 0, 0, 0, 0, 0],
  });
  let app = fresh();
  /** The keys the screen got, for the tests. */
  const keys: number[] = [];
  /** As the MPC: a key without a release stays down, and a second press of it is lost. */
  const held = new Set<number>();
  let down: [number, number] | undefined;

  const tapped = (x: number, y: number): boolean => {
    const at = (px: number, py: number) => x === px && y === py;
    const to = (popup: string) => {
      app.popup = popup;
      return true;
    };
    if (app.keyboard) {
      if (!at(40, 55)) return false;
      app.keyboard = false;
      return true;
    }
    if (app.popup === "Mode Select") return at(60, 52) && to("No Popup");
    if (app.popup === "Track Edit") return at(327, 372) ? to("Track Settings") : at(746, 770) && to("No Popup");
    if (app.popup === "Track Settings") {
      if (at(1112, 210) && !o.faults?.noKeyboard) {
        app.keyboard = true;
        app.typed = "";
        return true;
      }
      return at(1152, 90) && to("No Popup");
    }
    if (app.mode !== "Main Mode") return false;
    if (at(60, 52)) return !o.faults?.deadMenu && to("Mode Select");
    return at(1220, 470) && to("Track Edit");
  };

  const onInput = (input: Input): boolean => {
    o.onInput?.(input, outDir);
    const { kind, x, y } = input;
    if (kind === 0) down = [x, y];
    if (kind === 9) held.delete(x);
    if (kind === 8) {
      if (held.has(x)) return false;
      held.add(x);
      keys.push(x);
      if (!app.keyboard) return false;
      const letter = KEY_NAMES[x];
      if (letter !== undefined) app.typed += letter;
      if (x === 28) {
        app.names[2] = app.typed;
        app.keyboard = false;
      }
      return true;
    }
    if (kind !== 2 || !down) return false;
    const [fromX, fromY] = down;
    down = undefined;
    if (fromX === x && fromY === y) return tapped(x, y);
    if (app.mode !== "Track Mixer" || fromX !== 607 || fromY !== 411) return false;
    if (o.faults?.cutAtDrag) {
      void server!.then((s) => s.cut());
      return false;
    }
    app.volumes[1]! -= (y - fromY) / 16;
    return true;
  };

  const faulty: SoundFaults = o.sound ?? {};
  /** A square wave into `pcm`, from and to seconds. */
  const tone = (pcm: Buffer, from: number, to: number, velocity: number) => {
    for (let f = Math.round(from * RATE); f < Math.min(Math.round(to * RATE), pcm.length / 4); f++)
      for (const c of [0, 2]) pcm.writeInt16LE(Math.round((f % 100 < 50 ? 1 : -1) * velocity * 20000), f * 4 + c);
    return pcm;
  };
  const silence = (seconds: number) => Buffer.alloc(Math.round(seconds * RATE) * 4);
  /** What the clip sounds like at 120 BPM, for as long as a check lets it play; stereo PCM16. */
  const rendered = (notes: Note[]) => {
    const pcm = silence(Math.min(faulty.over ?? 1.7, 1.7));
    notes.forEach(([, start, velocity, length], i) => {
      const from = (start / PPQ) * 0.5 + (i ? (faulty.shift ?? 0) : 0);
      tone(pcm, from, from + (length / PPQ) * 0.5, faulty.flat ? 0.8 : velocity);
    });
    // over by itself: silence until the check stops it
    return Buffer.concat([silence(faulty.delay ?? 0), pcm, silence(1.7 - pcm.length / 4 / RATE)]);
  };
  /** What comes after a stop. */
  const stopSound = () => {
    if (faulty.endless) return tone(silence(1.5), 0, 1.5, 1);
    const tail = faulty.tail ?? 0;
    return Buffer.concat([tone(silence(tail), 0, tail, faulty.tailLevel ?? 1), silence(4)]);
  };
  /** Before the launch: silence, with the fault a short sound in it. */
  const leadIn = () => (faulty.early ? tone(silence(0.2), 0.02, 0.04, 1) : silence(0.2));
  let server: ReturnType<typeof screenServer> | undefined;
  const openScreen = async () => {
    const s = await (server ??= screenServer({ onInput, live: leadIn(), ...o.screen }));
    const screen = await connectScreen({
      host: s.host,
      port: s.port,
      password: o.password ?? s.password,
      limitMs: 200,
    });
    // the made-up picture comes at once: no test waits long for it to get still
    const still = screen.still.bind(screen);
    screen.still = (quietMs = 300, limitMs) => still(Math.min(quietMs, 20), limitMs);
    // all of what comes before the launch has arrived when a check asks for the time
    const listen = screen.listen.bind(screen);
    screen.listen = async () => {
      const recording = await listen();
      while (seconds(recording) < 0.2) await new Promise((resolve) => setTimeout(resolve, 2));
      return recording;
    };
    return screen;
  };

  const names = sdkNames(readSdk());
  const kept = {
    firmware: FIRMWARE,
    there: names.filter((n) => !NOT_THERE.test(n)).sort(),
    missing: names.filter((n) => NOT_THERE.test(n)).sort(),
  };
  const interfaceFile = at("interface.json");
  if (o.kept !== null) {
    o.kept?.(kept);
    writeFileSync(interfaceFile, `${JSON.stringify(kept, null, 2)}\n`);
  }
  const reading = new Set(readCalls().flatMap((c) => (c.changes ? [] : [c.path])));
  let dead = false;
  let playing = false;
  /** How often the minidump still grows, once the app has crashed. */
  let growing = 0;

  const calls: string[] = [];
  const commands: string[] = [];
  const setCurrent = (project: string) => {
    const file = at("data/Settings/MPC/CurrentProject");
    writeFileSync(file, `<VALUE name="lastProjectPath" val="${project.replaceAll("&", "&amp;")}"/>\n`);
    utimesSync(file, Date.now() / 1000 - 100, Date.now() / 1000 - 100);
  };
  setCurrent(o.project ?? "/media/x/Projects/My Song.xpj");

  let clips = new Map<string, { track: string; row: number; notes: Note[]; pulses: number }>();
  let history = 0;
  let record: { key: string; history: number } | undefined;

  const xpj = () =>
    makeXpj({
      tracks: app.names.map((name, i) => ({ name, program: { name, type: PROGRAM_TYPES[TYPES[i]!] } })),
      samples: (o.samples?.named ?? []).map((path) => ({ name: path, path })),
      sequences: [{ key: 0, value: { lengthBars: 4 } }],
      sharedClipMatrixData: Array.from({ length: 8 }, (_, i) => ({
        clips: [...clips.values()]
          .filter((c) => c.row === i + 1)
          .map((c) => ({
            key: c.track,
            value: {
              endPulses: c.pulses,
              loopEndPulses: c.pulses,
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
    // without `types` a tool from before 048 asks: plugin tracks only
    const types = r.types ? Object.values(r.types as object) : ["Plugin"];
    const refusedType = (name: string) => `refused track-type track=${encodeURIComponent(name)} type=${typeOf(name)}`;
    if (!o.faults?.anyTrack && !(types.includes(typeOf(track)) && NOTE_TYPES.includes(typeOf(track))))
      return refusedType(track);
    if (from && !NOTE_TYPES.includes(typeOf(from.track))) return refusedType(from.track);
    const key = `${track},${row}`;
    if (clips.has(key)) return "refused occupied free=2";
    const source = from && clips.get(`${from.track},${from.row}`);
    if (from && !source) return "refused source-missing";
    const base = source?.notes ?? [];
    const pulses = (source?.pulses ?? (r.pulses as number)) - (o.faults?.short ? 1 : 0);
    const cut = o.faults?.shortLong && pulses > 64 * PPQ ? 1 : 0;
    const added = (from && o.faults?.noAdded ? [] : notes).map((n): Note => [
      n[0] + (o.faults?.wrongPad && !from && track === "Drums" ? 1 : 0),
      n[1] + (o.faults?.late ? 1 : 0),
      n[2],
      n[3],
    ]);
    clips.set(key, { track, row, notes: [...base, ...added], pulses: pulses - cut });
    record = { key, history: ++history };
    return `written slot=0,${row} notes=${notes.length} events=${notes.length} selection=restored name=none steps=${history - 1}-${history}`;
  };

  const mpcMate = (cmd: string, r: Record<string, unknown>): string => {
    if (cmd === "ping") return "pong 5";
    if (cmd === "save") {
      put("nvme/mpc-mate/copy.xpj", xpj());
      for (const s of o.samples?.there ?? []) put(`nvme/mpc-mate/copy_[ProjectData]/${s}`, "wav");
      return "saved";
    }
    if (cmd === "write") return write(r);
    if (cmd === "takeback") {
      if (!record) return "refused nothing-to-take-back";
      if (record.history !== history && !o.faults?.noHistory) return "refused history-changed";
      if (!(o.faults?.keptOnTakeBack && typeOf(record.key.split(",")[0]!) !== "Plugin")) clips.delete(record.key);
      record = undefined;
      return "taken-back slot=0,1";
    }
    if (cmd === "reload") return "reloading";
    return "refused outdated";
  };

  /** One entry of the list of calls, as far as the groups use it. */
  const scriptCall = (path: string, args: unknown[]): string => {
    const index = Number(args[0]);
    if (path === o.callError) return "error bad%20argument";
    if (path === "mpc.engineMode.RequestModeChange") {
      app.mode = String(args[0]);
      return "ok nil:";
    }
    if (path === "mpc.tracks.normalTracks[#].Name") return `ok string:${encodeURIComponent(app.names[index]!)}`;
    if (path === "mpc.tracks.normalTracks[#].VolumeDB") return `ok number:${app.volumes[index]}`;
    if (path === "mpc.clipMatrix.TriggerClip") {
      playing = true;
      return o.faults?.launchFails ? "error boom" : "ok nil:";
    }
    if (path === "mpc.project.BPM" && o.faults?.tableTempo) return "ok table:table%3A%200x1";
    if (path === "mpc.project.BPM") return o.faults?.noTempo ? "ok nil:" : "ok number:120";
    if (path === "mpc.engine.Version") return `ok string:${FIRMWARE}`;
    return reading.has(path) ? "ok nil:" : (o.faults?.unlisted ?? "refused closed");
  };

  const testScript = (cmd: string, r: Record<string, unknown>): string => {
    if (!existsSync(at("nvme/MPC Documents/Devices/mpc-mate-e2e/mpce2e.lua"))) return "";
    if (cmd === "ping") return "pong";
    if (cmd === "open" || cmd === "again") {
      if (cmd === "again") put("nvme/mpc-mate-e2e/after.xpj", xpj());
      clips = new Map();
      record = undefined;
      app = fresh();
      setCurrent(TEST_PROJECT);
      return "opened slots=0";
    }
    if (cmd === "save") {
      put("nvme/mpc-mate-e2e/after.xpj", xpj());
      return "saved";
    }
    if (cmd === "state") {
      const project =
        app.names.length === TRACKS.length && app.names.filter((n) => TRACKS.includes(n)).length >= TRACKS.length - 1;
      const words = {
        mode: app.mode,
        popup: app.popup,
        playing: playing ? "yes" : "no",
        record: "0",
        project: project ? "yes" : "no",
      };
      return `state ${Object.entries(words)
        .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
        .join(" ")}`;
    }
    if (cmd === "stop") {
      playing = false;
      return "stopped";
    }
    if (cmd === "kinds")
      return `kinds ${Object.values(r.paths as object)
        .map((p) => (o.faults?.nothingThere || NOT_THERE.test(String(p)) ? "-" : "f"))
        .join("")}`;
    if (cmd === "call") return scriptCall(String(r.path), Object.values((r.args as object) ?? {}));
    history++;
    return "changed";
  };

  // a path the made-up MPC has named itself already lies under `root`
  const local = (text: string) =>
    text.replace(/'\/(nvme|tmp|data)\//g, (all, top, at) => (text.startsWith(root, at + 1) ? all : `'${root}/${top}/`));
  const run: SshRunner = async (args, { input }) => {
    const command = args.slice(args.findIndex((a) => a === "sh" || a.startsWith("cat "))).join(" ");
    const isScript = command.startsWith("sh");
    const script = isScript ? local(String(input)) : input;
    calls.push(isScript ? String(input) : command);
    if (growing && String(input).includes("stat -c")) {
      growing--;
      appendFileSync(at(DUMP), "+");
    }
    const r = spawnSync("sh", isScript ? ["-s"] : ["-c", local(command)], {
      input: script,
      env: { PATH: `${bin}:${process.env.PATH}` },
    });
    return { stdout: r.stdout, stderr: r.stderr.toString(), code: r.status ?? 255 };
  };

  let reloads = 0;
  let ignored = false;
  const readMessage = scriptReader();
  const port: Port = {
    async request(id, text, _timeout, kind) {
      let got: ScriptRead;
      for (const message of typeof text === "string" ? [text] : text) if ((got = readMessage(message))) break;
      if (!got) return { kind: "none" };
      if ("refused" in got) return { kind: "answer", text: `answer ${id} refused ${got.refused}` };
      const r = got.fields;
      const cmd = String(r.cmd);
      const test = kind === E2E_REQUEST;
      const name = test ? `e2e:${cmd}` : cmd;
      commands.push(name);
      o.before?.(
        name,
        commands.filter((c) => c === name).length,
        {
          open: setCurrent,
          restart: () => {
            writeFileSync(at("app"), "start-2\n");
            writeFileSync(at("pid"), "200\n");
          },
          crash: ({ dump = true } = {}) => {
            dead = true;
            writeFileSync(at("app"), "start-2\n");
            writeFileSync(at("pid"), "200\n");
            if (dump) put(DUMP, "memory");
            growing = o.faults?.dumpGrows ?? 0;
            appendFileSync(at("journal"), "call mpc.engine.Version()\n");
            const file = at("data/Settings/MPC/MPC.settings");
            let settings = readFileSync(file, "utf8");
            for (const name of ["Enabled", "RemoteScreen", "Launchers"])
              settings = settings.replace(`Enhancements.${name}" val="1"`, `Enhancements.${name}" val="0"`);
            writeFileSync(file, settings);
          },
          put,
          ignore: () => void (ignored = true),
          blockJournal: () => rmSync(at("journal")),
          addClip: () => void clips.set("Lead,8", { track: "Lead", row: 8, notes: [[60, 0, 1, PPQ]], pulses: PPQ }),
          blockInstall: () => {
            rmSync(at("tmp"), { recursive: true });
            writeFileSync(at("tmp"), "");
          },
        },
        r,
      );
      if (dead || ignored) {
        ignored = false;
        return { kind: "none" };
      }
      const made = o.answers && name in o.answers ? o.answers[name] : test ? testScript(cmd, r) : mpcMate(cmd, r);
      if (made === null || made === "") return { kind: "none" };
      // the sound follows the command, and has arrived before the answer does
      if (server && test && cmd === "call" && String(r.path) === "mpc.clipMatrix.TriggerClip") {
        const [column, row] = Object.values(r.args as object).map(Number);
        const clip = clips.get(`${app.names[column!]},${row}`);
        if (clip && !o.mute) await (await server).play(rendered(clip.notes));
      }
      if (server && test && cmd === "stop") await (await server).play(stopSound());
      const state =
        !test && cmd === "state"
          ? `state ${id} playing=${o.playing ? "yes" : "no"} record=${o.recording ? 1 : 0} popup=${encodeURIComponent(o.popup?.() ?? "No Popup")}\n`
          : "";
      const words = !test && cmd === "state" ? "state" : made;
      return { kind: "answer", text: `${state}answer ${id} ${words}` };
    },
    async waitFor(match) {
      const again = reloads++ > 0;
      const ready = o.faults?.otherSecond && again ? "ready 5 oldbuild" : "ready 5 newbuild";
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
      interfaceFile,
      source: "branch test",
      out: (line) => lines.push(line),
      clock: () => (ticks += (o.ping ?? 10) / 1),
      openScreen: o.password === null ? undefined : openScreen,
      screenLimitMs: 200,
      ...extra,
    });
  const ls = (path: string) => (existsSync(at(path)) ? readdirSync(at(path)).sort() : []);
  const read = (path: string) => readFileSync(at(path), "utf8");
  /** What the screen got, to see that nothing was sent. */
  const inputs = async () => (server ? (await server).inputs : []);
  return {
    root,
    playing: () => playing,
    interfaceFile,
    e2e,
    lines,
    calls,
    commands,
    ls,
    read,
    put,
    at,
    env,
    outDir,
    keys,
    inputs,
    openScreen,
  };
}
