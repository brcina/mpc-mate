import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { MAX_NOTES, cacheDir, configFile } from "../src/config.ts";
import { scriptCopyPath, writeScriptCopy } from "../src/copy.ts";
import { runCli } from "../src/cli.ts";
import { INSTRUCTIONS, TOOL_TEXTS, toolHandlers } from "../src/mcp.ts";
import { overviewText } from "../src/views.ts";
import { luaValue, parseCommandAnswer } from "../src/channel.ts";
import type { Deps } from "../src/source.ts";
import { FetchFailure, type WriteRefusal } from "../src/errors.ts";
import { describeRefusal } from "../src/messages.ts";
import { parseProject } from "../src/parse.ts";
import type { RawProject } from "../src/raw.ts";
import { checkShape, notesFor, planWrite, takeBackClip, writeClip, type WriteInput } from "../src/write.ts";
import { decodeXpj } from "../src/xpj.ts";
import { fakeMidi, local, makeXpj, noMidi, tempEnv, type ScriptReply } from "./helpers.ts";

const plugin = (name: string, program: string) => ({
  name,
  program: { type: 3, name: "p", plugin: { plugin: { description: { name: program } } } },
});
const clip = (name: string, endPulses = 7680) => ({ name, endPulses, eventList: { events: [] } });

/** The project of the tests: plugin tracks Lead and Lead 2, a drum kit, a drum machine plugin, a bus; Lead has scene 1. */
function projectData(over: Partial<RawProject> & Record<string, unknown> = {}) {
  return {
    masterTempo: 120,
    tracks: [
      plugin("Lead", "Fabric"),
      plugin("Lead 2", "Fabric"),
      { name: "Drums", program: { type: 0 } },
      plugin("Synth", "DrumSynth:Multi"),
      { name: "Return 1", program: { type: 7 } },
    ],
    sequences: [
      {
        key: 0,
        value: {
          name: "Sequence 01",
          timeSignatureTrack: { timeSignatures: [{ beatsPerBar: 4, beatLength: 960, barStart: 0 }] },
          trackClipMaps: [[]],
        },
      },
    ],
    sharedClipMatrixData: [
      { clips: [{ key: "Lead", value: clip("Lead 1") }] },
      { clips: [{ key: "Lead 2", value: clip("Idea", 3840) }] },
      {},
      {},
    ],
    ...over,
  };
}

const planOf = (data: unknown) => {
  const file = decodeXpj(makeXpj(data));
  return { project: parseProject(file), raw: file.data as RawProject };
};
const notes = [
  { note: 60, start: 0, length: 1, velocity: 100 },
  { note: 64, start: 1.5, length: 0.5, velocity: 64 },
];
const input = (over: Partial<WriteInput> = {}): WriteInput => ({ track: "Lead", scene: 3, beats: 8, notes, ...over });

/** What a call throws as a refusal, or undefined when it does not throw. */
function refusal(fn: () => unknown): WriteRefusal | undefined {
  try {
    fn();
  } catch (err) {
    assert.ok(err instanceof FetchFailure, String(err));
    assert.equal(err.error.kind, "refused");
    return err.error.kind === "refused" ? err.error.refusal : undefined;
  }
  return undefined;
}

test("008/D10, 035/D4: a plan turns beats into pulses and velocity into 0 to 1", () => {
  const plan = planWrite(input({ name: "Idea" }));
  assert.deepEqual(plan.fields, {
    track: "Lead",
    row: 3,
    pulses: 7680,
    name: "Idea",
    notes: [
      [60, 0, 100 / 127, 960],
      [64, 1440, 64 / 127, 480],
    ],
  });
  const one = planWrite(input({ beats: 4, notes: [{ note: 1, start: 0, length: 1 / 3, velocity: 1 }] }));
  assert.equal((one.fields.notes as number[][])[0]![3], 320); // a triplet eighth is 320 pulses
  assert.equal(one.fields.pulses, 3840);
  assert.equal(planWrite(input({ beats: 1, notes: [notes[0]!] })).fields.pulses, 960);
  assert.equal(planWrite(input({ beats: 64, notes: [notes[0]!] })).fields.pulses, 61440);
});

test("035/D4: the script knows tracks, scenes and slots: the plan names them as given", () => {
  // nothing of the matrix is checked here: an unknown track or scene is the script's refusal
  const plan = planWrite(input({ track: "Nope", scene: 99 }));
  assert.equal(plan.fields.track, "Nope");
  assert.equal(plan.fields.row, 99);
});

test("008/D19, 035/D4: a copy names its source, gets its own name, and its end is not checked", () => {
  const plan = planWrite(input({ track: "Lead 2", scene: 3, beats: undefined, copyOf: { track: "Lead", scene: 1 } }));
  assert.equal(plan.fields.pulses, undefined);
  assert.deepEqual(plan.fields.from, { track: "Lead", row: 1 });
  assert.equal(plan.fields.name, "Lead copy");
  assert.equal(
    planWrite(input({ beats: undefined, copyOf: { track: "Lead", scene: 1 }, name: "Mine" })).fields.name,
    "Mine",
  );
  // the length of the source is not known: a note far out is the script's business, the start must not be below 0
  const far = planWrite({
    ...input({ beats: undefined, copyOf: { track: "Lead", scene: 1 } }),
    notes: [{ note: 60, start: 400, length: 100, velocity: 100 }],
  });
  assert.equal((far.fields.notes as number[][])[0]![1], 384000);
  assert.equal(
    refusal(() =>
      planWrite({
        ...input({ beats: undefined, copyOf: { track: "Lead", scene: 1 } }),
        notes: [{ note: 60, start: -1, length: 1, velocity: 100 }],
      }),
    )?.code,
    "invalid",
  );
});

test("008/D20: what a note may be", () => {
  const bad = (n: Partial<(typeof notes)[0]>, clipPulses = 7680) =>
    refusal(() => notesFor([{ ...notes[0]!, ...n }], clipPulses))?.code;
  assert.equal(bad({}), undefined);
  assert.equal(bad({ note: 128 }), "invalid");
  assert.equal(bad({ note: -1 }), "invalid");
  assert.equal(bad({ note: 60.5 }), "invalid");
  assert.equal(bad({ velocity: 0 }), "invalid");
  assert.equal(bad({ velocity: 128 }), "invalid");
  assert.equal(bad({ start: -0.25 }), "invalid");
  assert.equal(bad({ start: 8 }), "invalid"); // the clip is 8 quarters long: it starts after the end
  assert.equal(bad({ length: 0 }), "invalid");
  assert.equal(bad({ length: 0.0001 }), "invalid"); // rounds to no pulse
  assert.equal(bad({ start: 7, length: 1.5 }), "invalid"); // ends after the clip
  assert.equal(bad({ start: 7, length: 1 }), undefined); // ends exactly at the end
  assert.equal(refusal(() => notesFor([{ ...notes[0]!, start: 99, length: 99 }], undefined))?.code, undefined);
  assert.equal(bad({ note: Number.NaN }), "invalid");
  assert.equal(bad({ note: "60" as unknown as number }), "invalid");
});

test("008/D9, 035/D4, D14: the shape of the request", () => {
  const code = (i: WriteInput) => refusal(() => checkShape(i))?.code;
  assert.equal(code(input()), undefined);
  assert.equal(code(input({ beats: 1 })), undefined);
  assert.equal(code(input({ beats: 40000 })), undefined);
  assert.equal(code(input({ beats: 0 })), "invalid");
  assert.equal(code(input({ beats: 40001 })), "invalid");
  assert.equal(code(input({ beats: 1.5 })), "invalid");
  assert.equal(code(input({ beats: undefined })), "invalid");
  assert.equal(code(input({ copyOf: { track: "Lead", scene: 1 } })), "invalid");
  assert.equal(code(input({ notes: [] })), "invalid");
  assert.equal(code(input({ name: "" })), "invalid");
  assert.equal(code(input({ name: "x".repeat(65) })), "invalid");
  assert.equal(code(input({ name: "two\nlines" })), "invalid");
  assert.equal(code(input({ name: 'Lead\'s "Idea" für Ä' })), undefined);
  assert.equal(code(input({ scene: 1.5 })), "invalid");
});

test(
  "008: data as Lua text; the script's own loader reads it back with nothing to call",
  { skip: spawnSync("lua5.4", ["-v"]).status !== 0 && "lua5.4 is not installed" },
  () => {
    const data = {
      a: 'Lead\'s "q" \\ x\n\u00e4\u0000',
      n: [[60, 0, 0.25, 240]],
      b: true,
      from: { track: "x", row: 2 },
      skip: undefined,
    };
    const lua = `local env = {}; local chunk = load("return " .. ${JSON.stringify(luaValue(data))}, "c", "t", env)
local v = chunk(); assert(v.a == "Lead's \\"q\\" \\\\ x\\n\\195\\164\\0", v.a); assert(v.n[1][3] == 0.25 and v.n[1][4] == 240)
assert(v.b == true and v.from.track == "x" and v.skip == nil); assert(math.type(v.from.row) == "integer"); print("ok")`;
    const r = spawnSync("lua5.4", ["-e", lua], { encoding: "utf8" });
    assert.equal(r.stdout.trim(), "ok", r.stderr);
    assert.throws(() => luaValue({ "a b": 1 }));
    assert.throws(() => luaValue(Number.NaN));
  },
);

test("008: the answers of the script", () => {
  assert.deepEqual(parseCommandAnswer("written slot=3,2 notes=12 events=12 selection=restored name=set steps=16-30"), {
    kind: "written",
    column: 3,
    row: 2,
    notes: 12,
    events: 12,
    selection: "restored",
    name: "set",
    stepsBefore: 16,
    stepsAfter: 30,
    lengthUnknown: false,
  });
  assert.deepEqual(parseCommandAnswer("taken-back slot=3,2"), { kind: "takenBack", column: 3, row: 2 });
  assert.deepEqual(parseCommandAnswer("refused occupied free=2,3 ours=yes"), {
    kind: "refused",
    reason: "occupied",
    ours: true,
    free: [2, 3],
  });
  assert.deepEqual(parseCommandAnswer("refused occupied"), { kind: "refused", reason: "occupied", ours: false });
  assert.deepEqual(parseCommandAnswer("refused failed rolled-back"), {
    kind: "refused",
    reason: "failed",
    ours: false,
    rolledBack: true,
  });
  assert.deepEqual(parseCommandAnswer("refused failed not-rolled-back"), {
    kind: "refused",
    reason: "failed",
    ours: false,
    rolledBack: false,
  });
  for (const odd of [
    "",
    "pong 3",
    "written",
    "written slot=3,2 notes=1 events=1 selection=sideways name=set steps=1-2",
  ])
    assert.deepEqual(parseCommandAnswer(odd), { kind: "failed", reason: "script is outdated" });
});

// the whole flow, with a made-up MPC -------------------------------------------------------------------------------

interface World {
  /** What the script answers to `write` or `takeback`, one per call; the last one repeats. */
  answers: ScriptReply[];
}

function mpc(world: World, config: object | null = null) {
  let answered = 0;
  const midi = fakeMidi(() => world.answers[Math.min(answered++, world.answers.length - 1)]!, { ping: "pong 5" });
  const run: Deps["run"] = async () => {
    throw new Error("a write needs no SSH call");
  };
  const deps: Deps = { env: tempEnv({}, config), midi: midi.midi, now: () => new Date(START * 1000), run };
  return { deps, midi, commands: () => midi.requests };
}

const START = local(2026, 12, 20, 14, 2);
const WRITTEN = "written slot=3,3 notes=2 events=2 selection=restored name=set steps=16-21";

test("035/D4: a write is one request with the notes: no copy, no SSH call", async () => {
  const t = mpc({ answers: [WRITTEN] });
  const text = await writeClip(t.deps, input({ name: "Lead idea" }));
  assert.equal(text, 'Written: 2 notes into Lead, scene 3 (8 beats), clip "Lead idea". Selection put back.');
  await writeClip(t.deps, input());
  assert.equal(t.commands().length, 2);
  assert.ok(t.commands().every((r) => r.cmd === "write"));
  assert.match(
    t.commands()[0]!.text,
    /cmd = "write", protocol = 5, track = "Lead", row = 3, pulses = 7680, name = "Lead idea", notes = \{ \{ 60, 0, 0\.78/,
  );
  assert.equal(t.commands()[0]!.timeoutMs, 5050);
});

test("035: the name that the MPC refuses is said with the reason of the MPC", async () => {
  const t = mpc({
    answers: ["written slot=3,3 notes=2 events=2 selection=restored name=failed steps=1-4 reason=bad%20name"],
  });
  const text = await writeClip(t.deps, input({ name: "X" }));
  assert.match(text, /the MPC says: bad name/);
});

test("008/D14: the script's remarks are said: moved selection, a name that failed", async () => {
  const t = mpc({ answers: ["written slot=3,3 notes=2 events=2 selection=moved name=failed steps=1-4"] });
  const text = await writeClip(t.deps, input({ name: "X" }));
  assert.match(text, /could not be put back/);
  assert.match(text, /name could not be set/);
  assert.doesNotMatch(text, /clip "X"/);
});

test("008/D3, D19, 035/D4: a copy is told as a copy, with its length unknown", async () => {
  const t = mpc({ answers: [WRITTEN + " length=unknown"] });
  const text = await writeClip(
    t.deps,
    input({ track: "Lead 2", scene: 3, beats: undefined, copyOf: { track: "Lead", scene: 1 } }),
  );
  assert.equal(
    text,
    'Written: copy of Lead, scene 1 with 2 notes added into Lead 2, scene 3, clip "Lead copy". Selection put back. Its length is unknown to the tool: notes after the end of the copied clip are not heard.',
  );
  const request = t.commands()[0]!;
  assert.deepEqual(request.fields.from, { track: "Lead", row: 1 });
  assert.doesNotMatch(request.text, /pulses/);
});

test("008/D1, D16: in the read-only mode both commands refuse before anything is sent", async () => {
  const t = mpc({ answers: [WRITTEN] }, { readOnly: true });
  assert.deepEqual(await writeClip(t.deps, input()).catch((e) => e.error.refusal), { code: "readOnly" });
  assert.deepEqual(await takeBackClip(t.deps).catch((e) => e.error.refusal), { code: "readOnly" });
  assert.equal(t.commands().length, 0);
  assert.equal(t.midi.state.opened.length, 0);
});

test("008/D8: the states of the MPC come back as reasons; nothing is retried", async () => {
  for (const [word, reason] of [
    ["playing", "MPC is playing"],
    ["recording", "MPC is recording"],
    ["dialog", "a dialog or menu is open on the MPC"],
    ["outdated", "script is outdated"],
  ] as const) {
    const t = mpc({ answers: [`refused ${word}`] });
    assert.deepEqual(await writeClip(t.deps, input()).catch((e) => e.error.refusal), { code: "state", reason });
    assert.equal(t.commands().length, 1, word);
  }
});

test("035/D4: every refusal of the script comes back with its reason", async () => {
  const refused = async (words: string, over: Partial<WriteInput> = {}) =>
    (await writeClip(mpc({ answers: [words] }).deps, input(over)).catch((e) => e.error.refusal)) as WriteRefusal;
  assert.deepEqual(await refused("refused track-unknown track=Bass known=Lead,Lead%202,Dr%27s", { track: "Bass" }), {
    code: "trackUnknown",
    track: "Bass",
    known: ["Lead", "Lead 2", "Dr's"],
  });
  assert.deepEqual(await refused("refused row-unknown rows=8 scene=9", { scene: 9 }), {
    code: "sceneUnknown",
    scene: 9,
    scenes: 8,
  });
  assert.deepEqual(await refused("refused track-type track=Vocals type=Audio", { track: "Vocals" }), {
    code: "trackType",
    track: "Vocals",
    type: "Audio",
  });
  assert.deepEqual(await refused("refused occupied free=1,3,4", { scene: 3 }), {
    code: "occupied",
    track: "Lead",
    scene: 3,
    free: [1, 4],
    ours: false,
  });
  assert.deepEqual(await refused("refused occupied free=2,4 ours=yes", { scene: 1 }), {
    code: "occupied",
    track: "Lead",
    scene: 1,
    free: [2, 4],
    ours: true,
  });
  assert.deepEqual(await refused("refused source-missing", { beats: undefined, copyOf: { track: "Lead", scene: 3 } }), {
    code: "sourceMissing",
    track: "Lead",
    scene: 3,
  });
  assert.equal((await refused("refused invalid")).code, "invalid");
  assert.equal((await refused("refused too-large")).code, "invalid");
  assert.equal((await refused("something nobody knows")).code, "state");
});

test("008/D17: a failure after the clip was made is said, and never repeated", async () => {
  const t = mpc({ answers: ["refused failed rolled-back"] });
  assert.deepEqual(await writeClip(t.deps, input()).catch((e) => e.error.refusal), {
    code: "failed",
    rolledBack: true,
  });
  const u = mpc({ answers: ["refused failed not-rolled-back"] });
  assert.deepEqual(await writeClip(u.deps, input()).catch((e) => e.error.refusal), {
    code: "failed",
    rolledBack: false,
  });
  assert.equal(t.commands().length + u.commands().length, 2);
});

test("008/D17: no answer in time, an answer that arrives cut, or a cable that goes: the clip may have been written", async () => {
  for (const reply of [{ reply: "none" }, { reply: "cut" }, { throws: { kind: "noCable" } }] as const) {
    const t = mpc({ answers: [reply] });
    assert.deepEqual(await writeClip(t.deps, input()).catch((e) => e.error.refusal), { code: "late" });
    assert.equal(t.commands().length, 1, "nothing is sent again");
    const b = mpc({ answers: [reply] });
    assert.deepEqual(await takeBackClip(b.deps).catch((e) => e.error.refusal), { code: "late", takeBack: true });
  }
  assert.match(describeRefusal({ code: "late" }, "cli"), /may have been written after all/);
  assert.match(describeRefusal({ code: "late", takeBack: true }, "cli"), /taken back after all/);
  assert.match(
    describeRefusal({ code: "late" }, "cli"),
    /older than version 4.*mpc-mate script install <file> --restart/,
  );
});

test("035: a message that is too long is not sent, and its size is told", async () => {
  const t = mpc({ answers: [{ throws: { kind: "requestTooLarge", bytes: 18 * 1024, limit: 3900 } }] });
  const error = await writeClip(t.deps, input()).catch((e) => e.error);
  assert.equal(error.kind, "requestTooLarge");
  let err = "";
  const code = await runCli(["write", notesFile(notes), "--track", "Lead", "--scene", "3", "--beats", "8"], t.deps, {
    stdout: () => {},
    stderr: (s) => (err += s),
  });
  assert.equal(code, 1);
  assert.equal(
    err,
    "Not sent: the request has 18432 bytes, at most 3900 fit into one message.\n",
  );
});

/** So many notes, all inside a clip of 8 beats. */
const many = (n: number) =>
  input({ notes: Array.from({ length: n }, (_, i) => ({ note: 60, start: (i % 500) / 64, length: 0.01, velocity: 90 })) });

test("056/AK25: as many notes as maxNotes are sent, one more is refused with nothing sent", async () => {
  for (const [config, max] of [
    [null, 256],
    [{ maxNotes: 600 }, 600],
  ] as const) {
    const t = mpc({ answers: [WRITTEN] }, config);
    await writeClip(t.deps, many(max));
    assert.equal(t.commands().length, 1);
    const u = mpc({ answers: [WRITTEN] }, config);
    const error = await writeClip(u.deps, many(max + 1)).catch((e) => e.error.refusal);
    const file = configFile(u.deps.env);
    assert.deepEqual(error, { code: "tooMany", notes: max + 1, max, file });
    assert.equal(u.midi.state.opened.length, 0);
    assert.equal(
      describeRefusal(error as WriteRefusal, "mcp"),
      `Not written: ${max + 1} notes, at most ${max} in one write. The limit is "maxNotes" (${max}) in ${file}; it can be raised up to 65536. Nothing on the MPC was changed.`,
    );
  }
});

test("056/AK25: with copyOf only the added notes count", async () => {
  const t = mpc({ answers: [WRITTEN] }, { maxNotes: 2 });
  const copy = { beats: undefined, copyOf: { track: "Lead", scene: 1 } };
  await writeClip(t.deps, input(copy));
  assert.equal(t.commands().length, 1);
  const error = await writeClip(t.deps, input({ ...copy, notes: [...notes, notes[0]!] })).catch((e) => e.error.refusal);
  assert.equal(error.code, "tooMany");
  assert.equal(t.commands().length, 1);
});

test("008/D17: a request that is not well formed is refused by the script; that is not a failed write", async () => {
  const t = mpc({ answers: ["refused invalid"] });
  assert.equal((await writeClip(t.deps, input()).catch((e) => e.error.refusal)).code, "invalid");
});

test("035/D1: without the cable nothing is asked, and the message names it", async () => {
  const deps: Deps = {
    ...mpc({ answers: [WRITTEN] }).deps,
    midi: fakeMidi(() => "x", { openError: { kind: "noCable" } }).midi,
  };
  const error = await writeClip(deps, input()).catch((e) => e.error);
  assert.deepEqual(error, { kind: "noCable" });
  assert.deepEqual(await takeBackClip(deps).catch((e) => e.error), { kind: "noCable" });
});

test("008/D14: a quote, a backslash and a line break in a name reach the script as they are", async () => {
  const t = mpc({ answers: [WRITTEN] });
  const name = 'Lead\'s "idea" \\ two\nlines';
  await writeClip(t.deps, input({ track: "Dr'um\\", name: name.replace("\n", " ") }));
  assert.equal(t.commands()[0]!.fields.track, "Dr'um\\");
  assert.equal(t.commands()[0]!.fields.name, name.replace("\n", " "));
});

test("008/D15: taking back says what the script says", async () => {
  const t = mpc({ answers: ["taken-back slot=0,3"] });
  assert.match(await takeBackClip(t.deps), /^Taken back:/);
  for (const [word, why] of [
    ["nothing-to-take-back", "nothing"],
    ["history-changed", "history"],
    ["failed", "failed"],
  ] as const) {
    const u = mpc({ answers: [`refused ${word}`] });
    assert.deepEqual(await takeBackClip(u.deps).catch((e) => e.error.refusal), { code: "takeBack", why });
  }
  const p = mpc({ answers: ["refused playing"] });
  assert.deepEqual(await takeBackClip(p.deps).catch((e) => e.error.refusal), {
    code: "state",
    reason: "MPC is playing",
  });
});

// the command line and the MCP tools ---------------------------------------------------------------------------------

async function cli(args: string[], deps: Deps) {
  let stdout = "";
  let stderr = "";
  const code = await runCli(args, deps, { stdout: (s) => (stdout += s), stderr: (s) => (stderr += s) });
  return { code, stdout, stderr };
}

function notesFile(content: unknown) {
  const file = join(mkdtempSync(join(tmpdir(), "mpc-notes-")), "notes.json");
  writeFileSync(file, typeof content === "string" ? content : JSON.stringify(content));
  return file;
}

test("008: `write` and `take-back` on the command line", async () => {
  const t = mpc({ answers: [WRITTEN] });
  const r = await cli(
    ["write", notesFile(notes), "--track", "Lead", "--scene", "3", "--beats", "8", "--name", "Idea"],
    t.deps,
  );
  assert.equal(r.code, 0, r.stderr);
  assert.match(r.stdout, /^Written: 2 notes into Lead, scene 3 \(8 beats\), clip "Idea"/);
  // an object with a list `notes` is fine too
  const o = await cli(["write", notesFile({ notes }), "--track", "Lead", "--scene", "3", "--beats", "4"], t.deps);
  assert.equal(o.code, 0, o.stderr);
  const copy = await cli(
    ["write", notesFile(notes), "--track", "Lead 2", "--scene", "3", "--copy-of", "Lead:1"],
    t.deps,
  );
  assert.equal(copy.code, 0, copy.stderr);
  assert.match(copy.stdout, /copy of Lead, scene 1/);

  const back = mpc({ answers: ["taken-back slot=0,3"] });
  assert.match((await cli(["take-back"], back.deps)).stdout, /^Taken back/);
});

test("008: a refusal is one message on stderr with exit code 1; bad input is exit code 2", async () => {
  const t = mpc({ answers: [WRITTEN] });
  const occupied = await cli(
    ["write", notesFile(notes), "--track", "Lead", "--scene", "1", "--beats", "8"],
    mpc({ answers: ["refused occupied free=2,3,4"] }).deps,
  );
  assert.equal(occupied.code, 1);
  assert.match(occupied.stderr, /^Not written: Lead, scene 1 holds a clip\. Free in Lead: scenes 2, 3, 4\.\n$/);
  const unknown = await cli(
    ["write", notesFile(notes), "--track", "Bass", "--scene", "1", "--beats", "8"],
    mpc({ answers: ["refused track-unknown track=Bass known=Lead,Lead%202,Drums,Synth"] }).deps,
  );
  assert.equal(unknown.code, 1);
  assert.match(unknown.stderr, /no track "Bass"\. Tracks: Lead, Lead 2, Drums, Synth/);
  // the old option is gone
  assert.equal(
    (await cli(["write", notesFile(notes), "--track", "Lead", "--scene", "3", "--bars", "2"], t.deps)).code,
    2,
  );
  for (const args of [
    ["write", notesFile("not json"), "--track", "Lead", "--scene", "3", "--beats", "8"],
    ["write", notesFile({ nope: 1 }), "--track", "Lead", "--scene", "3", "--beats", "8"],
    ["write", notesFile(notes), "--track", "Lead", "--scene", "x", "--bars", "2"],
    ["write", notesFile(notes), "--track", "Lead", "--scene", "3", "--copy-of", "Lead"],
    ["write", notesFile(notes), "--scene", "3", "--beats", "8"],
  ])
    assert.equal((await cli(args, t.deps)).code, 2, args.join(" "));
  const both = await cli(
    ["write", notesFile(notes), "--track", "Lead", "--scene", "3", "--beats", "8", "--copy-of", "Lead:1"],
    t.deps,
  );
  assert.equal(both.code, 1);
  assert.match(both.stderr, /exclude each other/);
  assert.equal(t.commands().length, 0);
});

test("008/D16: the MCP tools say what they change and no longer that the user enters ideas by hand", async () => {
  assert.doesNotMatch(INSTRUCTIONS, /enters them by hand/);
  assert.match(INSTRUCTIONS, /write it only after the user agrees/);
  for (const name of ["write_clip", "take_back_clip"] as const) {
    assert.match(TOOL_TEXTS[name].description, /^Changes the MPC:/);
    assert.match(TOOL_TEXTS[name].description, /Ask the user first/);
  }
  // the handlers turn refusals into error results, a success into a plain one
  const t = mpc({ answers: [WRITTEN] });
  const h = toolHandlers(() => Promise.reject(new Error("not used")), t.deps);
  const done = await h.write_clip({ track: "Lead", scene: 3, beats: 8, notes });
  assert.equal(done.isError, undefined);
  assert.match(done.content[0]!.text, /^Written: 2 notes into Lead, scene 3/);
  const bad = await h.write_clip({ track: "Lead", scene: 3, beats: 40001, notes });
  assert.equal(bad.isError, true);
  assert.match(bad.content[0]!.text, /the longest clip is 40000 beats, the longest length tried on the MPC/);
  const ro = toolHandlers(() => Promise.reject(new Error("x")), mpc({ answers: [WRITTEN] }, { readOnly: true }).deps);
  assert.match((await ro.take_back_clip()).content[0]!.text, /read-only mode is on/);
});

test("008/D22: the overview names every track with what is loaded, also those without notes", () => {
  const data = projectData({
    tracks: [
      {
        name: "Lead",
        program: { type: 3, name: "p", plugin: { plugin: { description: { name: "Fabric" }, presetName: "Glass" } } },
      },
      plugin("Synth", "DrumSynth:Multi"),
      { name: "Keys", program: { type: 1, name: "Rhodes" } },
      { name: "Kit", program: { type: 0, name: "808 Kit" } },
      { name: "Return 1", program: { type: 7 } },
    ],
  });
  const { project } = planOf(data);
  const view = overviewText(project);
  assert.ok("text" in view);
  const text = view.text;
  assert.match(text, /^Tracks \(all, also without notes\):$/m);
  assert.match(text, /^ {2}Lead · Plugin Fabric · preset "Glass"$/m);
  assert.match(text, /^ {2}Synth · .* · drum machine$/m);
  assert.match(text, /^ {2}Keys · Keygroup "Rhodes"$/m);
  assert.match(text, /^ {2}Kit · Drum kit "808 Kit", \d+ pads$/m);
  assert.doesNotMatch(text, /Return 1/);
  assert.match(text, /tracks with notes: none/); // the block comes in addition, not instead
});

// every track type (048) -----------------------------------------------------------------------------------------------

const kit = { type: 0, drum: { instruments: [{ layersv: [{ sampleName: "Kick" }] }] } };
const modular = { type: 5, cv: { isDrumProgram: true }, padNoteMap: { noteForPad: { value0: 7 } } };

/** A copy of `song` in the cache, written `minutes` before now by the clock of this computer. */
function keep(
  deps: Deps,
  tracks: unknown[],
  options: { song?: string; minutes?: number; path?: string; named?: boolean } = {},
) {
  const { song = "Berlin", minutes = 20, named = true } = options;
  const path = options.path ?? `/x/${song}.xpj`;

  const file = scriptCopyPath(cacheDir(deps.env), path);
  const meta = { takenAt: 0, currentMtime: 1, app: "a", samples: null, ...(named && { name: song }) };
  writeScriptCopy(file, makeXpj({ tracks, sequences: [] }), meta);
  const at = START - minutes * 60;
  utimesSync(join(dirname(file), "copy.json"), at, at);
  return file;
}
const onDrums = { name: "Drums", program: { ...kit, padNoteMap: { noteForPad: { value0: 50 } } } };
const pad = (name: string) => ({ pad: name, start: 0, length: 1, velocity: 127 });
const beat = (over: Partial<WriteInput> = {}) => input({ track: "Drums", notes: [pad("A01")], ...over });
const sent = (t: ReturnType<typeof mpc>) =>
  t.commands().map((c) => ({
    types: Object.values(c.fields.types as object),
    notes: Object.values(c.fields.notes as object).map((n) => Object.values(n as object)[0]),
  }));
const failed = async (t: ReturnType<typeof mpc>, what: WriteInput) =>
  (await writeClip(t.deps, what).catch((e) => e.error.refusal)) as WriteRefusal;

test("048: a melody is one request for keygroup, plugin and MIDI", async () => {
  const t = mpc({ answers: [WRITTEN] });
  await writeClip(t.deps, input());
  assert.deepEqual(sent(t), [{ types: ["Keygroup", "Plugin", "MIDI"], notes: [60, 64] }]);
});

test("048: a beat goes by the pad note map of the copy, in one request", async () => {
  const t = mpc({ answers: [WRITTEN] });
  keep(t.deps, [onDrums]);
  const text = await writeClip(t.deps, beat({ notes: [pad("A01"), pad("A02")] }));
  assert.deepEqual(sent(t), [{ types: ["Drum"], notes: [50, 37] }]);
  assert.match(text, /Selection put back\. No sound on pad A02 \(copy of Berlin from 13:42, 20 min ago\)\.$/);
  keep(t.deps, [{ name: "Drums", program: kit }]);
  assert.doesNotMatch(await writeClip(t.deps, beat()), /pad/);
});

test("048/D13: of several copies the one written last is used, also one of a song never saved", async () => {
  const t = mpc({ answers: [WRITTEN] });
  keep(t.deps, [{ name: "Drums", program: kit }], { minutes: 30 });
  keep(t.deps, [onDrums], { song: "unsaved project", path: "", minutes: 5 });
  await writeClip(t.deps, beat());
  assert.deepEqual(sent(t)[0]!.notes, [50]);
});

test("048: a newest copy that cannot be read, or has no name, counts as no copy and never as an older one", async () => {
  let t = mpc({ answers: [WRITTEN] });
  for (const spoil of [
    (file: string) => writeFileSync(file, "broken"),
    (file: string) => keep(t.deps, [onDrums], { song: "New", minutes: 1, named: false }) && file,
  ]) {
    t = mpc({ answers: [WRITTEN] });
    keep(t.deps, [onDrums], { song: "Old", minutes: 30 });
    spoil(keep(t.deps, [onDrums], { minutes: 2 }));
    assert.match(await writeClip(t.deps, beat()), /there is no copy/);
    assert.deepEqual(sent(t)[0]!.notes, [36]);
  }
});

test("048: the script names a CV track, and the notes for it follow in a second request", async () => {
  const no = "refused track-type track=Modular type=CV";
  const t = mpc({ answers: [no, WRITTEN] });
  keep(t.deps, [{ name: "Modular", program: { type: 3 } }]);
  const text = await writeClip(t.deps, beat({ track: "Modular" }));
  assert.deepEqual(sent(t), [
    { types: ["Drum"], notes: [36] },
    { types: ["CV"], notes: [0] },
  ]);
  assert.match(text, /not a CV track in the last copy .* \(A01 = note 0\)\. The track may be Melodic\./);

  const u = mpc({ answers: [no, WRITTEN] });
  await writeClip(u.deps, input({ track: "Modular" }));
  assert.deepEqual(sent(u)[1], { types: ["CV"], notes: [60, 64] });

  const v = mpc({ answers: [WRITTEN] });
  keep(v.deps, [{ name: "Modular", program: modular }]);
  await writeClip(v.deps, beat({ track: "Modular" }));
  assert.deepEqual(sent(v), [{ types: ["CV"], notes: [7] }]);

  const w = mpc({ answers: [no] });
  keep(w.deps, [{ name: "Modular", program: modular }]);
  assert.deepEqual(await failed(w, input({ track: "Modular" })), {
    code: "padsNeeded",
    track: "Modular",
    type: "CV",
    copy: "copy of Berlin from 13:42, 20 min ago",
  });
  assert.equal(w.commands().length, 1);
});

test("048: a refused type ends it: no third request, and an old script is noticed", async () => {
  const drum = "refused track-type track=Drums type=Drum";
  const t = mpc({ answers: [drum] });
  assert.equal((await failed(t, input({ track: "Drums" }))).code, "padsNeeded");
  assert.equal(t.commands().length, 1);
  // the type was in `types`: a script from before this spec
  assert.deepEqual(await failed(mpc({ answers: [drum] }), beat()), { code: "state", reason: "script is outdated" });
  // changed again between the two requests
  const u = mpc({ answers: ["refused track-type track=Drums type=CV", drum] });
  assert.deepEqual(await failed(u, beat()), { code: "trackType", track: "Drums", type: "Drum" });
  assert.equal(u.commands().length, 2);
});

test("048: a copy takes pads as added notes; an audio source is refused, one with notes means an old script", async () => {
  const copy = { beats: undefined, copyOf: { track: "Lead", scene: 1 } };
  const t = mpc({ answers: [WRITTEN] });
  keep(t.deps, [onDrums]);
  assert.match(await writeClip(t.deps, beat({ ...copy, notes: [pad("A02")] })), /No sound on pad A02/);
  assert.deepEqual(sent(t), [{ types: ["Drum"], notes: [37] }]);
  const source = (type: string) => mpc({ answers: [`refused track-type track=Lead type=${type}`] });
  assert.deepEqual(await failed(source("Audio"), beat(copy)), { code: "trackType", track: "Lead", type: "Audio" });
  assert.deepEqual(await failed(source("Drum"), beat(copy)), { code: "state", reason: "script is outdated" });
});

test("048/D7: a pad missing in the map of a kit has the same usual note for its sound and for a new note", async () => {
  const instruments = Array.from({ length: 93 }, (_, i) => (i === 92 ? kit.drum.instruments[0]! : {})); // F13
  const t = mpc({ answers: [WRITTEN] });
  keep(t.deps, [{ name: "Drums", program: { type: 0, drum: { instruments } } }]);
  assert.doesNotMatch(await writeClip(t.deps, beat({ notes: [pad("F13")] })), /No sound/);
});

test("048: a copy within one track of another type than expected is sent a second time", async () => {
  const t = mpc({ answers: ["refused track-type track=Modular type=CV", WRITTEN] });
  await writeClip(t.deps, input({ track: "Modular", beats: undefined, copyOf: { track: "Modular", scene: 1 } }));
  assert.deepEqual(
    sent(t).map((c) => c.types),
    [["Keygroup", "Plugin", "MIDI"], ["CV"]],
  );
});

test("048: the refusals because of a track type say what the design says", () => {
  const copy = "copy of Berlin from 14:32, 20 min ago";
  const said = (r: WriteRefusal) => describeRefusal(r, "mcp");
  assert.equal(
    said({ code: "padsNeeded", track: "Modular", type: "CV", copy }),
    `Not written: Modular is a CV track of type Drum (${copy}), it takes pads (A01 to H16), not note numbers.`,
  );
  assert.equal(
    said({ code: "padsNeeded", track: "Drums", type: "Drum" }),
    "Not written: Drums is a drum track, it takes pads (A01 to H16), not note numbers.",
  );
  assert.equal(
    said({ code: "noPads", track: "Bass", type: "Keygroup" }),
    "Not written: Bass is a keygroup track, it has no pads: give note numbers.",
  );
  assert.equal(
    said({ code: "trackType", track: "Voice", type: "Audio" }),
    "Not written: Voice is an audio track, it holds recordings, not notes.",
  );
  assert.equal(
    said({ code: "trackType", track: "Drums", type: "Drum" }),
    "Not written: Drums is a drum track now, it was changed while writing. Try again.",
  );
});

test("048/D3: mixed notes, both or neither and an unknown pad are refused before anything is sent", async () => {
  const note = { start: 0, length: 1, velocity: 90 };
  for (const [notes, problem] of [
    [[pad("A01"), { ...note, note: 60 }], /pads and note numbers are mixed: give one or the other/],
    [[{ ...note, note: 60, pad: "A01" }], /note 1: give a pad or a note number, not both/],
    [[note], /note 1: give a pad or a note number/],
    [[pad("A01"), pad("I01")], /note 2: there is no pad "I01" \(A01 to H16\)/],
    [[pad("A17")], /there is no pad "A17"/],
  ] as const) {
    const t = mpc({ answers: [WRITTEN] });
    assert.match(((await failed(t, input({ notes: [...notes] }))) as { problem: string }).problem, problem);
    assert.equal(t.commands().length, 0);
  }
});

test("048: the texts for the assistant and the user name the track types and the pads", () => {
  const usage = readFileSync(new URL("../docs/usage.md", import.meta.url), "utf8");
  const tool = `${TOOL_TEXTS.write_clip.description} ${TOOL_TEXTS.write_clip.schema.shape.notes.description}`;
  for (const text of [tool, INSTRUCTIONS, usage]) {
    assert.doesNotMatch(text, /plugin tracks? only|\(a plugin track\)/i);
    assert.match(text, /\bpads?\b/);
  }
  for (const text of [tool, usage]) assert.match(text, /drum, keygroup, plugin, MIDI and CV tracks/);
  const { note, pad: padParam } = TOOL_TEXTS.write_clip.schema.shape.notes.element.shape;
  for (const param of [note, padParam]) assert.match(param.description!, /CV track of type Drum/);
  assert.match(INSTRUCTIONS, /by pad and sound \(`?A01 Kick`?\), never by note number/);
});

test("056/AK1, AK3: 40000 beats are sent as pulses", async () => {
  const t = mpc({ answers: [WRITTEN] });
  await writeClip(t.deps, input({ beats: 40000 }));
  assert.match(t.commands()[0]!.text, /pulses = 38400000,/);
});

test("056/AK7: a length the tool does not take is refused before anything is sent", async () => {
  const past = { note: 60, start: 127.5, length: 1, velocity: 100 };
  for (const wrong of [{ beats: 0 }, { beats: 1.5 }, { beats: 40001 }, { beats: 128, notes: [past] }]) {
    const t = mpc({ answers: [WRITTEN] });
    await assert.rejects(writeClip(t.deps, input(wrong)));
    assert.equal(t.commands().length, 0);
  }
  const problem = (beats: number) => {
    const r = refusal(() => checkShape(input({ beats })));
    return r?.code === "invalid" ? r.problem : r?.code;
  };
  assert.equal(problem(40001), "the longest clip is 40000 beats, the longest length tried on the MPC");
  assert.equal(problem(1.5), "beats must be a whole number from 1 to 40000");
});

test("056/AK9: a script of another protocol is called outdated, not the request malformed", async () => {
  const t = mpc({ answers: ["refused outdated"] });
  const h = toolHandlers(() => Promise.reject(new Error("not used")), t.deps);
  const answer = await h.write_clip({ track: "Lead", scene: 3, beats: 128, notes });
  assert.equal(answer.isError, true);
  assert.match(answer.content[0]!.text, /outdated|must be replaced/);
  assert.doesNotMatch(answer.content[0]!.text, /malformed|invalid/);
});

test("056/AK4: an error of the MPC for a length names the MPC as the reason", async () => {
  const t = mpc({ answers: ["refused failed rolled-back reason=length%20not%20taken"] });
  const h = toolHandlers(() => Promise.reject(new Error("not used")), t.deps);
  const answer = await h.write_clip({ track: "Lead", scene: 3, beats: 128, notes });
  assert.equal(answer.isError, true);
  assert.match(answer.content[0]!.text, /taken out again.*The MPC says: length not taken/);
});

test("056/AK8: description, help and messages name 40000 beats and maxNotes, not 64, 256 notes or under a second", async () => {
  const help = (await cli(["write", "--help"], mpc({ answers: [] }).deps)).stdout.replace(/\s+/g, " ");
  for (const text of [TOOL_TEXTS.write_clip.description, help]) {
    assert.match(text, /1 to 40000/);
    assert.match(text, /maxNotes/);
    assert.match(text, /256/);
    assert.doesNotMatch(text, /1 to 64\b|(well under|within) a second|at most 256 notes/);
  }
  assert.match(help, /block the MPC/);
  assert.match(TOOL_TEXTS.write_clip.description, /blocks the MPC/);
  assert.match(TOOL_TEXTS.write_clip.description, /not promised/);
  const takeBack = (await cli(["take-back", "--help"], mpc({ answers: [] }).deps)).stdout.replace(/\s+/g, " ");
  for (const text of [TOOL_TEXTS.take_back_clip.description, INSTRUCTIONS, takeBack])
    assert.match(text, /several hundred notes[^.]*only a part or nothing/);
});

/** A write against a script that answers the ping with `pong` and the sendings with `answers`, one after another. */
function talking(pong: ScriptReply, answers: ScriptReply[] = [WRITTEN]) {
  let sent = 0;
  const midi = fakeMidi(() => answers[Math.min(sent++, answers.length - 1)]!, { ping: pong });
  const run: Deps["run"] = async () => {
    throw new Error("a write needs no SSH call");
  };
  const deps: Deps = { env: tempEnv({}, null), midi: midi.midi, now: () => new Date(START * 1000), run };
  return { deps, midi };
}
test("056: a script that does not answer gets no write and no part, after the wait of a small request", async () => {
  for (const notes of [2, 256]) {
    const t = talking({ reply: "none" });
    const error = await writeClip(t.deps, many(notes)).catch((e) => e.error.refusal);
    assert.deepEqual(error, { code: "state", reason: "script does not answer", write: true });
    assert.equal(t.midi.requests.length, 0);
    assert.equal(t.midi.state.pings[0]!.timeoutMs, 5000);
    const text = describeRefusal(error as WriteRefusal, "mcp");
    assert.match(text, /does not answer/);
    assert.match(text, /If a large write was just sent, the MPC may still be writing it: wait\./);
    assert.match(text, /Nothing on the MPC was changed/);
  }
});

test("056: a script of another protocol is outdated at the ping, and no part is sent", async () => {
  const t = talking("pong 4");
  const error = await writeClip(t.deps, many(256)).catch((e) => e.error.refusal);
  assert.deepEqual(error, { code: "state", reason: "script is outdated" });
  assert.equal(t.midi.requests.length, 0);
});

test("056: a damaged or incomplete write goes again with a new id, without a new ping", async () => {
  for (const reason of ["damaged", "parts"]) {
    const t = talking("pong 5", [`refused ${reason}`, WRITTEN]);
    assert.match(await writeClip(t.deps, many(256)), /^Written/);
    const [first, second] = t.midi.requests;
    assert.equal(t.midi.requests.length, 2);
    assert.notEqual(first!.id, second!.id);
    assert.ok(second!.messages.length > 1);
    assert.equal(t.midi.state.pings.length, 1);
  }
});

test("056: after three damaged attempts the answer says so; no answer is not sent again", async () => {
  for (const reason of ["damaged", "parts"]) {
    const t = talking("pong 5", [`refused ${reason}`]);
    const error = await writeClip(t.deps, input()).catch((e) => e.error.refusal);
    assert.deepEqual(error, { code: "damaged" });
    assert.equal(t.midi.requests.length, 3);
    assert.match(
      describeRefusal(error as WriteRefusal, "cli"),
      /^Not written: .*changed or incomplete in 3 attempts\. Nothing on the MPC/,
    );
  }
  const u = talking("pong 5", [{ reply: "none" }]);
  await writeClip(u.deps, input()).catch(() => {});
  assert.equal(u.midi.requests.length, 1);
});
