import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { difference, readSdk, type Sdk } from "../tools/lua-api/sdk.ts";

// Made up by us, with every special case of the real page and none of its texts.
const table = (...rows: string[]) => [
  "| Member | Kind | Type | Access | Note |",
  "| --- | --- | --- | --- | --- |",
  ...rows,
];
const functions = (...rows: string[]) => ["| Function | Returns | Note |", "| --- | --- | --- |", ...rows];
const page = (...body: string[]) =>
  ["# Made up", "", "This describes MPC 9.1 (interface version **1.0**).", "", ...body].join("\n");

const PAGE = page(
  "## Coverage",
  "",
  "| Area | Status |",
  "| --- | --- |",
  "| all | yes |",
  "",
  "## `<deviceName>.apertures.clips[column][row]`",
  "",
  ...table("| `Name` | property | string ([see](#x)) | read-only | n |"),
  "",
  "## `mpc.a.normalTracks` / `mpc.a.masterTracks`",
  "",
  ...table("| `Count` | property | integer | read-only | n |"),
  "",
  "`normalTracks[index]` / `masterTracks[index]` (zero-based) each have:",
  "",
  ...table(
    "| `Send1`, `Send2` | property | number | read/write | n |",
    "| `Colour` | property | integer | see note | n |",
  ),
  "",
  "## `mpc.q`",
  "",
  ...table(
    "| `GetSwing()`, `SetSwing(value)` | accessor functions | number | read/write | n |",
    "| `GetBPM()` | accessor function | number | read-only (use `SetBPM(bpm)`) | n |",
  ),
  "",
  ...functions(
    "| `SetBPM(bpm: number)` | — | n |",
    "| `Names(a: integer, settings)` | array of string | n |",
    "| `Words()` | table of strings | n |",
    "| `Undo()` | *not specified* | n |",
  ),
  "",
  "| Value | State |",
  "| --- | --- |",
  "| 0 | off |",
  "",
  "## `mpc.clipMatrix` / `mpc.masterClipMatrix`",
  "",
  ...functions("| `Has(column: integer)` | boolean | n |"),
  "",
  "## `mpc.clipMatrix.selectedClip.events` / `mpc.currentSequence.events`",
  "",
  ...functions("| `Size()` | integer | n |"),
  "",
  "## `mpc.controlSurface.<button>` / `mpc.force.<button>`",
  "",
  "`mpc.controlSurface` button names: `play`, `stop`",
  "",
  "`mpc.force` button names: `clip`",
  "",
  ...functions("| `Press()` | — | n |"),
);

test("064/R1: the page gives tables, types and access, without its texts", () => {
  const sdk = readSdk(PAGE);
  assert.equal(sdk.firmware, "9.1");
  assert.deepEqual(sdk.tables["dev.apertures.clips[i][j]"]!.properties, {
    Name: { type: "string", access: "read-only" },
  });
  assert.deepEqual(sdk.tables["mpc.a.normalTracks"], {
    functions: {},
    properties: { Count: { type: "integer", access: "read-only" } },
  });
  assert.deepEqual(sdk.tables["mpc.a.masterTracks[i]"]!.properties, {
    Send1: { type: "number", access: "read/write" },
    Send2: { type: "number", access: "read/write" },
    Colour: { type: "integer", access: "unclear" },
  });
  assert.deepEqual(sdk.tables["mpc.q"]!.functions, {
    GetSwing: { property: "Swing", type: "number", access: "read/write" },
    SetSwing: { property: "Swing", type: "number", access: "read/write" },
    GetBPM: { property: "BPM", type: "number", access: "read-only" },
    SetBPM: { params: [{ name: "bpm", type: "number" }], returns: "nothing" },
    Names: { params: [{ name: "a", type: "integer" }, { name: "settings" }], returns: "list of string" },
    Words: { params: [], returns: "list of string" },
    Undo: { params: [] },
  });
  assert.deepEqual(
    sdk.tables["mpc.masterClipMatrix.selectedClip.events"],
    sdk.tables["mpc.clipMatrix.selectedClip.events"],
  );
  assert.deepEqual(sdk.tables["mpc.controlSurface.<button>"]!.buttons, ["play", "stop"]);
  assert.deepEqual(sdk.tables["mpc.force.<button>"]!.buttons, ["clip"]);
});

test("064/R3: what the reader does not understand is an error with its line", () => {
  const section = (...body: string[]) => page("## `mpc.a`", "", ...body);
  assert.throws(() => readSdk(section("| Signal | Note |", "| --- | --- |")), /line 7: .*Signal \| Note/);
  assert.throws(() => readSdk(section(...functions("| Go now | — | n |"))), /line 9: unreadable row/);
  assert.throws(() => readSdk(section(...table("| `X` | signal | string | read-only | n |"))), /line 9: .*signal/);
  assert.throws(() => readSdk(section(...table("| `X` | property | string | sometimes | n |"))), /line 9: .*sometimes/);
  assert.throws(() => readSdk(page("## Other", "", ...functions("| `Go()` | — | n |"))), /line 7: table without/);
  assert.throws(() => readSdk("# No version\n\n## `mpc.a`\n"), /no MPC version/);
});

test("064/R3: a page that has changed its wording or layout is not read halfway", () => {
  const broken: [string, string, RegExp][] = [
    ["(zero-based) each have:", "(zero-based) each have these:", /each have/],
    ["`mpc.controlSurface` button names:", "`mpc.controlSurface` buttons:", /no button names/],
    ["`mpc.force` button names:", "**`mpc.force` button names:**", /unreadable list of buttons/],
    ["| `Undo()` |", " | `Undo()` |", /indented/],
    ["`SetBPM(bpm: number)` | —", "`SetBPM(bpm number)` | —", /unreadable argument/],
    ["| `Words()` | table of strings |", "| `Words()` | see below |", /unknown type/],
    ["| `Words()` | table of strings |", "| `Words()` |  |", /unknown type/],
    ["| `Words()` | table of strings | n |", "| `Words()` |", /line \d+: unreadable row/],
    ["| `Undo()` | *not specified* | n |", "| `Words()` | string | n |", /twice/],
  ];
  for (const [from, to, error] of broken) {
    assert.ok(PAGE.includes(from), from);
    assert.throws(() => readSdk(PAGE.replace(from, to)), error, to);
  }
});

test("064/R3: the command names the line and shows no stack trace", (t) => {
  const folder = mkdtempSync(join(tmpdir(), "lua-sdk-"));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const docs = join(folder, "features/code/midi-controller-scripts/docs");
  mkdirSync(docs, { recursive: true });
  writeFileSync(join(docs, "api-reference.md"), PAGE.replace("| `Undo()` |", " | `Undo()` |"));
  const run = spawnSync(process.execPath, ["tools/lua-sdk.ts", folder], { encoding: "utf8" });
  assert.equal(run.status, 1);
  assert.match(run.stderr, /^line \d+: indented table line/);
  assert.doesNotMatch(run.stderr, /\n {4}at /);
});

test("064/A5: the report names what is new, changed and gone", () => {
  const before = readSdk(PAGE);
  assert.deepEqual(difference(before, readSdk(PAGE)), []);
  const changed = PAGE.replace("| `Words()` | table of strings | n |", "| `More()` | — | n |").replace(
    "`Has(column: integer)`",
    "`Has(column: integer, row: integer)`",
  );
  assert.deepEqual(difference(before, readSdk(changed)), [
    "new: mpc.q.More",
    "changed: mpc.clipMatrix.Has",
    "changed: mpc.masterClipMatrix.Has",
    "gone: mpc.q.Words",
  ]);
});

// The page of the SDK lies outside this repo, so the checks against it skip elsewhere
const real = new URL("../../refs/mpc-sdk/features/code/midi-controller-scripts/docs/api-reference.md", import.meta.url);
const skip = { skip: !existsSync(real) };
const json = () => JSON.parse(readFileSync(new URL("../docs/lua-api/sdk.json", import.meta.url), "utf8")) as Sdk;
/** The cells of the rows of the member and function tables below a heading. */
const rows = (section: string) => [...section.matchAll(/^\| (`.+?) \| (.+) \|$/gm)];
/** A member row is nothing but names, and either a call or a property; other tables say something else there. */
const members = (part: string) =>
  new Set(
    rows(part)
      .filter((r) => /^(`[^`]+`(, )?)+$/.test(r[1]!) && (r[1]!.includes("(") || /^(property|accessor)/.test(r[2]!)))
      .flatMap((r) => [...r[1]!.matchAll(/`(\w+)/g)].map((m) => m[1]!)),
  );

test("064/A8: sdk.json is what the page gives, with every member of every table", skip, () => {
  const page = readFileSync(real, "utf8");
  assert.deepEqual(json(), readSdk(page), "run npm run lua-sdk");
  const sections = page.split(/^## /m).slice(1);
  const headings = sections.map((s) => [...s.split("\n")[0]!.matchAll(/`([^`]+)`/g)].map((m) => m[1]!));
  const ours = (heading: string) =>
    heading
      .replace("<deviceName>", "dev")
      .replaceAll("[column][row]", "[i][j]")
      .replace(/\[(index|row|column)\]/g, "[i]");
  const all = new Set(headings.flat().map(ours));
  const size = (table: string) => {
    const t = json().tables[table];
    return t ? Object.keys(t.functions).length + Object.keys(t.properties).length : 0;
  };
  for (const [i, section] of sections.entries()) {
    const tables = headings[i]!.map(ours);
    // counted apart from the reader: what follows "each have" belongs to the entries, `[i]`
    const [own, each] = section.split(/^.*each have.*$/m);
    // only a heading of nothing but names is one of tables
    if (!/^(`[^`]+`( \/ )?)+$/.test(section.split("\n")[0]!)) continue;
    for (const t of tables) {
      assert.equal(size(t), members(own!).size, t);
      if (each !== undefined) assert.equal(size(`${t}[i]`), members(each).size, `${t}[i]`);
      else if (!all.has(`${t}[i]`)) assert.equal(size(`${t}[i]`), 0, `${t}[i]`);
    }
  }
});

test("064/A10, D5: no description of the SDK is in our files", skip, () => {
  const words = (s: string) => s.toLowerCase().match(/[\w.]+/g) ?? [];
  const runs = (s: string) =>
    words(s)
      .map((_, i, w) => w.slice(i, i + 7))
      .filter((r) => r.length === 7)
      .map((r) => r.join(" "));
  const files = ["README.md", "reference.md", "api.json", "sdk.json", "notes.json"];
  const published = new Set(
    files.flatMap((f) => runs(readFileSync(new URL(`../docs/lua-api/${f}`, import.meta.url), "utf8"))),
  );
  const found = rows(readFileSync(real, "utf8")).flatMap((r) =>
    runs(r[2]!.split("|").at(-1)!).filter((run) => published.has(run)),
  );
  assert.deepEqual(found, []);
});
