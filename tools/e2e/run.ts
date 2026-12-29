/** The order of a run, when it ends early, and cleaning up (038/D1, D8, D11). */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PROTOCOL, ping, requestText, sendReload, sendSave, sendState, type ChannelDeps } from "../../src/channel.ts";
import { configFile, loadConfig, type Config } from "../../src/config.ts";
import { transfer } from "../../src/device.ts";
import { FetchFailure } from "../../src/errors.ts";
import { installAndReload, reloadProblem, wrongScript, type BuiltScript } from "../../src/install.ts";
import { describeError } from "../../src/messages.ts";
import type { OpenPort, Port } from "../../src/midi.ts";
import type { Deps } from "../../src/source.ts";
import * as device from "./device.ts";
import { GROUPS, Mismatch, installGroup, type GroupContext } from "./groups.ts";
import { groupLine, timeLines, type GroupResult, type Times } from "./report.ts";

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

const textOf = (err: unknown): string => {
  if (err instanceof FetchFailure) return describeError(err.error, "cli").message;
  return err instanceof Error ? err.message : String(err);
};

const TOO_OLD =
  "the script on the MPC is too old for the safety copy. Install the one of main first: npm run install-script in a checkout of main";

/** The settings of the user with `readOnly` set as the test needs it; the file of the user is only read. */
function envWith(env: Deps["env"], readOnly: boolean): { env: Deps["env"]; dir: string } {
  let user: Record<string, unknown> = {};
  try {
    user = JSON.parse(readFileSync(configFile(env), "utf8")) as Record<string, unknown>;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
  }
  const dir = mkdtempSync(join(tmpdir(), "mpc-mate-e2e-"));
  mkdirSync(join(dir, "mpc-mate"));
  writeFileSync(join(dir, "mpc-mate", "config.json"), JSON.stringify({ ...user, readOnly }));
  return { env: { ...env, XDG_CONFIG_HOME: dir }, dir };
}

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
    // read first: a broken settings file stops everything
    loadConfig(o.deps.env);
    const rw = envWith(o.deps.env, false);
    temporary.push(rw.dir);
    const ro = envWith(o.deps.env, true);
    temporary.push(ro.dir);
    const config = loadConfig(rw.env);
    const d: device.Device = { run: o.deps.run, config, roots };
    port = await o.deps.midi((config.saveSeconds + 10) * 1000);
    const held = hold(port);
    const deps = { ...o.deps, midi: held, env: rw.env };

    const start = await safetyCopy(d, port, deps, alive);
    return await tested({ o, d, config, port, deps, readOnly: { ...deps, env: ro.env }, start, wait, clock, alive });
  } catch (err) {
    o.out(`Not started: ${textOf(err)}`);
    return 2;
  } finally {
    port?.close();
    for (const dir of temporary) rmSync(dir, { recursive: true, force: true });
  }

  /** Looks, saves the open project aside and says where it is; nothing is installed before this has worked (D11). */
  async function safetyCopy(d: device.Device, port: Port, deps: Deps, alive: () => void): Promise<device.Seen> {
    const there = await ping(port, d.config);
    if (there.kind === "failed")
      throw new Stop(`${there.reason}. Check the USB cable and the script (mpc-mate script install).`);
    if (there.version !== PROTOCOL) throw new Stop(TOO_OLD);
    await quiet(port, d.config, deps);
    const seen = await device.look(d);
    alive();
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
  d: device.Device;
  config: Config;
  port: Port;
  deps: Deps & ChannelDeps;
  readOnly: Deps;
  start: device.Seen;
  wait: (ms: number) => Promise<void>;
  clock: () => number;
  alive: () => void;
}

/** From the install on: whatever happens, the script of the test is removed and the report is printed. */
async function tested(r: Run): Promise<0 | 1 | 2> {
  const { o, d, config, port, deps, wait, alive } = r;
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

  const call = async (cmd: string, seconds: number = LOAD_SECONDS): Promise<string | undefined> => {
    const id = crypto.randomUUID();
    const reply = await port.request(id, requestText(id, cmd), seconds * 1000, E2E_REQUEST);
    if (reply.kind !== "answer") return undefined;
    const prefix = `answer ${id} `;
    return reply.text
      .split("\n")
      .find((l) => l.startsWith(prefix))
      ?.slice(prefix.length);
  };

  /** Opens the test project, after a look that nothing stands against it (D11). */
  const load = async (first: boolean) => {
    alive();
    await quiet(port, config, deps);
    const seen = await device.look(d, { dropAutoSave: true });
    if (seen.app !== r.start.app) throw new Stop("the app was restarted");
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

  const context: GroupContext = {
    deps,
    readOnly: r.readOnly,
    times,
    wait,
    clock: r.clock,
    save: async () => {
      const words = await call("save");
      if (words !== "saved") throw new Mismatch(`the test project could not be saved (${words ?? "no answer"})`);
      saved = await transfer(d.run, config, device.savedProject(d.roots));
      return saved;
    },
    change: async () => {
      const words = await call("change", config.answerSeconds);
      if (words !== "changed") throw new Mismatch(`the change could not be made (${words ?? "no answer"})`);
    },
  };

  const group = async (result: GroupResult, run: () => Promise<void>) => {
    saved = undefined;
    try {
      await run();
      result.outcome = "ok";
    } catch (err) {
      if (err instanceof Stop) throw err;
      result.outcome = "failed";
      result.detail = textOf(err);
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
    }
  };

  const install = results[0]!;
  try {
    rmSync(o.outDir, { recursive: true, force: true });
    mkdirSync(o.outDir, { recursive: true });
    alive();
    try {
      await device.placeProject(d, o.project);
      placed = true;
      await device.placeScript(d, o.testScript);
      installed = "perhaps";
      const done = await installAndReload(deps, config, o.script);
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
    for (const [i, g] of GROUPS.entries()) {
      await load(false);
      await group(results[i + 1]!, () => g.run(context));
    }
    // no loading comes after the last group, so its failure is looked at here
    if (results.at(-1)!.outcome === "failed") await quiet(port, config, deps);
  } catch (err) {
    ended = textOf(err);
  } finally {
    if (placed) {
      const left = await cleanUp(r);
      for (const line of left) o.out(line);
      if (left.some((l) => l.startsWith("The app was restarted"))) ended ??= "the app was restarted";
    }
  }

  const failed = results.filter((g) => g.outcome === "failed").length;
  o.out(
    `${{ no: "Not installed", perhaps: "Perhaps installed", yes: "Tested" }[installed]}: script ${o.script.buildId}, ${o.source}`,
  );
  o.out("");
  for (const g of results) o.out(groupLine(g));
  o.out("");
  for (const line of timeLines(times)) o.out(line);
  if (ended !== undefined) o.out(`Ended early: ${ended}`);
  const closing = [];
  if (failed > 0) closing.push(`${failed} of ${results.length} groups failed.`);
  if (installed !== "no" && (failed > 0 || ended !== undefined))
    closing.push(
      `The tested script ${installed === "yes" ? "is still" : "may be"} on the MPC; back to the one of main: npm run install-script in a checkout of main`,
    );
  if (closing.length) o.out(closing.join(" "));
  if (loaded) o.out("The test project is open on the MPC.");
  return ended !== undefined ? 2 : failed > 0 ? 1 : 0;
}

/** Takes the script of the test off; returns what has to be said about that. */
async function cleanUp({ d, config, port, start }: Run): Promise<string[]> {
  const said: string[] = [];
  try {
    await device.removeTestScript(d);
    const reload = await sendReload(port, config);
    if (reload.kind !== "reloaded")
      said.push(
        `The script of the test stays loaded until the next reload or restart: ${reloadProblem(reload, config)}`,
      );
  } catch (err) {
    said.push(`The script of the test may still be on the MPC: ${textOf(err)}`);
  }
  try {
    if ((await device.look(d)).app !== start.app) said.push("The app was restarted during the run.");
  } catch (err) {
    said.push(`Whether the app was restarted is not known: ${textOf(err)}`);
  }
  return said;
}
