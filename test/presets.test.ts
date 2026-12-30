import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadCurrentProject } from "../src/current.ts";
import { INSTRUCTIONS, toolHandlers } from "../src/mcp.ts";
import type { PluginInfo } from "../src/model.ts";
import {
  collisionLine,
  findCategory,
  loadPresetCategories,
  parsePresetListing,
  pluginFolder,
  presetScript,
  withCategories,
  type PresetFolder,
} from "../src/presets.ts";
import { materialText, overviewText, sequenceText } from "../src/views.ts";
import type { Deps } from "../src/source.ts";
import { parseProject } from "../src/parse.ts";
import { decodeXpj } from "../src/xpj.ts";
import { fail, fakeMpc, isPresetCall, listingText, makeXpj, noMidi, ok, songData, tempEnv } from "./helpers.ts";

const folder = (kind: PresetFolder["kind"], files: string[], path = `/${kind}`): PresetFolder => ({
  kind,
  plugin: "p",
  path,
  files,
});

// positions: 0 Epic Upright, 1 Mitch Bass, 2 Dim Dog, 3 Spit Bass (Thump), 4 Spit Bass (Bright), 5 Lead, 6 Init
const FACTORY = [
  "001-Bass-Mitch Bass.xpl",
  "000-Epic Upright.xpl",
  "005-Bass-Dim Dog.xpl",
  "0084-Bass Thump-Spit Bass.xpl",
  "0133-Bass Bright-Spit Bass.xpl",
  "0200-Icicle-Lead-Glass.xpl",
  "INIT.xpl",
];
const BANK = folder("BANK", ["001-Pad-Stratosphere.xpl"], "/bank/Midnight");
const USER = folder("USER", ["Spit Bass.xpl", "My Warm Bass.xpl"]);
const folders = [folder("FACTORY", FACTORY), BANK, USER];
const category = (preset: string, number?: number, list = folders) => findCategory(list, preset, number);

test("052/D2: the number is the position in name order, INIT.xpl after the numbered ones, then the bank", () => {
  assert.deepEqual(category("Dim Dog", 2), { category: "Bass" });
  assert.deepEqual(category("Glass", 5), { category: "Icicle-Lead" });
  assert.deepEqual(category("INIT", 6), { category: "unknown" });
  assert.deepEqual(category("Stratosphere", 7), { category: "Pad" });
});

test("052: the same name twice gets its own category by number", () => {
  assert.equal(category("Spit Bass", 3).category, "Bass Thump");
  assert.equal(category("Spit Bass", 4).category, "Bass Bright");
});

test("052: a preset without a category is unknown, without an assumption", () => {
  assert.deepEqual(category("Epic Upright", 0), { category: "unknown" });
});

test("052/D3: categories in capitals and Preview are shown as written", () => {
  const list = [folder("FACTORY", ["000-BASS-Sub.xpl", "001-Preview-Demo.xpl"])];
  assert.equal(category("Sub", 0, list).category, "BASS");
  assert.equal(category("Demo", 1, list).category, "Preview");
});

test("052/D7, D8: a preset of the user is User, with the same name elsewhere as an assumption", () => {
  assert.deepEqual(category("My Warm Bass", 9), { category: "User" });
  assert.deepEqual(category("Spit Bass", 8), { category: "User, probably Bass Thump or Bass Bright (same name)" });
});

test("052/D9: number and name collide, the name exists once", () => {
  assert.deepEqual(category("Dim Dog", 4), { category: "Bass", collision: "found" });
  assert.deepEqual(category("My Warm Bass", 2), { category: "User", collision: "found" });
});

test("052/D9: the name exists several times or not at all", () => {
  const without = [folder("FACTORY", FACTORY), BANK];
  assert.deepEqual(category("Spit Bass", 631, without), {
    category: "unknown, probably Bass Thump or Bass Bright (same name)",
    collision: "unclear",
  });
  assert.deepEqual(category("My Warm Bass", 631, without), { category: "unknown", collision: "missing" });
});

test("052: without exactly one factory folder the name decides", () => {
  assert.deepEqual(category("Stratosphere", 0, [BANK]), { category: "Pad", collision: "found" });
  const twice = [folder("FACTORY", ["000-Bass-A.xpl"], "/a"), folder("FACTORY", ["000-Pad-B.xpl"], "/b")];
  assert.deepEqual(category("A", 0, twice), { category: "Bass", collision: "found" });
});

test("052: several banks follow the factory presets by the name of their folder", () => {
  const list = [
    folder("BANK", ["000-Pad-Z.xpl"], "/banks/Zebra"),
    folder("BANK", ["000-Lead-A.xpl"], "/banks/Alpha"),
    folder("FACTORY", ["000-Bass-F.xpl"]),
  ];
  assert.deepEqual(category("A", 1, list), { category: "Lead" });
  assert.deepEqual(category("Z", 2, list), { category: "Pad" });
});

test("052/D8: an assumption leaves out Preview", () => {
  const list = [folder("FACTORY", ["000-Preview-Xylo.xpl", "001-Plucks-Xylo.xpl", "002-Preview-Demo.xpl"])];
  const user = folder("USER", ["Xylo.xpl", "Demo.xpl"]);
  assert.equal(category("Xylo", 3, [...list, user]).category, "User, probably Plucks (same name)");
  assert.equal(category("Demo", 3, [...list, user]).category, "User");
  assert.equal(category("Xylo", 9, list).category, "unknown, probably Plucks (same name)");
});

test("052/D8: a hyphen in the name of a user's preset makes no category", () => {
  const list = [folder("FACTORY", FACTORY), folder("USER", ["My-Spit Bass.xpl"])];
  assert.deepEqual(category("Spit Bass", 0, list), {
    category: "unknown, probably Bass Thump or Bass Bright (same name)",
    collision: "unclear",
  });
});

test("052/D9: the line names preset, plugin and outcome; none without a collision", () => {
  assert.equal(collisionLine([]), undefined);
  assert.equal(
    collisionLine([
      { preset: "Stratosphere", plugin: "Jura", how: "found" },
      { preset: "Spit Bass", plugin: "Jura", how: "unclear" },
      { preset: "Old Pad", plugin: "Jura", how: "missing" },
    ]),
    'Preset numbers do not fit the MPC (new expansion?): "Stratosphere" (Jura) found again by its name; ' +
      '"Spit Bass" (Jura) not clear, several have this name; "Old Pad" (Jura) not found.',
  );
});

test("052: a cut-off list counts as not read", () => {
  assert.equal(parsePresetListing("DIR\tFACTORY\tp\t/x\nXPL\t000-A.xpl\n"), undefined);
});

test("052: the script lists the folders of the plugins, with spaces, quotes and * in the roots", () => {
  const base = mkdtempSync(join(tmpdir(), "presets-"));
  const plugin = pluginFolder({ maker: "Maker's", format: "MPC", name: "Drum:Synth Multi" });
  assert.equal(plugin, "Maker's - MPC - DrumSynth Multi");
  const put = (dir: string, ...files: string[]) => {
    mkdirSync(join(base, dir), { recursive: true });
    for (const f of files) writeFileSync(join(base, dir, f), "");
  };
  put(`media/disk a/Synths/${plugin}/Presets`, "000-Bass-A b.xpl", ".hidden.xpl", "info.txt");
  put(`expansions/${plugin}/Preset Banks/Night`, "001-Pad-B.xpl", "bankimage.png");
  put(`user/${plugin}`, "Mine.xpl");
  const script = presetScript([plugin], {
    factory: [join(base, "nowhere"), join(base, "media/*/Synths")],
    expansions: join(base, "expansions"),
    user: [join(base, "user")],
  });
  const r = spawnSync("sh", ["-s"], { input: script, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(
    parsePresetListing(r.stdout)!.map((f) => [f.kind, f.files]),
    [
      ["FACTORY", ["000-Bass-A b.xpl"]],
      ["BANK", ["001-Pad-B.xpl"]],
      ["USER", ["Mine.xpl"]],
    ],
  );
});

// --- the views ---------------------------------------------------------------------------------

const HOMAGE: PluginInfo = { name: "Homage", maker: "Native Instruments", format: "Qubiq", isInstrument: true };
const DIR = pluginFolder(HOMAGE);
const listing = (files: string[]) =>
  ok([`DIR\tFACTORY\t${DIR}\t/x`, ...files.map((f) => `XPL\t${f}`), "END", ""].join("\n"));

/** The synthetic song with "Dim Dog" of Homage on the melodic track. */
function presetSong(): Buffer {
  const data = songData() as { tracks: { program?: { type?: number; plugin?: unknown } }[] };
  const track = data.tracks[1]!;
  track.program = {
    ...track.program,
    type: 3,
    plugin: {
      plugin: {
        description: {
          name: "Homage",
          manufacturerName: "Native Instruments",
          pluginFormatName: "Qubiq",
          isInstrument: true,
        },
        programNumber: 0,
        presetName: "Dim Dog",
      },
    },
  };
  return makeXpj(data);
}

const project = () => parseProject(decodeXpj(presetSong()));
const text = (r: object) => ("text" in r ? (r.text as string) : assert.fail(JSON.stringify(r)));

test("052: the category stands in the track list, the short form and the head of a clip", () => {
  const p = withCategories(project(), [{ kind: "FACTORY", plugin: DIR, path: "/x", files: ["005-Bass-Dim Dog.xpl"] }]);
  const overview = text(overviewText(p));
  assert.match(overview, /Plugin Homage · preset "Dim Dog" · category Bass/);
  assert.match(overview, /Homage, preset "Dim Dog", category Bass/);
  assert.match(text(sequenceText(p)), /### .* · Plugin Homage · preset "Dim Dog" · category Bass/);
  assert.match(text(materialText(p, { scene: 1 })), /preset "Dim Dog" · category Bass/);
  assert.doesNotMatch(overview, /Preset numbers|Preset categories/);
});

test("052: an effect plugin is not looked up", () => {
  const p = project();
  p.tracks[1]!.plugin = { ...p.tracks[1]!.plugin!, isInstrument: false };
  assert.doesNotMatch(text(overviewText(withCategories(p, []))), /category|Preset numbers/);
});

const path = "/media/disk-a/Projects/Song.xpj";
function mpcWith(presets: ReturnType<typeof ok>) {
  const bytes = presetSong();
  const mpc = fakeMpc(
    ok(listingText(path, [["/media/disk-a", ""]], [{ path, mtime: 1_700_000_000, size: bytes.length }])),
    { [path]: bytes },
    ok("NODIR\n"),
    presets,
  );
  const deps: Deps = { run: mpc.run, midi: noMidi, now: () => new Date(1_700_000_600_000), env: tempEnv() };
  return { mpc, deps };
}

test("052/D1, D4: the MPC is asked on every view; the parsed project keeps no categories", async () => {
  const first = mpcWith(listing(["005-Bass-Dim Dog.xpl"]));
  const a = await loadCurrentProject(first.deps);
  assert.equal(a.project.tracks[1]!.plugin!.category, "Bass");
  const second = mpcWith(listing(["005-Lead-Dim Dog.xpl"]));
  const b = await loadCurrentProject(second.deps);
  assert.equal(b.project.tracks[1]!.plugin!.category, "Lead");
  assert.equal(second.mpc.calls.filter((c) => isPresetCall(c.input)).length, 1);
});

test("052/D4: a local file gets its line without contacting the MPC", async () => {
  const p = project();
  const { mpc, deps } = mpcWith(listing(["005-Bass-Dim Dog.xpl"]));
  const source = { path, name: "Song", label: path, line: "", samples: { kind: "local" as const, xpjPath: path } };
  const r = await loadPresetCategories(source, deps, p);
  assert.equal(r.presetNotice, "Preset categories not read: local file.");
  assert.equal(r.tracks[1]!.plugin!.category, undefined);
  assert.equal(mpc.calls.length, 0);
});

test("052: a collision is one line below the source line", async () => {
  const { deps } = mpcWith(listing(["000-Bass-Other.xpl", "005-Bass-Dim Dog.xpl"]));
  const h = toolHandlers(() => loadCurrentProject(deps));
  const lines = (await h.get_overview()).content[0]!.text.split("\n");
  const source = lines.findIndex((l) => l.startsWith("Source:"));
  assert.equal(
    lines[source + 1],
    'Preset numbers do not fit the MPC (new expansion?): "Dim Dog" (Homage) found again by its name.',
  );
});

test("052/D4: if the folders cannot be read the song is shown with the reason and without a category", async () => {
  for (const [answer, reason] of [
    [fail(1, "cannot read /x"), "cannot read /x"],
    [ok(""), "the list of preset files was cut off"],
    [fail(255, "Operation timed out"), "the MPC does not answer"],
  ] as const) {
    const { deps } = mpcWith(answer);
    const { project: p } = await loadCurrentProject(deps);
    const out = text(overviewText(p));
    assert.equal(out.split("\n")[0], `Preset categories not read: ${reason}.`);
    assert.match(out, /preset "Dim Dog"/);
    assert.doesNotMatch(out, /category /);
  }
});

test("052/D5, D7, D9: what the instructions say", () => {
  assert.match(INSTRUCTIONS, /For "category unknown" say that it is unknown and do not guess from the name/);
  assert.match(INSTRUCTIONS, /"probably …" after either names presets of the same name, pass it on as an assumption/);
  assert.match(INSTRUCTIONS, /For "category User".*add which category the name suggests.*your guess/s);
  assert.match(INSTRUCTIONS, /Preset numbers do not fit the MPC" goes to the user once per conversation/);
  assert.doesNotMatch(INSTRUCTIONS, /A preset name hints/);
});
