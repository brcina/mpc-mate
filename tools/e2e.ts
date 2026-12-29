/** `npm run e2e`: writing, refusing and taking back, tried on the real MPC (038). */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, relative } from "node:path";
import { readBuiltScript } from "../src/install.ts";
import { REAL_MIDI_ENV, openPort } from "../src/midi.ts";
import { ScriptError } from "../src/script.ts";
import { ownGroupSsh } from "./e2e/device.ts";
import { runE2e } from "./e2e/run.ts";
import { buildScript } from "./script/build.ts";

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

const build = (source: string) => {
  const r = buildScript({ source: at(source), outDir: at("build/e2e-script") });
  r.warnings.forEach((w) => console.error(w));
  return readBuiltScript(r.luaPath);
};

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
    script: build("src/mpc/mpcmate.lua"),
    testScript: build("tools/e2e/mpce2e.lua"),
    outDir: relative(process.cwd(), at("build/e2e")),
    source,
    out: (line) => console.log(line),
    signal: stop.signal,
  });
} catch (error) {
  if (!(error instanceof ScriptError)) throw error;
  console.error(error.message);
  process.exitCode = 2;
}
