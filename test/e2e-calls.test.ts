import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildTestScript, luaCalls, readCalls, readSdk, type Call } from "../tools/e2e/script.ts";

const lua = spawnSync("lua5.4", ["-v"]).status === 0;
const root = fileURLToPath(new URL("..", import.meta.url));
const source = join(root, "tools/e2e/mpce2e.lua");
const built = () => buildTestScript({ source, outDir: mkdtempSync(join(tmpdir(), "e2e-calls-")) });

test("065: the changing entries of the list are exactly these, and every entry says where it was proven", () => {
  const calls = readCalls();
  assert.deepEqual(
    calls
      .filter((c) => c.changes)
      .map((c) => c.path)
      .sort(),
    [
      "mpc.clipMatrix.StopAllClips",
      "mpc.clipMatrix.TriggerClip",
      "mpc.engineMode.RequestModeChange",
      "mpc.sequencer.Stop",
    ],
  );
  assert.deepEqual(
    calls.filter((c) => !c.proven).map((c) => c.path),
    [],
  );
  assert.deepEqual(
    calls.filter((c) => /^mpc\.(force|exporter|filesystem)\b/.test(c.path)).map((c) => c.path),
    [],
  );
});

/** Functions that only read, although their name does not say so. */
const READING = [
  "dev.timer.Now",
  "mpc.clipMatrix.AllClipsStopped",
  "mpc.commandManager.NumCommands",
  "mpc.controlSurface.pads.LastHitPad",
  "mpc.controlSurface.pads.Velocity",
  "mpc.engine.Version",
  "mpc.masterClipMatrix.AllClipsStopped",
  "mpc.tracks.Size",
  "mpc.tracks.SizeMasterTracks",
  "mpc.tracks.SizeMidiTracks",
  "mpc.tracks.SizeNonMidiTracks",
  "mpc.tracks.SizeNormalTracks",
];

// an entry without `changes` runs in any project, and the pass calls it by itself
test("065: an entry that is not marked as changing is a property or a function that only reads", () => {
  const sdk = readSdk();
  const unmarked = readCalls()
    .filter((c) => !c.changes)
    .filter((c) => luaCalls([c], sdk).includes("call = true"))
    .filter((c) => !/^(Get|Is|Has|Can)/.test(c.path.split(".").at(-1)!) && !READING.includes(c.path))
    .map((c) => c.path);
  assert.deepEqual(unmarked, []);
});

test("065: the build puts the list into the script, and the identifier covers it", () => {
  const whole = built();
  assert.match(readFileSync(whole.luaPath, "utf8"), /\["mpc\.sequencer\.Stop"\] = \{ call = true, changes = true/);
  const fewer = buildTestScript({
    source,
    outDir: mkdtempSync(join(tmpdir(), "e2e-calls-")),
    calls: readCalls().slice(1),
  });
  assert.notEqual(fewer.buildId, whole.buildId);
});

test("065: a wrong entry of the list is refused by the build", () => {
  const sdk = readSdk();
  const wrong = (c: Partial<Call>, why: RegExp) =>
    assert.throws(() => luaCalls([{ path: "mpc.sequencer.Stop", proven: "x", ...c }], sdk), why);
  wrong({ path: "mpc.example.GetThing" }, /not in sdk\.json/);
  wrong({ path: 'mpc.sequencer["Stop"]' }, /only letters/);
  wrong({ args: [[1.5]] }, /whole numbers/);
  wrong({ args: [{ from: 2, to: 1 }] }, /range/);
  wrong({ path: "mpc.tracks.normalTracks[#].Name" }, /fewer arguments/);
  wrong({ needs: "clip" }, /two arguments/);
});

test(
  "065: the calls of the script of the test, against a made-up MPC",
  { skip: !lua && "lua5.4 is not installed" },
  () => {
    execFileSync("lua5.4", ["test/lua/mpce2e_test.lua", built().luaPath], { cwd: root, stdio: "pipe" });
  },
);
