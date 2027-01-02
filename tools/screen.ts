/**
 * `npm run screen`: a picture of the MPC and taps on its screen, by hand. `show` and `tap` go through the operating
 * part of the end-to-end test (065): they need its script on the MPC (`on`) and send only with the test project open.
 */
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { hostName, loadConfig } from "../src/config.ts";
import { openPort, REAL_MIDI_ENV } from "../src/midi.ts";
import { ping, sendReload } from "../src/channel.ts";
import { readBuiltScript, reloadProblem } from "../src/install.ts";
import * as device from "./e2e/device.ts";
import { operator } from "./e2e/operate.ts";
import { takePassword, NO_PASSWORD } from "./e2e/ready.ts";
import { e2eCall, valueOf } from "./e2e/run.ts";
import { connectScreen } from "./e2e/screen.ts";
import { buildTestScript } from "./e2e/script.ts";

const USAGE = `usage: npm run screen -- <command>
  shot [name]              picture of the whole screen (no script needed)
  on                       put the script of the end-to-end test on the MPC and reload
  show <screen>            open a screen, such as "Track Mixer"
  tap <screen> <where>     tap on that screen: a name of tools/e2e/views.ts, or x,y (1280 × 800)
  off                      remove the script of the test and reload`;

const root = fileURLToPath(new URL("..", import.meta.url));
const outDir = join(root, "build/screen");
const password = takePassword(process.env, root);
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const config = loadConfig(process.env);
const d: device.Device = { run: device.ownGroupSsh, config, roots: device.E2E_ROOTS };

const open = () => {
  if (!password) throw new Error(NO_PASSWORD);
  return connectScreen({ host: hostName(config.host), password });
};

const withPort = async <T>(run: (port: Awaited<ReturnType<typeof openPort>>) => Promise<T>) => {
  const port = await openPort(REAL_MIDI_ENV, (config.saveSeconds + 10) * 1000);
  try {
    return await run(port);
  } finally {
    port.close();
  }
};

/** The installed script of mpc-mate reloads; the script of the test comes or goes with it. It refuses if busy. */
const reload = () =>
  withPort(async (port) => {
    const got = await sendReload(port, config);
    if (got.kind !== "reloaded") throw new Error(reloadProblem(got, config));
  });

const screen = operator({
  open,
  command: (cmd) => withPort((port) => e2eCall(port, cmd, config.answerSeconds)),
  mpc: (path, ...args) =>
    withPort(async (port) => valueOf(path, await e2eCall(port, "call", config.answerSeconds, { path, args }))),
  outDir,
  wait,
});

const picture = async (name: string) => {
  const stamp = new Date().toISOString().slice(11, 19).replaceAll(":", "-");
  console.log(await screen.failure(`${name}-${stamp}`));
};

const [command, first, second] = process.argv.slice(2);
try {
  if (command === "shot") await picture(first ?? "shot");
  else if (command === "on") {
    const got = await withPort((port) => ping(port, config));
    if (got.kind !== "pong") throw new Error(`the MPC does not answer (${got.reason})`);
    const dir = join(root, "build/e2e-script");
    const script = readBuiltScript(
      buildTestScript({ source: join(root, "tools/e2e/mpce2e.lua"), outDir: dir }).luaPath,
    );
    await device.placeScript(d, script);
    try {
      await reload();
      const until = Date.now() + config.reloadSeconds * 1000;
      while ((await withPort((port) => e2eCall(port, "ping", config.answerSeconds))) !== "pong") {
        if (Date.now() >= until) throw new Error("the script of the test does not answer");
        await wait(500);
      }
    } catch (err) {
      await device.removeTestScript(d);
      throw err;
    }
    console.log("The script of the test is on the MPC. Remove it with: npm run screen -- off");
  } else if (command === "off") {
    await device.removeTestScript(d);
    await reload();
    console.log("The script of the test is removed.");
  } else if (command === "show" && first) {
    // `show` of the operator does not look at the project itself
    if (!(await screen.operate.state()).project) throw new Error("another project is open; nothing was sent");
    await screen.operate.show(first);
    await picture("show");
  } else if (command === "tap" && first && second) {
    await screen.operate.tap(first, second);
    await picture("tap");
  } else {
    console.error(USAGE);
    process.exitCode = 2;
  }
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
} finally {
  await screen.release();
}
