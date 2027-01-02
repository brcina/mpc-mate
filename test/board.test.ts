import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

// Runs the commands as a user does, with the real Backlog.md, in a small project of its own.

const ROOT = resolve(import.meta.dirname, "..");

const OPEN = `### Intent

- [ ] [003 It's "new"](specs/003-new/) · bug

### Requirements

- [ ] [002 Second: first in line](specs/002-second/) · feature · waits for 003
- [ ] [001 First](specs/001-first/) · research

`;
const ROADMAP = `# Roadmap\n\n<!-- board: x -->\n\n${OPEN}<!-- /board -->\n\nText.\n\n<!-- finished -->\n\n- [x] Old\n`;

function project(t: TestContext) {
  const base = realpathSync(mkdtempSync(join(tmpdir(), "board-")));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const root = join(base, "project");
  for (const folder of ["_template", "001-first", "002-second", "003-new", "004-idea"])
    mkdirSync(join(root, "specs", folder), { recursive: true });
  writeFileSync(join(root, "specs/004-idea/requirements.md"), "# 004 An idea over SSH\n");
  for (const file of ["intent.md", "intent-bug.md", "requirements.md", "decisions.md"])
    writeFileSync(join(root, "specs/_template", file), "# NNN Title\n");
  cpSync(join(ROOT, "tools"), join(root, "tools"), { recursive: true });
  symlinkSync(join(ROOT, "node_modules"), join(root, "node_modules"));
  writeFileSync(join(root, "package.json"), '{"type":"module"}');
  writeFileSync(join(root, "ROADMAP.md"), ROADMAP);
  const git = (...args: string[]) =>
    execFileSync(
      "git",
      ["-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", ...args],
      {
        cwd: root,
        stdio: "pipe",
      },
    );
  git("init", "-q", "-b", "main");
  git("add", "specs", "tools", "ROADMAP.md", "package.json");
  git("commit", "-q", "-m", "x");
  const run = (tool: string, ...args: string[]) => {
    const { status, stdout, stderr } = spawnSync(process.execPath, [`tools/${tool}.ts`, ...args], {
      cwd: root,
      encoding: "utf8",
    });
    return { status, stdout, stderr };
  };
  const ok = (tool: string, ...args: string[]) => {
    const result = run(tool, ...args);
    assert.equal(result.status, 0, result.stderr + result.stdout);
    return result.stdout;
  };
  const roadmap = () => readFileSync(join(root, "ROADMAP.md"), "utf8");
  return { root, board: join(base, "private"), git, run, ok, roadmap };
}

test("D7, D4: a board made from the roadmap gives the same roadmap; a moved card shows up in it", (t) => {
  const { root, board, ok, roadmap } = project(t);
  assert.match(ok("board", board), /board with 3 cards/);
  assert.match(ok("backlog", "doctor"), /No duplicate IDs/);
  assert.match(ok("roadmap"), /up to date/);
  assert.equal(roadmap(), ROADMAP);

  ok("backlog", "task", "edit", "1", "-s", "AI review");
  assert.match(ok("roadmap"), /updated/);
  assert.match(roadmap(), /### AI review\n\n- \[ \] \[001 First\]/);

  writeFileSync(join(root, "specs/003-new/intent.md"), "- [x] Approved by the user\n");
  ok("backlog", "task", "edit", "3", "-s", "Done");
  assert.match(ok("roadmap"), /003 is finished; .*task archive 003/);
  assert.match(
    roadmap(),
    /<!-- finished -->\n\n- \[x\] \[003 It's "new"\]\(specs\/003-new\/\) \(\d{4}-\d\d-\d\d\)\n- \[x\] Old/,
  );
  assert.doesNotMatch(roadmap(), /waits for/);
});

test("D7: an existing board is not changed", (t) => {
  const { root, board, run, ok } = project(t);
  ok("board", board);
  const config = readFileSync(join(board, "backlog.config.yml"), "utf8");
  const again = run("board", join(root, "../other"));
  assert.equal(again.status, 1);
  assert.match(again.stderr, /already has a board/);
  assert.equal(existsSync(join(root, "../other")), false);

  rmSync(join(root, "board.local.json"));
  const same = run("board", board);
  assert.equal(same.status, 1);
  assert.match(same.stderr, /already has a board/);
  assert.equal(readFileSync(join(board, "backlog.config.yml"), "utf8"), config);
});

test("D4: without a board or without a spec folder the roadmap stays as it is", (t) => {
  const { root, board, run, ok, roadmap } = project(t);
  const none = run("roadmap");
  assert.equal(none.status, 1);
  assert.match(none.stderr, /npm run board/);
  assert.equal(run("board").status, 1);

  ok("board", board);
  ok("backlog", "task", "edit", "2", "-s", "Build");
  rmSync(join(root, "specs/001-first"), { recursive: true });
  const missing = run("roadmap");
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /card 001: there is no folder/);
  rmSync(board, { recursive: true });
  assert.match(run("roadmap").stderr, /no board in/);
  assert.equal(roadmap(), ROADMAP);
});

test("D11: a worktree uses the same board, and a taken card is refused there", (t) => {
  const { root, board, git, ok } = project(t);
  ok("board", board);
  const tree = join(root, "../tree");
  git("worktree", "add", "-q", tree, "-b", "build");
  symlinkSync(join(ROOT, "node_modules"), join(tree, "node_modules"));
  const there = (...args: string[]) =>
    spawnSync(process.execPath, ["tools/backlog.ts", "task", "edit", "2", ...args], { cwd: tree, encoding: "utf8" });
  assert.equal(there("-a", "@one").status, 0);
  const refused = there("-a", "@two");
  assert.equal(refused.status, 1);
  assert.match(refused.stdout + refused.stderr, /assigned to @one/);
  assert.match(ok("backlog", "task", "view", "2", "--plain"), /@one/);
});

test("D13: a new spec gets a card in Intent, an idea gets one when it is taken up", (t) => {
  const { board, run, ok, roadmap } = project(t);
  assert.match(ok("new-spec", "without-board"), /no card/);
  ok("board", board);
  assert.match(ok("new-spec", "fix-it", "bug"), /created specs\/006-fix-it\/[^]*card 006/);
  ok("new-card", "004", "improvement");
  ok("roadmap");
  assert.match(
    roadmap(),
    /003-new\/\) · bug\n- .*006 Fix it.* · bug\n- .*004 An idea over SSH.* · improvement\n\n### Req/,
  );

  const twice = run("new-card", "004");
  assert.equal(twice.status, 1);
  assert.match(twice.stderr, /004 already has a card.*task restore 004/);
  assert.match(run("new-card", "099").stderr, /no folder/);
  assert.match(run("new-card", "004", "idea").stderr, /the kind is/);
});

test("D7: a lost board is made again from the roadmap", (t) => {
  const { board, ok, roadmap } = project(t);
  ok("board", board);
  rmSync(board, { recursive: true });
  assert.match(ok("board", board), /board with 3 cards/);
  ok("roadmap");
  assert.equal(roadmap(), ROADMAP);
});

test("D1: a board inside the project is refused, and an error leaves nothing behind", (t) => {
  const { root, board, run } = project(t);
  for (const folder of [".", "docs/board"]) {
    const inside = run("board", folder);
    assert.equal(inside.status, 1);
    assert.match(inside.stderr, /outside of/);
  }
  unlinkSync(join(root, "node_modules"));
  assert.match(run("board", board).stderr, /Backlog.md: /);
  assert.deepEqual(readdirSync(board), []);
  assert.equal(existsSync(join(root, "board.local.json")), false);
});

test("D13: a number that has a card is not given out again, in no worktree", (t) => {
  const { root, board, git, ok } = project(t);
  ok("board", board);
  ok("new-spec", "here");
  const tree = join(root, "../tree");
  git("worktree", "add", "-q", tree, "-b", "build");
  symlinkSync(join(ROOT, "node_modules"), join(tree, "node_modules"));
  const there = spawnSync(process.execPath, ["tools/new-spec.ts", "there", "research"], {
    cwd: tree,
    encoding: "utf8",
  });
  assert.match(there.stdout, /created specs\/006-there\//);
});

test("D11: a worktree older than a spec still handles its card", (t) => {
  const { root, board, git, ok } = project(t);
  ok("board", board);
  const tree = join(root, "../tree");
  git("worktree", "add", "-q", tree, "-b", "build");
  symlinkSync(join(ROOT, "node_modules"), join(tree, "node_modules"));
  for (const name of ["005-later", "006-idea"]) {
    mkdirSync(join(root, "specs", name));
    writeFileSync(join(root, "specs", name, "requirements.md"), `# ${name.slice(0, 3)} Later\n`);
  }
  ok("new-card", "005");
  writeFileSync(join(root, "specs/005-later/intent.md"), "x");

  for (const [tool, ...args] of [["card-links"], ["roadmap"], ["new-card", "006"]]) {
    const there = spawnSync(process.execPath, [`tools/${tool}.ts`, ...args], { cwd: tree, encoding: "utf8" });
    assert.equal(there.status, 0, `${tool}: ${there.stderr}`);
  }
  assert.match(ok("backlog", "task", "view", "5", "--plain"), /005-later\/intent\.md/);
  assert.match(readFileSync(join(tree, "ROADMAP.md"), "utf8"), /\(specs\/005-later\/\)/);
});

test("a spec is written in the main folder: a worktree gets no card for a spec of its own", (t) => {
  const { root, board, git, ok } = project(t);
  ok("board", board);
  const tree = join(root, "../tree");
  git("worktree", "add", "-q", tree, "-b", "build");
  symlinkSync(join(ROOT, "node_modules"), join(tree, "node_modules"));
  const there = (tool: string, ...args: string[]) =>
    spawnSync(process.execPath, [`tools/${tool}.ts`, ...args], { cwd: tree, encoding: "utf8" });
  mkdirSync(join(tree, "specs/005-later"));
  writeFileSync(join(tree, "specs/005-later/requirements.md"), "# 005 Later\n");

  const refused = there("new-card", "005");
  assert.equal(refused.status, 1);
  assert.match(refused.stderr, /no folder specs\/005-… in the main folder/);
  assert.match(there("new-spec", "there").stdout, /card 005/);
  assert.equal(existsSync(join(root, "specs/005-there/intent.md")), true);
  assert.equal(existsSync(join(tree, "specs/005-there")), false);
});

test("a sub-card of a stage does not reach the roadmap or the links", (t) => {
  const { board, ok, roadmap } = project(t);
  ok("board", board);
  ok("backlog", "task", "create", "-p", "SPEC-001", "Stage 1");
  assert.match(ok("roadmap"), /up to date/);
  assert.equal(roadmap(), ROADMAP);
  ok("card-links");
  ok("card-links", "SPEC-001.01");
});

test("a faulty card does not stop the links of the others", (t) => {
  const { root, board, ok } = project(t);
  ok("board", board);
  ok("backlog", "task", "create", "Made in the browser, without a kind");
  writeFileSync(join(root, "specs/001-first/intent.md"), "x");
  ok("card-links", "SPEC-001");
  assert.match(ok("backlog", "task", "view", "1", "--plain"), /001-first\/intent\.md/);
});

test("a spec folder with another name in the worktree is named with both paths", (t) => {
  const { root, board, git, ok } = project(t);
  ok("board", board);
  const tree = join(root, "../tree");
  git("worktree", "add", "-q", tree, "-b", "build");
  symlinkSync(join(ROOT, "node_modules"), join(tree, "node_modules"));
  mkdirSync(join(tree, "specs/001-renamed"));
  const there = spawnSync(process.execPath, ["tools/roadmap.ts"], { cwd: tree, encoding: "utf8" });
  assert.equal(there.status, 1);
  assert.ok(there.stderr.includes(join(tree, "specs/001-renamed")), there.stderr);
  assert.ok(there.stderr.includes(join(root, "specs/001-first")), there.stderr);
});

test("a spec that has left the board without being finished is named", (t) => {
  const { board, ok } = project(t);
  ok("board", board);
  ok("backlog", "task", "archive", "1");
  assert.match(ok("roadmap"), /001 First is no longer on the board/);
});

test("a moved card links to the results of its finished steps", async (t) => {
  const { root, board, ok } = project(t);
  for (const file of ["intent.md", "requirements.md", "design.md", "manual-test.md", "review.md"])
    writeFileSync(join(root, "specs/001-first", file), "x");
  writeFileSync(join(root, "specs/001-first/decisions.md"), "x");
  ok("board", board);
  const links = (number: string) =>
    (
      JSON.parse(ok("backlog", "task", "view", number, "--json")) as { task: { references: string[] } }
    ).task.references.map((link) => link.replace("../project/specs/001-first/", ""));
  // the links are written shortly after the move
  const linksBecome = async (number: string, expected: string[]) => {
    for (let i = 0; i < 40 && links(number).join() !== expected.join(); i++) await sleep(100);
    assert.deepEqual(links(number), expected);
  };
  assert.deepEqual(links("1"), ["intent.md", "decisions.md"]);
  assert.deepEqual(links("2"), [], "no link to a file that is missing");

  ok("backlog", "task", "edit", "1", "-a", "@one", "--add-ref", "https://example.com");
  ok("backlog", "task", "edit", "1", "-s", "Design");
  await linksBecome("1", ["intent.md", "decisions.md", "requirements.md", "https://example.com"]);
  assert.match(ok("backlog", "task", "view", "1", "--plain"), /@one/);
  ok("backlog", "task", "edit", "1", "-s", "Build");
  await linksBecome("1", [
    "intent.md",
    "decisions.md",
    "requirements.md",
    "design.md",
    "manual-test.md",
    "https://example.com",
  ]);
  ok("backlog", "task", "edit", "1", "-s", "Code review");
  await linksBecome("1", [
    "intent.md",
    "decisions.md",
    "requirements.md",
    "design.md",
    "manual-test.md",
    "review.md",
    "https://example.com",
  ]);
  ok("backlog", "task", "edit", "1", "-s", "Intent");
  await linksBecome("1", ["intent.md", "decisions.md", "https://example.com"]);

  writeFileSync(join(root, "specs/002-second/intent.md"), "x");
  ok("card-links");
  assert.equal(links("2").length, 1, "without a number all cards are updated");
});

const TICKED = "# 003\n\n- [x] Approved by the user (2027-01-02)\n";

/** Moves a card and returns what the check says about it. */
function moving(t: TestContext) {
  const made = project(t);
  made.ok("board", made.board);
  const write = (name: string, text: string) => writeFileSync(join(made.root, "specs", name), text);
  const move = (id: string, to: string, ...more: string[]) =>
    made.run("backlog", "task", "edit", id, "-s", to, ...more);
  const column = (id: string) =>
    (JSON.parse(made.ok("backlog", "task", "view", id, "--json")) as { task: { status: string } }).task.status;
  return { ...made, write, move, column };
}

test("a card leaves Intent only with the tick and without an open question", (t) => {
  const { write, move, column } = moving(t);
  for (const [text, reason] of [
    ["# 003\n\n- [ ] Approved by the user\n", /not approved/],
    ["# 003\n", /not approved/],
    [`${TICKED}\n## Open questions\n\n- What if it is off?\n`, /open question/],
    [`${TICKED}\n> ? really\n`, /open question/],
  ] as const) {
    write("003-new/intent.md", text);
    const { status, stderr } = move("3", "Requirements");
    assert.equal(status, 1, text);
    assert.match(stderr, reason);
    assert.equal(column("3"), "Intent");
  }
  write("003-new/intent.md", `${TICKED}\n## Open questions\n\n## Effort\n\nsmall\n`);
  assert.equal(move("3", "Requirements").status, 0);
  assert.equal(column("3"), "Requirements");
});

test("an intent whose tick was taken away holds the card in a later column too; going back is free", (t) => {
  const { write, move, column } = moving(t);
  write("001-first/intent.md", "- [ ] Approved by the user\n");
  assert.equal(move("1", "Design").status, 1);
  assert.equal(column("1"), "Requirements");
  const back = move("1", "Intent");
  assert.equal(back.status, 0);
  assert.equal(back.stderr, "");
});

test("a file that is too long is reported when its step ends, and the card moves", (t) => {
  const { write, move, column } = moving(t);
  write("001-first/requirements.md", "x\n".repeat(151));
  write("001-first/design.md", "x\n".repeat(81));
  const first = move("1", "Design", "--notes", "State: x");
  assert.equal(first.status, 0);
  assert.match(first.stderr, /requirements\.md has 151 lines/);
  assert.doesNotMatch(first.stderr, /design\.md|handover/);
  assert.equal(column("1"), "Design");
  write("001-first/requirements.md", "x\n".repeat(150));
  const second = move("1", "E2E checks", "--notes", "State: y");
  assert.match(second.stderr, /design\.md has 81 lines/);
  assert.doesNotMatch(second.stderr, /requirements\.md/);
});

test("a number that is gone and a replaced decision that was not shortened are reported", (t) => {
  const { root, write, move, git } = moving(t);
  const old = "## D1 A\n\n_Replaced by D2: old._\n\n- **Decided:** a\n- **Because:** b\n";
  write("001-first/decisions.md", `${old}\n## D2 B\n\n- **Decided:** b\n\n## D3 C\n\n- **Decided:** c\n`);
  write("001-first/requirements.md", "- **E3** Yes\n- [ ] **AK1** one\n- [ ] **AK2** two\n");
  git("add", "specs");
  // as if committed before the card came into its column
  execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", "commit", "-q", "--no-gpg-sign", "-m", "y"], {
    cwd: root,
    env: { ...process.env, GIT_COMMITTER_DATE: "2020-01-01T00:00:00Z" },
  });
  assert.equal(move("1", "Design", "--notes", "State: x").stderr, "", "nothing changed since");

  write("001-first/requirements.md", "- [ ] **AK1** one, see AK2\n");
  const long = "## D2 B\n\n_Replaced by D4: too slow._\n\n- **Decided:** b\n- **Because:** c\n";
  write("001-first/decisions.md", `${old}\n${long}\n## D4 D\n\n- **Decided:** not as in D3, replaced by D4\n`);
  const { status, stderr } = move("1", "E2E checks", "--notes", "State: y");
  assert.equal(status, 0);
  assert.match(stderr, /requirements\.md: AK2 no longer there/, "E3 belongs to the intent");
  assert.match(stderr, /decisions\.md: D3 no longer there/);
  assert.match(stderr, /decisions\.md: D2 replaced, but longer/, "D1 was replaced in an earlier step");

  write("001-first/requirements.md", "- [ ] **AK1** one\n- [ ] **AK2** two\n");
  const short = "## D2 B\n\n_Replaced by D4: too slow._\n";
  write("001-first/decisions.md", `${old}\n${short}\n## D3 C\n\n- **Decided:** c\n\n## D4 D\n`);
  assert.equal(move("1", "Spec review", "--notes", "State: z").stderr, "");
});

test("a missing or old handover is reported, for a stage that of its spec", async (t) => {
  const { move, ok } = moving(t);
  assert.match(move("1", "Design").stderr, /handover/, "no notes at all");
  await sleep(1100);
  ok("backlog", "task", "edit", "1", "--notes", "State: x");
  await sleep(1100);
  assert.equal(move("1", "E2E checks").stderr, "");
  await sleep(1100);
  assert.match(move("1", "Spec review").stderr, /handover/, "the notes are from the step before");

  for (const title of ["One", "Two"]) ok("backlog", "task", "create", "-p", "SPEC-001", title);
  await sleep(1100);
  ok("backlog", "task", "edit", "1", "--notes", "State: one");
  await sleep(1100);
  assert.equal(move("1.1", "Done").stderr, "");
  await sleep(1100);
  assert.match(move("1.2", "Done").stderr, /handover on card SPEC-001/);
});
