import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseOverview, renderOverview, updateRoadmap, type Card } from "../tools/specs/overview.ts";

const ROOT = resolve(import.meta.dirname, "..");

const card = (number: string, column: string, more: Partial<Card> = {}): Card => ({
  number,
  title: `Title ${number}`,
  folder: `${number}-title`,
  column,
  kind: "feature",
  waitsFor: [],
  ...more,
});

const roadmap = (open: string, finished = "- [x] [001 Old](specs/001-old/) (2026-01-01)\n") =>
  `# Roadmap\n\nBefore.\n\n<!-- board: made by a command -->\n\n${open}<!-- /board -->\n\nBetween.\n\n<!-- finished -->\n\n${finished}\nAfter.\n`;

test("D4: the overview lists column by column, in the order of the cards, without empty columns", () => {
  const cards = [card("003", "Build"), card("002", "Intent", { waitsFor: ["003"] }), card("001", "Intent")];
  assert.equal(
    renderOverview(cards),
    [
      "### Intent",
      "",
      "- [ ] [002 Title 002](specs/002-title/) · feature · waits for 003",
      "- [ ] [001 Title 001](specs/001-title/) · feature",
      "",
      "### Build",
      "",
      "- [ ] [003 Title 003](specs/003-title/) · feature",
      "",
    ].join("\n"),
  );
});

test("a card no longer waits for a finished spec or one that is not on the board", () => {
  const cards = [card("002", "Build", { waitsFor: ["001", "003", "004"] }), card("003", "Done"), card("004", "Intent")];
  assert.match(renderOverview(cards), /002-title\/\) · feature · waits for 004$/m);
});

test("D7: what is written is read back the same", () => {
  const cards = [card("002", "Intent"), card("001", "AI review", { kind: "bug", waitsFor: ["002"] })];
  assert.deepEqual(parseOverview(updateRoadmap(roadmap(""), cards, "2026-12-29")), cards);
  assert.deepEqual(parseOverview(updateRoadmap(roadmap(""), [], "2026-12-29")), []);
});

test("D4: only the part between the marks changes, and a second run changes nothing", () => {
  const cards = [card("002", "Design")];
  const once = updateRoadmap(roadmap("### Intent\n\nold\n\n"), cards, "2026-12-29");
  assert.equal(once, roadmap(`${renderOverview(cards)}\n`));
  assert.equal(updateRoadmap(once, cards, "2026-12-30"), once);
});

test("a finished card moves to the finished specs, once and with the date", () => {
  const cards = [card("002", "Done")];
  // a link elsewhere, e.g. in a remark, does not count as finished
  const before = roadmap("").replace("Between.", "[002](specs/002-title/)");
  const once = updateRoadmap(before, cards, "2026-12-29");
  assert.match(
    once,
    /<!-- finished -->\n\n- \[x\] \[002 Title 002\]\(specs\/002-title\/\) \(2026-12-29\)\n- \[x\] \[001/,
  );
  assert.equal(updateRoadmap(once, cards, "2026-12-30"), once);
});

test("what cannot be read or written is named", () => {
  const line = "- [ ] [002 A](specs/002-a/) · feature\n";
  const cases: [string, RegExp][] = [
    ["# Roadmap\n", /marks .* missing/],
    [roadmap(`### Later\n\n${line}`), /unknown column "Later"/],
    [roadmap(`### Done\n\n${line}`), /unknown column "Done"/],
    [roadmap(line), /cannot read this line/],
    [roadmap("### Intent\n\n- [ ] something\n"), /cannot read this line .*something/],
    [roadmap("### Intent\n\n- [ ] [002 A](specs/003-a/) · feature\n"), /cannot read/],
    [roadmap("### Intent\n\n- [ ] [002 A](specs/002-a/) · idea\n"), /cannot read/],
    [roadmap(`### Intent\n\n${line}\n### Build\n\n${line}`), /002 is listed twice/],
  ];
  for (const [text, message] of cases) assert.throws(() => parseOverview(text), message);
  assert.throws(() => updateRoadmap(roadmap("").replace("<!-- finished -->", ""), [], "x"), /<!-- finished -->/);
  assert.throws(() => renderOverview([card("002", "Intent", { title: "A [b]" })]), /002.*cannot be written/);
});

test("D7: a board can be made from the ROADMAP.md of this repository", () => {
  const text = readFileSync(join(ROOT, "ROADMAP.md"), "utf8");
  const cards = parseOverview(text);
  for (const { folder } of cards) assert.ok(existsSync(join(ROOT, "specs", folder)), folder);
  assert.equal(updateRoadmap(text, cards, "2026-12-29"), text);
});
