import { test } from "node:test";
import assert from "node:assert/strict";
import { readCurrentState, stateForOverview, stateText } from "../src/state.ts";
import { cacheDir, DEFAULT_CONFIG } from "../src/config.ts";
import { describeError } from "../src/messages.ts";
import { FetchFailure } from "../src/errors.ts";
import type { Deps } from "../src/source.ts";
import { toolHandlers } from "../src/mcp.ts";
import { takeBackClip, writeClip } from "../src/write.ts";
import { refuseWhileWriting } from "../src/writing.ts";
import { scriptCopyPath, writeScriptCopy } from "../src/copy.ts";
import { loadCurrentProject } from "../src/current.ts";
import {
  fakeMidi,
  fakeMpc,
  listingText,
  makeXpj,
  ok,
  songData,
  stateLine,
  tempEnv,
  type ScriptReply,
} from "./helpers.ts";

const WRITTEN = "written slot=0,3 notes=3000 events=3000 selection=restored name=none steps=1-9";
const clip = (count: number) => ({
  track: "Lead",
  scene: 3,
  beats: 64,
  notes: Array.from({ length: count }, (_, i) => ({ note: 60, start: i / 64, length: 0.01, velocity: 100 })),
});
const settle = async () => {
  for (let i = 0; i < 20; i++) await new Promise((resolve) => setImmediate(resolve));
};

/** A made-up MPC that holds the answer to the first write back until `answer` is called. */
function holding(takeTurns = false, config: object = {}) {
  let answer!: () => void;
  const held = new Promise<ScriptReply>((resolve) => (answer = () => resolve(WRITTEN)));
  let writes = 0;
  const midi = fakeMidi((r) => (r.cmd !== "write" ? "refused outdated" : writes++ === 0 ? held : WRITTEN), {
    ping: "pong 5",
    takeTurns,
  });
  const deps: Deps = {
    env: tempEnv({}, { maxNotes: 5000, ...config }),
    midi: midi.midi,
    now: () => new Date(2026, 11, 30, 14, 5),
    run: async () => {
      throw new Error("no SSH call");
    },
  };
  return { deps, midi, answer };
}

const REFUSED =
  "Not done: a write of 3000 notes is running since about 14:05. It has not failed, and this command did nothing. Wait for its answer; do not write again.";

const refusal = async (p: Promise<unknown>) => {
  const error = await p.then(
    () => assert.fail("expected a refusal"),
    (e: unknown) => e,
  );
  assert.ok(error instanceof FetchFailure, String(error));
  return describeError(error.error, "mcp").message;
};

for (const takeTurns of [false, true]) {
  const when = takeTurns ? "waits for the port" : "runs";
  test(`056/AK28: while a long write ${when}, write, take back and state are refused and nothing is sent`, async () => {
    const t = holding(takeTurns);
    const other = takeTurns ? await t.midi.midi(1000) : undefined;
    const first = writeClip(t.deps, clip(3000));
    await settle();
    const sent = t.midi.requests.length;
    assert.equal(sent, takeTurns ? 0 : 1);
    assert.equal(await refusal(writeClip(t.deps, clip(2))), REFUSED);
    assert.equal(await refusal(takeBackClip(t.deps)), REFUSED);
    assert.equal(await refusal(readCurrentState(t.deps)), REFUSED);
    const answer = await toolHandlers(() => Promise.reject(new Error("not used")), t.deps).get_current_state();
    assert.equal(answer.content[0]!.text, REFUSED);
    assert.equal(
      stateText(await stateForOverview(t.deps, { ...DEFAULT_CONFIG })),
      "Current state not available: a write of 3000 notes is running since about 14:05; it has not failed.",
    );
    assert.equal(t.midi.requests.length, sent, "nothing of them is sent");
    other?.close();
    t.answer();
    assert.match(await first, /^Written/);
    // afterwards all of them go to the MPC again
    assert.match(await writeClip(t.deps, clip(2)), /^Written/);
  });
}

test("056/AK28: during a short write take back is refused and a second write waits its turn", async () => {
  const t = holding(true);
  const first = writeClip(t.deps, clip(256));
  await settle();
  assert.match(await refusal(takeBackClip(t.deps)), /a write of 256 notes is running since about 14:05/);
  const second = writeClip(t.deps, clip(2));
  await settle();
  assert.equal(t.midi.requests.length, 1);
  t.answer();
  assert.match(await first, /^Written/);
  assert.match(await second, /^Written/);
});

test("056/AK28: a write that fails is no longer running", async () => {
  const midi = fakeMidi(() => ({ reply: "none" }), { ping: "pong 5" });
  const t = holding();
  const deps = { ...t.deps, midi: midi.midi };
  await assert.rejects(writeClip(deps, clip(3000)));
  await assert.rejects(writeClip(deps, clip(3000)));
  assert.equal(midi.requests.length, 2);
});

test("056/AK28: during a long write the reading tools are refused without a young copy, and answer with one", async () => {
  const now = 1_700_000_600;
  const path = "/media/disk-a/Projects/Song.xpj";
  const xpj = makeXpj(songData());
  const listing = listingText(path, [["/media/disk-a", ""]], [{ path, mtime: 100, size: xpj.length }]);
  for (const young of [false, true]) {
    const t = holding();
    const ssh = fakeMpc(ok(listing + stateLine(100, now)), { [path]: xpj });
    const deps = { ...t.deps, run: ssh.run, now: () => new Date(now * 1000) };
    if (young) {
      const meta = { takenAt: now - 5, currentMtime: 100, app: "start-1", samples: null, name: "Song" };
      writeScriptCopy(scriptCopyPath(cacheDir(deps.env), path), xpj, meta);
    }
    const first = writeClip(t.deps, clip(3000));
    await settle();
    const h = toolHandlers(() => loadCurrentProject(deps), deps);
    for (const call of [() => h.get_overview(), () => h.get_sequence({}), () => h.get_material({ scene: 1 })]) {
      const r = await call();
      if (young) {
        assert.equal(r.isError, undefined, r.content[0]!.text);
        assert.match(r.content[0]!.text, /Source: MPC · Song · copy of /);
      } else assert.equal(r.content[0]!.text, REFUSED);
    }
    assert.equal(t.midi.requests.length, 1, "only the write is sent");
    t.answer();
    await first;
  }
});

test("056/AK28: a write is long when it may take longer than another command waits for the port", async () => {
  for (const [config, notes, long] of [
    [{}, 2600, false],
    [{}, 2601, true],
    [{ saveSeconds: 20 }, 1000, false],
    [{ saveSeconds: 20 }, 1001, true],
  ] as const) {
    const t = holding(false, config);
    const first = writeClip(t.deps, clip(notes));
    await settle();
    const ask = () => refuseWhileWriting(t.deps.midi, "long");
    if (long) assert.throws(ask, FetchFailure, `${notes} notes`);
    else assert.doesNotThrow(ask, `${notes} notes`);
    t.answer();
    await first;
  }
});
