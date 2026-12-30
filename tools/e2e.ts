/** `npm run e2e`: writing, refusing and taking back, tried on the real MPC (038). */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, relative } from "node:path";
import { hostName, loadConfig } from "../src/config.ts";
import { readBuiltScript } from "../src/install.ts";
import { REAL_MIDI_ENV, openPort } from "../src/midi.ts";
import { ScriptError } from "../src/script.ts";
import { ownGroupSsh } from "./e2e/device.ts";
import { takePassword } from "./e2e/ready.ts";
import { runE2e } from "./e2e/run.ts";
import { connectScreen } from "./e2e/screen.ts";
import { buildTestScript } from "./e2e/script.ts";
import { buildScript, type BuildResult } from "./script/build.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const at = (path: string) => join(root, path);
const git = (...args: string[]) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();

const stop = new AbortController();
// a closed terminal takes no more lines; cleaning up goes on
process.stdout.on("error", () => {});
process.stderr.on("error", () => {});
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"] as const)
  process.on(signal, () => {
    console.log("Stopping after the current step and cleaning up.");
    stop.abort();
  });

const built = (r: BuildResult) => {
  r.warnings.forEach((w) => console.error(w));
  return readBuiltScript(r.luaPath);
};

// the password stays in the function below: the run, the report and the errors never get it
const password = takePassword(process.env, root);
const openScreen = password
  ? () => connectScreen({ host: hostName(loadConfig(process.env).host), password })
  : undefined;

const flag = process.argv.indexOf("--only");
const only = flag < 0 ? undefined : (process.argv[flag + 1]?.split(",").map((name) => name.trim()) ?? []);

try {
  const source = `branch ${git("rev-parse", "--abbrev-ref", "HEAD")}${git("status", "--porcelain") ? ", with uncommitted changes" : ""}`;
  process.exitCode = await runE2e({
    deps: {
      run: ownGroupSsh,
      midi: (waitMs) => openPort(REAL_MIDI_ENV, waitMs),
      now: () => new Date(),
      env: process.env,
    },
    project: readFileSync(at("test/fixtures/mpc-mate-test.xpj")),
    script: built(buildScript({ source: at("src/mpc/mpcmate.lua"), outDir: at("build/e2e-script") })),
    testScript: built(buildTestScript({ source: at("tools/e2e/mpce2e.lua"), outDir: at("build/e2e-script") })),
    outDir: relative(process.cwd(), at("build/e2e")),
    source,
    openScreen,
    only,
    renewInterface: process.argv.includes("--renew-interface"),
    out: (line) => console.log(line),
    signal: stop.signal,
  });
} catch (error) {
  if (!(error instanceof ScriptError)) throw error;
  console.error(error.message);
  process.exitCode = 2;
}
