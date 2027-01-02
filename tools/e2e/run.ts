/** The order of a run, when it ends early, and cleaning up (038/D1, D8, D11). */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { PROTOCOL, ping, requestText, sendReload, sendSave, sendState, type ChannelDeps } from "../../src/channel.ts";
import { configFile, loadConfig, type Config } from "../../src/config.ts";
import { transfer } from "../../src/device.ts";
import { installAndReload, reloadProblem, wrongScript, type BuiltScript } from "../../src/install.ts";
import type { OpenPort, Port } from "../../src/midi.ts";
import type { Deps } from "../../src/source.ts";
import { crashReport, readBefore, textOf, type Before } from "./crash.ts";
import * as device from "./device.ts";
import { CallRefused, GROUPS, Mismatch, installGroup, type GroupContext, type Value } from "./groups.ts";
import { operator, type Operator } from "./operate.ts";
import * as ready from "./ready.ts";
import { runPass } from "./interface.ts";
import { callName, groupLine, pictureLines, timeLines, type GroupResult, type Times } from "./report.ts";
import { SCREEN_LIMIT_MS, type OpenScreen } from "./screen.ts";
import { readCalls, readSdk } from "./script.ts";

/** The letter of the messages to the script of the test. */
export const E2E_REQUEST = 0x72;
/** A load takes seconds; no answer after this long means that the MPC asks something. */
const LOAD_SECONDS = 30;

export interface E2eOptions {
  deps: Deps & ChannelDeps;
  /** The test project from the repo. */
  project: Buffer;
  script: BuiltScript;
  testScript: BuiltScript;
  /** The screen of the MPC; undefined if this computer has no password for it, and the run does not start. */
  openScreen?: OpenScreen;
  /** How long the first picture and sound may take. */
  screenLimitMs?: number;
  /** The kept result of the pass over the script interface; written only with `renewInterface`. */
  interfaceFile?: string;
  renewInterface?: boolean;
  /** Run only these groups after Install, for building a check; such a run is not the one of the spec. */
  only?: string[];
  /** Where the project file of a failed group goes; emptied at the start. */
  outDir: string;
  /** Said in the report: which branch the script is from. */
  source: string;
  out: (line: string) => void;
  /** Ctrl+C, or the terminal was closed. */
  signal?: AbortSignal;
  roots?: device.E2eRoots;
  clock?: () => number;
}

/** Ends the run; no further group is tried. */
class Stop extends Error {}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const TOO_OLD =
  "the script on the MPC is too old for the safety copy, or its protocol number is another than the one of this checkout. " +
  "Install the one of this checkout first: npm run install-script. If the protocol number differs, install it with a tool " +
  "that has the number of the script on the MPC: npm run build-script here, then node src/cli.ts script install " +
  "<this folder>/build/mpcmate.lua in the checkout of that tool";

/** The settings of the user with `readOnly` set as the test needs it; the file of the user is only read. */
export function envWith(env: Deps["env"], readOnly: boolean): { env: Deps["env"]; dir: string } {
  let user: Record<string, unknown> = {};
  try {
    user = JSON.parse(readFileSync(configFile(env), "utf8")) as Record<string, unknown>;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
  }
  const dir = mkdtempSync(join(tmpdir(), "mpc-mate-e2e-"));
  mkdirSync(join(dir, "mpc-mate"));
  writeFileSync(join(dir, "mpc-mate", "config.json"), JSON.stringify({ ...user, readOnly }));
  // an empty cache: the pads must not come from the last copy of a song of the user
  return { env: { ...env, XDG_CONFIG_HOME: dir, XDG_CACHE_HOME: dir }, dir };
}

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** Exit code: 0 all groups ok, 1 a group failed, 2 not started or ended early. */
export async function runE2e(o: E2eOptions): Promise<0 | 1 | 2> {
  const roots = o.roots ?? device.E2E_ROOTS;
  const wait = o.deps.sleep ?? sleep;
  const clock = o.clock ?? (() => performance.now());
  const alive = () => {
    if (o.signal?.aborted) throw new Stop("stopped with Ctrl+C");
  };
  const temporary: string[] = [];
  let port: Port | undefined;
  try {
    const unknown = (o.only ?? []).filter((name) => !GROUPS.some((g) => same(g.name, name)));
    if (unknown.length || o.only?.length === 0)
      throw new Stop(`--only takes these groups: ${GROUPS.map((g) => g.name).join(", ")}`);
    // read first: a broken settings file stops everything
    loadConfig(o.deps.env);
    const rw = envWith(o.deps.env, false);
    temporary.push(rw.dir);
    const ro = envWith(o.deps.env, true);
    temporary.push(ro.dir);
    const config = loadConfig(rw.env);
    const d: device.Device = { run: o.deps.run, config, roots };
    // the order matters: without the enhancements no script answers, and the look would blame the USB cable (065/D11)
    if (!o.openScreen) throw new Stop(ready.NO_PASSWORD);
    const switches = await ready.checkSwitches(d);
    port = await o.deps.midi((config.saveSeconds + 10) * 1000);
    const held = hold(port);
    const deps = { ...o.deps, midi: held, env: rw.env };

    const seen = await look(d, port, deps, alive);
    await ready.firstPictureAndSound(o.openScreen, o.screenLimitMs ?? SCREEN_LIMIT_MS);
    alive();
    const before = await readBefore(d, switches);
    const start = await safetyCopy(d, port, deps, seen);
    const readOnly = { ...deps, env: ro.env };
    return await tested({ o, open: o.openScreen, d, config, port, deps, readOnly, start, before, wait, clock, alive });
  } catch (err) {
    o.out(`Not started: ${textOf(err)}`);
    return 2;
  } finally {
    port?.close();
    for (const dir of temporary) rmSync(dir, { recursive: true, force: true });
  }

  /** The MPC answers with a script that can copy and is free. */
  async function look(d: device.Device, port: Port, deps: Deps, alive: () => void): Promise<device.Seen> {
    const there = await ping(port, d.config);
    if (there.kind === "failed")
      throw new Stop(`${there.reason}. Check the USB cable and the script (mpc-mate script install).`);
    if (there.version !== PROTOCOL) throw new Stop(TOO_OLD);
    await quiet(port, d.config, deps);
    const seen = await device.look(d);
    alive();
    return seen;
  }

  /** Saves the open project aside and says where it is; nothing is installed before this has worked (D11). */
  async function safetyCopy(d: device.Device, port: Port, deps: Deps, seen: device.Seen): Promise<device.Seen> {
    await device.clearWorkCopy(d);
    const words = await sendSave(port, d.config);
    if (words === "refused outdated") throw new Stop(TOO_OLD);
    if (words !== "saved") throw new Stop(`the safety copy could not be made (${words ?? "no answer in time"})`);
    const missing = await device.missingSamples(d);
    if (missing.length) throw new Stop(`the safety copy is not complete, samples missing: ${missing.join(", ")}`);
    const own = seen.project === device.testProject(d.roots);
    const dir = own ? device.ownCopyDir(d.roots) : d.roots.safety;
    const name = await device.keepCopy(d, dir, seen.project, own ? 1 : device.SAFETY_COPIES, deps.now());
    const shown = own ? "mpc-mate-e2e > own-copy" : "mpc-mate-safety";
    o.out(`Safety copy: Internal > ${shown} > ${name}`);
    return seen;
  }
}

/** The port stays open for the whole run; the functions of mpc-mate close what they open, so theirs does nothing. */
function hold(port: Port): OpenPort {
  return async () => ({
    request: (...args) => port.request(...args),
    waitFor: (...args) => port.waitFor(...args),
    drain: () => port.drain(),
    close: () => {},
  });
}

/** Ends the run if the MPC is not free; what cannot be read counts as not free. */
async function quiet(port: Port, config: Config, deps: Pick<Deps, "now">): Promise<void> {
  const got = await sendState(port, config, deps.now);
  if (got.kind === "none") {
    if (got.reason === "script is outdated") throw new Stop(TOO_OLD);
    throw new Stop(`the MPC does not answer (${got.reason})`);
  }
  const s = got.state;
  if (s.playing === true) throw new Stop("the MPC is playing");
  if (s.record !== undefined && s.record !== "off") throw new Stop("the MPC is recording");
  if (s.popup !== undefined && s.popup !== "No Popup") throw new Stop("a dialog or menu is open on the MPC");
  if (s.playing === undefined || s.record === undefined || s.popup === undefined)
    throw new Stop("what the MPC does cannot be read");
}

interface Run {
  o: E2eOptions;
  open: OpenScreen;
  d: device.Device;
  config: Config;
  port: Port;
  deps: Deps & ChannelDeps;
  readOnly: Deps;
  start: device.Seen;
  before: Before;
  wait: (ms: number) => Promise<void>;
  clock: () => number;
  alive: () => void;
}

/** From the install on: whatever happens, the script of the test is removed and the report is printed. */
async function tested(r: Run): Promise<0 | 1 | 2> {
  const { o, d, config, deps, wait, alive } = r;
  const names = ["Install", ...GROUPS.map((g) => g.name)];
  const results: GroupResult[] = names.map((name) => ({ name, outcome: "not run" }));
  const times: Times = {};
  const target = device.testProject(d.roots);
  let ended: string | undefined;
  let loaded = false;
  let placed = false;
  let saved: Buffer | undefined;
  /** `perhaps`: the copying broke off, or another script reported. */
  let installed: "no" | "perhaps" | "yes" = "no";
  /** The process of the app has changed or gone: from then on nothing more goes over USB or to the screen. */
  let crashed = false;
  let lastRequest = "";
  /** The last request got no answer; it stays the last call until another one is answered. */
  let silent = false;
  const notes: string[] = [];

  const sameProcess = async () => {
    if (crashed) return false;
    // what cannot be looked at does not count as a crash
    const seen = await device.look(d).catch(() => undefined);
    crashed = seen !== undefined && (seen.app !== r.start.app || seen.pid !== r.start.pid);
    return !crashed;
  };

  /** The port, noting the last request; after one without an answer the process is looked at. */
  const port: Port = {
    async request(...args) {
      if (crashed) return { kind: "none" };
      const first = [args[1]].flat()[0]!;
      if (!silent) lastRequest = first;
      const reply = await r.port.request(...args);
      silent = reply.kind !== "answer";
      if (silent) await sameProcess();
      else lastRequest = first;
      return reply;
    },
    waitFor: (...args) => r.port.waitFor(...args),
    drain: () => r.port.drain(),
    close: () => {},
  };
  const held: Run["deps"] = { ...deps, midi: hold(port) };

  const call = (cmd: string, seconds: number = LOAD_SECONDS, fields = {}) => e2eCall(port, cmd, seconds, fields);

  /** Opens the test project, after a look that nothing stands against it (D11). */
  const load = async (first: boolean) => {
    alive();
    await quiet(port, config, held);
    const seen = await device.look(d, { dropAutoSave: true });
    if (seen.app !== r.start.app || seen.pid !== r.start.pid) throw new Stop("the app was restarted");
    const want = first ? r.start.project : target;
    if (seen.project !== want) throw new Stop(`another project is open: ${seen.project || "one never saved"}`);
    const words = await call(first ? "open" : "again");
    if (words === undefined)
      throw new Stop(`no answer in ${LOAD_SECONDS} s. The MPC is probably asking something, look at its screen`);
    if (words !== "opened slots=0")
      throw new Stop(`the test project was not opened with empty slots (${words.replace(/^refused /, "")})`);
    loaded = true;
    for (let i = 0; (await device.look(d)).project !== target; i++) {
      if (i === 6) throw new Stop("the MPC does not name the test project as the open one");
      await wait(500);
    }
  };

  const mpc = async (path: string, ...args: (string | number)[]): Promise<Value | undefined> =>
    valueOf(path, await call("call", config.answerSeconds, { path, args }));
  const screen = operator({
    open: r.open,
    command: (cmd) => call(cmd, config.answerSeconds),
    mpc,
    outDir: o.outDir,
    wait,
  });

  const context: GroupContext = {
    mpc,
    operate: screen.operate,
    ask: screen.ask,
    pass: async () => {
      const got = await runPass({
        command: (cmd, fields) => call(cmd, config.answerSeconds, fields),
        sdk: readSdk(),
        calls: readCalls(),
        file: o.interfaceFile ?? fileURLToPath(new URL("interface.json", import.meta.url)),
        renew: o.renewInterface ?? false,
      });
      notes.push(...got.notes);
      return got.result;
    },
    deps: held,
    readOnly: { ...r.readOnly, midi: held.midi },
    times,
    wait,
    clock: r.clock,
    save: async () => {
      const words = await call("save");
      if (words !== "saved") throw new Mismatch(`the test project could not be saved (${words ?? "no answer"})`);
      saved = await transfer(d.run, config, device.savedProject(d.roots));
      return saved;
    },
    alive: sameProcess,
    change: async () => {
      const words = await call("change", config.answerSeconds);
      if (words !== "changed") throw new Mismatch(`the change could not be made (${words ?? "no answer"})`);
    },
  };

  /** Stops what plays and closes what is open; a failure of that is said and ends nothing by itself. */
  const tidy = async (after: string) => {
    try {
      await screen.tidy();
    } catch (err) {
      o.out(`Not tidied up after ${after}: ${textOf(err)}`);
    }
  };

  const group = async (result: GroupResult, run: () => Promise<void>) => {
    saved = undefined;
    screen.begin(result.name);
    try {
      await run();
      result.outcome = "ok";
      await tidy(result.name);
    } catch (err) {
      if (err instanceof Stop) throw err;
      result.outcome = "failed";
      result.detail = textOf(err);
      if (!(await sameProcess())) throw new Stop("the app was restarted");
      // first of all: everything that follows changes the screen
      try {
        result.picture = await screen.failure(`${result.name}-failure`);
      } catch (why) {
        result.noPicture = textOf(why);
      }
      await tidy(result.name);
      // saved now: the file from before the failure would not show it
      result.earlier = await context.save().then(
        () => false,
        () => true,
      );
      if (saved) {
        const file = join(o.outDir, `${result.name.toLowerCase().replaceAll(" ", "-")}.xpj`);
        writeFileSync(file, saved);
        result.file = file;
      }
    } finally {
      // open only while needed, so that the times stay comparable (D18)
      await screen.release();
    }
  };

  const install = results[0]!;
  const end: { picture?: string; noPicture?: string } = {};
  try {
    rmSync(o.outDir, { recursive: true, force: true });
    mkdirSync(o.outDir, { recursive: true });
    alive();
    try {
      await device.placeProject(d, o.project);
      placed = true;
      await device.placeScript(d, o.testScript);
      installed = "perhaps";
      const done = await installAndReload(held, config, o.script);
      installed = "yes";
      if (done.kind !== "reloaded")
        throw new Error(
          done.why === "reload" ? reloadProblem(done.result, config) : `the script was copied, but ${done.why}`,
        );
      // the script before has reloaded so far; only a second time shows that the new one can
      const again = await sendReload(port, config);
      if (again.kind !== "reloaded") throw new Error(reloadProblem(again, config));
      if (again.buildId !== o.script.buildId) throw wrongScript(again.buildId, o.script.buildId);
      // the script of the test is loaded by the same reload, possibly a moment later
      const until = Date.now() + config.reloadSeconds * 1000;
      while ((await call("ping", config.answerSeconds)) !== "pong") {
        if (Date.now() >= until) throw new Error("the script of the test does not answer");
        await wait(500);
      }
    } catch (err) {
      install.outcome = "failed";
      install.detail = textOf(err);
      throw new Stop("the install failed");
    }
    await load(true);
    await group(install, () =>
      installGroup(
        context,
        async () => {
          const got = await ping(port, config);
          if (got.kind !== "pong") throw new Mismatch(`ping: ${got.reason}`);
        },
        async () => {
          const got = await sendState(port, config, deps.now);
          if (got.kind !== "state") throw new Mismatch(`state: ${got.reason}`);
        },
      ),
    );
    let last = install;
    for (const [i, g] of GROUPS.entries()) {
      if (o.only && !o.only.some((name) => same(g.name, name))) continue;
      await load(false);
      last = results[i + 1]!;
      await group(last, () => g.run(context));
    }
    // no loading comes after the last group, so its failure is looked at here
    if (last.outcome === "failed") await quiet(port, config, held);
    if (!(await sameProcess())) throw new Stop("the app was restarted");
  } catch (err) {
    // nothing is sent to an app that was restarted
    const same = await device.look(d).then(
      (seen) => seen.app === r.start.app && seen.pid === r.start.pid,
      () => false,
    );
    if (!same) await sameProcess();
    ended = crashed ? "the app was restarted" : textOf(err);
    if (installed !== "no" && same) {
      try {
        end.picture = await screen.failure("ended");
      } catch (why) {
        end.noPicture = textOf(why);
      }
      await tidy("the early end");
    }
  } finally {
    await screen.release();
    if (placed) {
      for (const line of await cleanUp({ ...r, port }, crashed)) o.out(line);
      // a restart during the cleaning up counts too
      if (!(await sameProcess())) ended ??= "the app was restarted";
    }
  }

  const failed = results.filter((g) => g.outcome === "failed").length;
  o.out(
    `${{ no: "Not installed", perhaps: "Perhaps installed", yes: "Tested" }[installed]}: script ${o.script.buildId}, ${o.source}`,
  );
  if (o.only) o.out(`Partial run, only Install and ${o.only.join(", ")}`);
  o.out("");
  for (const g of results) o.out(groupLine(g));
  o.out("");
  for (const line of timeLines(times)) o.out(line);
  for (const line of notes) o.out(line);
  for (const line of pictureLines(screen.pictures, results, end)) o.out(line);
  if (crashed) {
    const dir = join(o.outDir, "crash");
    for (const line of await crashReport(d, r.before, callName(lastRequest), dir, wait)) o.out(line);
  }
  if (ended !== undefined) o.out(`Ended early: ${ended}`);
  const closing = [];
  if (failed > 0) closing.push(`${failed} of ${results.length} groups failed.`);
  if (installed !== "no" && (failed > 0 || ended !== undefined))
    closing.push(
      `The tested script ${installed === "yes" ? "is still" : "may be"} on the MPC; back to the one of develop: npm run install-script in a checkout of develop`,
    );
  if (closing.length) o.out(closing.join(" "));
  if (loaded && !crashed) o.out("The test project is open on the MPC.");
  return ended !== undefined ? 2 : failed > 0 ? 1 : 0;
}

/** A command to the script of the test; `undefined` is no answer. */
export async function e2eCall(port: Port, cmd: string, seconds: number, fields = {}): Promise<string | undefined> {
  const id = crypto.randomUUID();
  const reply = await port.request(id, requestText(id, cmd, fields), seconds * 1000, E2E_REQUEST);
  if (reply.kind !== "answer") return undefined;
  const prefix = `answer ${id} `;
  return reply.text
    .split("\n")
    .find((l) => l.startsWith(prefix))
    ?.slice(prefix.length);
}

/** What `call` of the script of the test answered. */
export function valueOf(path: string, words: string | undefined): Value | undefined {
  if (words === undefined) throw new Mismatch(`${path}: no answer`);
  const refused = /^refused (.*)$/.exec(words);
  if (refused) throw new CallRefused(path, refused[1]!);
  const got = /^ok (\w+):(.*)$/.exec(words);
  if (!got) throw new Mismatch(`${path}: ${decodeURIComponent(words)}`);
  const [, type, value = ""] = got;
  if (type === "nil") return undefined;
  if (type === "table" || type === "userdata") throw new Mismatch(`${path}: a table cannot be read`);
  if (type === "number") return Number(value);
  if (type === "boolean") return value === "true";
  return decodeURIComponent(value);
}

/** Takes the script of the test off; returns what has to be said about that. */
async function cleanUp({ d, config, port }: Run, crashed: boolean): Promise<string[]> {
  const said: string[] = [];
  try {
    await device.removeTestScript(d);
    if (crashed) return said;
    const reload = await sendReload(port, config);
    if (reload.kind !== "reloaded")
      said.push(
        `The script of the test stays loaded until the next reload or restart: ${reloadProblem(reload, config)}`,
      );
  } catch (err) {
    said.push(`The script of the test may still be on the MPC: ${textOf(err)}`);
  }
  try {
    await device.look(d);
  } catch (err) {
    said.push(`Whether the app was restarted is not known: ${textOf(err)}`);
  }
  return said;
}
