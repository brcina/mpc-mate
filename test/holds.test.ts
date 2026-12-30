import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

// Runs the commands as a conversation and its hook do, with the real Backlog.md.

const ROOT = resolve(import.meta.dirname, "..");

function project(t: TestContext) {
  const base = realpathSync(mkdtempSync(join(tmpdir(), "holds-")));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const root = join(base, "project");
  const board = join(base, "private");
  mkdirSync(join(root, "specs/001-first"), { recursive: true });
  cpSync(join(ROOT, "tools"), join(root, "tools"), { recursive: true });
  symlinkSync(join(ROOT, "node_modules"), join(root, "node_modules"));
  writeFileSync(join(root, "package.json"), '{"type":"module"}');
  writeFileSync(
    join(root, "ROADMAP.md"),
    "<!-- board: x -->\n\n### Intent\n\n- [ ] [001 First](specs/001-first/) · bug\n\n<!-- /board -->\n\n<!-- finished -->\n",
  );
  execFileSync("git", ["init", "-q"], { cwd: root });
  const run = (tool: string, args: string[], session?: string, input?: object) => {
    const env = { ...process.env };
    delete env.CLAUDE_CODE_SESSION_ID;
    if (session !== undefined) env.CLAUDE_CODE_SESSION_ID = session;
    return spawnSync(process.execPath, [`tools/${tool}.ts`, ...args], {
      cwd: root,
      encoding: "utf8",
      env,
      input: input === undefined ? "" : JSON.stringify(input),
    });
  };
  assert.equal(run("board", [board]).status, 0);
  const backlog = (session: string, ...args: string[]) => run("backlog", args, session);
  const edit = (session: string | undefined, ...args: string[]) =>
    run("backlog", ["task", "edit", "1", ...args], session);
  const end = (session: string, more: object = {}) => {
    const result = run("give-back", [], undefined, { session_id: session, ...more });
    assert.equal(result.status, 0, result.stderr);
  };
  const card = () => {
    const { task } = JSON.parse(run("backlog", ["task", "view", "1", "--json"]).stdout) as {
      task: { assignees: string[]; status: string };
    };
    return [task.assignees.join(), task.status];
  };
  const holds = () =>
    existsSync(join(board, "holds.jsonl"))
      ? readFileSync(join(board, "holds.jsonl"), "utf8")
          .trim()
          .split("\n")
          .map((line) => {
            const { card: number, session, event } = JSON.parse(line) as Record<string, string>;
            return `${event} ${number} ${session}`;
          })
      : [];
  const script = (text: string) => {
    mkdirSync(join(board, "tools"), { recursive: true });
    writeFileSync(join(board, "tools/cost.py"), text);
  };
  return { edit, end, card, holds, backlog, script };
}

test("D4: taking and giving back are written down, a refused take is not", (t) => {
  const { edit, holds } = project(t);
  assert.equal(edit("a", "-a", "@claude").status, 0);
  assert.notEqual(edit("b", "-a", "@claude").status, 0);
  assert.deepEqual(holds(), ["take 001 a"]);
  const refused = edit("a", "--clear-assignees");
  const code = /--take-over (\w+)/.exec(refused.stdout + refused.stderr)?.[1] ?? "";
  assert.equal(edit("a", "--clear-assignees", "--take-over", code).status, 0);
  assert.deepEqual(holds(), ["take 001 a", "give 001 a"]);
});

test("D4: without a conversation no line is written; other edits write none", (t) => {
  const { edit, holds } = project(t);
  assert.equal(edit(undefined, "-a", "@me").status, 0);
  assert.equal(edit("a", "-s", "Design").status, 0);
  assert.deepEqual(holds(), []);
});

test("D10: the end of a conversation gives back its card only, the column stays", (t) => {
  const { edit, end, card, holds } = project(t);
  edit("a", "-a", "@claude", "-s", "Build");
  end("b");
  end("a", { agent_id: "x" });
  assert.deepEqual(card(), ["@claude", "Build"]);
  end("a");
  assert.deepEqual(card(), ["", "Build"]);
  assert.deepEqual(holds(), ["take 001 a", "give 001 a"]);
});

test("D10: a card released by hand and taken by another conversation stays held", (t) => {
  const { edit, end, card } = project(t);
  edit("a", "-a", "@claude");
  const refused = edit(undefined, "--clear-assignees");
  edit(
    undefined,
    "--clear-assignees",
    "--take-over",
    /--take-over (\w+)/.exec(refused.stdout + refused.stderr)?.[1] ?? "",
  );
  edit("b", "-a", "@claude");
  end("a");
  assert.equal(card()[0], "@claude");
});

test("D4: the value of an option is not taken for a card, and `tasks` counts like `task`", (t) => {
  const { backlog, holds } = project(t);
  assert.equal(backlog("a", "tasks", "edit", "--ordinal", "7", "--force", "1", "-a", "@claude").status, 0);
  assert.deepEqual(holds(), ["take 001 a"]);
});

test("D10: a card taken off the board is given back, and does not keep the others held", (t) => {
  const { backlog, end, holds } = project(t);
  backlog("a", "task", "edit", "1", "-a", "@claude");
  assert.equal(backlog("a", "task", "archive", "1").status, 0);
  assert.deepEqual(holds(), ["take 001 a", "give 001 a"]);
  end("a");
});

test("moving a card counts its step, if the folder of the board has a count", (t) => {
  const { edit, script } = project(t);
  assert.equal(edit(undefined, "-s", "Design").stdout.includes("counted"), false);
  script('import sys; print("counted", *sys.argv[1:])');
  assert.match(edit(undefined, "-s", "Build").stdout, /counted moved 001/);
  assert.equal(edit(undefined, "--comment", "x").stdout.includes("counted"), false);
  script("raise SystemExit(1)");
  assert.equal(edit(undefined, "--status", "Done").status, 0);
});
