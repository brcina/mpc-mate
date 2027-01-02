import { execFileSync, spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { COLUMNS, KINDS, renderOverview, type Card } from "./overview.ts";

const BACKLOG = fileURLToPath(new URL("../../node_modules/backlog.md/cli.js", import.meta.url));

/** What `backlog task list --json` says about a card, as far as it is used here. */
type Task = {
  id: string;
  title: string;
  status: string;
  type: string | null;
  dependencies: string[];
  ordinal: number | null;
};

type Linked = { references: string[]; revision: string };

/** The files of a spec that a card links to, and from which column on: the results of the finished steps, intent and decisions always. */
const LINKED = [
  { from: "Intent", files: ["intent.md", "decisions.md"] },
  { from: "Design", files: ["requirements.md"] },
  { from: "E2E checks", files: ["design.md", "manual-test.md"] },
  { from: "Code review", files: ["review.md"] },
];

/** The main working folder, the same from every worktree. Specs are written there, on `develop`. */
export function mainFolder(root: string): string {
  const git = execFileSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], {
    cwd: root,
    encoding: "utf8",
  });
  return dirname(git.trim());
}

/** The file that says where the board lies; in the main working folder, so that all worktrees use the same board. */
function settingFile(root: string): string {
  return join(mainFolder(root), "board.local.json");
}

/** The folder of the board, or undefined if this project has none on this computer. */
export function findBoard(root: string): string | undefined {
  const file = settingFile(root);
  if (!existsSync(file)) return undefined;
  const { folder } = JSON.parse(readFileSync(file, "utf8")) as { folder?: unknown };
  if (typeof folder !== "string") throw new Error(`${file}: "folder" is missing`);
  if (!hasBoard(folder)) throw new Error(`no board in ${folder} (named in ${file})`);
  return folder;
}

export function boardFolder(root: string): string {
  const folder = findBoard(root);
  if (folder === undefined) throw new Error("this project has no board here yet: npm run board -- <folder>");
  return folder;
}

function hasBoard(folder: string): boolean {
  return existsSync(join(folder, "backlog.config.yml"));
}

/** The path of a spec: a worktree may be older than the spec, and a new spec may exist only in the worktree. */
export function specPath(root: string, number: string): string {
  const paths = [resolve(root), mainFolder(root)].flatMap((project) =>
    readdirSync(join(project, "specs"))
      .filter((name) => name.startsWith(`${number}-`))
      .map((name) => join(project, "specs", name)),
  );
  const [path] = paths;
  if (path === undefined) throw new Error(`card ${number}: there is no folder specs/${number}-…`);
  if (new Set(paths.map((p) => basename(p))).size > 1)
    throw new Error(`card ${number}: more than one folder has this number: ${paths.join(", ")}`);
  return path;
}

/** The folder below `specs/` of a spec number. */
function specFolder(root: string, number: string): string {
  return basename(specPath(root, number));
}

/** All cards, in the order of the board, or only the one with this number: then an error in another card does not matter. */
export function readCards(root: string, board: string, only?: string): Card[] {
  const { tasks } = JSON.parse(backlog(board, "task", "list", "--json")) as { tasks: Task[] };
  const position = (task: Task) => task.ordinal ?? Infinity;
  const specs = tasks.filter((task) => !isSubCard(task.id));
  const wanted = specs.filter((task) => only === undefined || specNumber(task.id) === only);
  const sorted = wanted.toSorted(
    (a, b) =>
      COLUMNS.indexOf(a.status) - COLUMNS.indexOf(b.status) ||
      (position(a) === position(b) ? 0 : position(a) - position(b)) ||
      a.id.localeCompare(b.id),
  );
  return sorted.map((task) => {
    const number = specNumber(task.id);
    if (!COLUMNS.includes(task.status)) throw new Error(`card ${number}: unknown column "${task.status}"`);
    if (task.type === null || !KINDS.includes(task.type))
      throw new Error(`card ${number}: the kind is missing (${KINDS.join(", ")})`);
    return {
      number,
      title: task.title,
      folder: specFolder(root, number),
      column: task.status,
      kind: task.type,
      waitsFor: task.dependencies.map(specNumber),
    };
  });
}

/** The card of a stage (`SPEC-051.01`): it belongs to the card of its spec and is not an entry of its own. */
function isSubCard(id: string): boolean {
  return /^SPEC-\d+\.\d+$/i.test(id);
}

export function specNumber(id: string): string {
  const digits = /^SPEC-(\d+)$/i.exec(id)?.[1];
  if (digits === undefined) throw new Error(`card ${id}: the number of a card has the form SPEC-062`);
  return digits.padStart(3, "0");
}

/** Makes a new board with these cards in `folder` and remembers where it is. */
export function createBoard(root: string, folder: string, cards: Card[]): void {
  const file = settingFile(root);
  const known = existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as { folder: string }).folder : undefined;
  if (known !== undefined && hasBoard(known)) throw new Error(`this project already has a board in ${known}`);
  if (existsSync(join(folder, "board"))) throw new Error(`${folder} already has a board, nothing was changed`);
  for (const project of [dirname(file), resolve(root)])
    if (!relative(project, folder).startsWith("..")) throw new Error(`the board has to lie outside of ${project}`);
  for (const card of cards) specFolder(root, card.number);

  mkdirSync(folder, { recursive: true });
  // made and checked aside, so that an error leaves no half board
  const aside = mkdtempSync(join(folder, ".board-"));
  try {
    const options = ["--defaults", "--no-git", "--no-agent-instructions", "--auto-open-browser", "false"];
    backlog(aside, "init", "mpc-mate", ...options, "--task-prefix", "spec", "--zero-padded-ids", "3", "--backlog-dir", "board");
    const config = join(aside, "backlog.config.yml");
    const lines = readFileSync(config, "utf8")
      .split("\n")
      .filter((line) => !/^(statuses|default_status|types):/.test(line) && line !== "");
    lines.push(
      `default_status: "${COLUMNS[0]}"`,
      `statuses: ${JSON.stringify(COLUMNS)}`,
      `types: ${JSON.stringify(KINDS)}`,
      // Backlog.md runs this whenever a card changes its column, also in the browser
      `onStatusChange: ${JSON.stringify(`node "${join(dirname(file), "tools/card-links.ts")}"`)}`,
    );
    writeFileSync(config, `${lines.join("\n")}\n`);
    cards.forEach((card, index) => writeCard(root, join(aside, "board"), folder, card, (index + 1) * 1000));
    if (renderOverview(readCards(root, aside)) !== renderOverview(cards))
      throw new Error("Backlog.md reads the new cards differently from how they were written; no board was made");
    for (const name of ["board", "backlog.config.yml"]) renameSync(join(aside, name), join(folder, name));
  } finally {
    rmSync(aside, { recursive: true, force: true });
  }
  writeFileSync(file, `${JSON.stringify({ folder })}\n`);
}

/** The numbers of all cards, also of those taken off the board. */
export function cardNumbers(board: string): string[] {
  return ["tasks", "completed", "archive/tasks"]
    .map((name) => join(board, "board", name))
    .flatMap((path) => (existsSync(path) ? readdirSync(path) : []))
    .flatMap((name) => /^spec-(\d+) /i.exec(name)?.[1] ?? []);
}

/** Puts a new card at the end of the first column. */
export function addCard(root: string, board: string, number: string, title: string, kind: string): void {
  if (!KINDS.includes(kind)) throw new Error(`"${kind}": the kind is ${KINDS.join(", ")}`);
  if (cardNumbers(board).includes(number))
    throw new Error(
      `${number} already has a card; if it was taken off the board: npm run backlog -- task restore ${number}`,
    );
  const { tasks } = JSON.parse(backlog(board, "task", "list", "--json")) as { tasks: Task[] };
  const last = Math.max(0, ...tasks.map((task) => task.ordinal ?? 0));
  const card = { number, title, folder: specFolder(root, number), column: "Intent", kind, waitsFor: [] };
  writeCard(root, join(board, "board"), board, card, last + 1000);
}

/** The files a card in this column links to, as paths from the board; only those that exist. */
function cardLinks(root: string, board: string, folder: string, column: string): string[] {
  const main = mainFolder(root);
  return LINKED.filter(({ from }) => COLUMNS.indexOf(from) <= COLUMNS.indexOf(column))
    .flatMap(({ files }) => files)
    .map((name) => join(main, "specs", folder, name))
    .filter((path) => existsSync(path))
    .map((path) => relative(resolve(board), path));
}

/** Gives a card, or all of them, the links that belong to its column. Links to anything else stay. */
export function updateLinks(root: string, board: string, id?: string): void {
  if (id !== undefined && isSubCard(id)) return;
  const specs = `${relative(resolve(board), join(mainFolder(root), "specs"))}/`;
  for (const card of readCards(root, board, id === undefined ? undefined : specNumber(id))) {
    const { task } = JSON.parse(backlog(board, "task", "view", card.number, "--json")) as { task: Linked };
    const others = task.references.filter((link) => !link.startsWith(`${specs}${card.folder}/`));
    const links = [...cardLinks(root, board, card.folder, card.column), ...others];
    if (links.join("\n") === task.references.join("\n")) continue;
    const change = links.length > 0 ? links.flatMap((link) => ["--ref", link]) : ["--clear-refs"];
    // refused if somebody has changed the card in the meantime
    backlog(board, "task", "edit", card.number, ...change, "--revision", task.revision);
  }
}

/** One card as Backlog.md describes it, also that of a stage. */
export function readTask(board: string, id: string) {
  const { task } = JSON.parse(backlog(board, "task", "view", id, "--json")) as {
    task: {
      id: string;
      status: string;
      path: string;
      createdAt: string;
      parentTaskId: string | null;
      subtasks: { id: string }[];
      implementationNotes: string | null;
      workflowHistory: { at: string }[];
    };
  };
  return task;
}

/** The name on a card, or undefined if nobody holds it. */
export function cardHolder(board: string, id: string): string | undefined {
  const { task } = JSON.parse(backlog(board, "task", "view", id, "--json")) as { task: { assignees: string[] } };
  return task.assignees[0];
}

/** Takes the name off a card; the column stays. */
export function releaseCard(board: string, id: string): void {
  const args = ["task", "edit", id, "--clear-assignees"];
  try {
    backlog(board, ...args);
  } catch (error) {
    // Backlog.md refuses first and names the code that confirms
    const code = /--take-over (\w+)/.exec((error as Error).message)?.[1];
    if (code === undefined) throw error;
    backlog(board, ...args, "--take-over", code);
  }
}

/** Backlog.md gives out numbers of its own, so a card with the number of its spec is written as a file. */
function writeCard(root: string, files: string, board: string, card: Card, ordinal: number): void {
  const text = [
    "---",
    `id: SPEC-${card.number}`,
    `title: '${card.title.replaceAll("'", "''")}'`,
    `status: ${card.column}`,
    "assignee: []",
    `created_date: '${new Date().toISOString().slice(0, 19)}Z'`,
    "labels: []",
    `dependencies: [${card.waitsFor.map((number) => `SPEC-${number}`).join(", ")}]`,
    `references: [${cardLinks(root, board, card.folder, card.column)
      .map((link) => `'${link.replaceAll("'", "''")}'`)
      .join(", ")}]`,
    `type: ${card.kind}`,
    `ordinal: ${ordinal}`,
    "---",
    "",
  ];
  const path = join(files, "tasks", `spec-${card.number} - ${card.folder.slice(4)}.md`);
  writeFileSync(path, text.join("\n"), { flag: "wx" });
}

function backlog(folder: string, ...args: string[]): string {
  const { status, stdout, stderr } = spawnSync(process.execPath, [BACKLOG, ...args], { cwd: folder, encoding: "utf8" });
  if (status !== 0)
    throw new Error(`Backlog.md: ${stderr.trim() || stdout.trim() || "could not be started (npm install?)"}`);
  return stdout;
}

/** Runs a command of Backlog.md on the board, in the terminal of the caller, and returns its exit code. */
export function runBacklog(board: string, args: string[]): number {
  const env = { ...process.env };
  // npm sets EDITOR to vi, which cannot be opened from the browser; without it the setting of the board counts
  if (args[0] === "browser") {
    delete env.EDITOR;
    delete env.VISUAL;
  }
  return spawnSync(process.execPath, [BACKLOG, ...args], { cwd: board, stdio: "inherit", env }).status ?? 1;
}
