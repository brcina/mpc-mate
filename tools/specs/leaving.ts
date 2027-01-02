import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { mainFolder, readTask, specPath } from "./board.ts";
import { COLUMNS } from "./overview.ts";

/** The most lines a file should have, and the columns whose step writes it: then its length is looked at. */
const LENGTHS = [
  { file: "intent.md", lines: 40, writtenIn: ["Intent"] },
  { file: "requirements.md", lines: 150, writtenIn: ["Requirements", "E2E checks"] },
  { file: "design.md", lines: 80, writtenIn: ["Design", "E2E checks"] },
];

/** `## D5 …`, `- **D5 …`, `- [ ] **AK5** …`, `- **E5** …`: the place where a number is defined, not where it is mentioned. */
const DEFINITION = /^(?:##+ |[-*] (?:\[[ x]\] )?)\**((?:AK|E|D)\d+)\b/;

/** Which numbers a file defines; older specs have their decisions in the requirements. */
const NUMBERS = { "intent.md": /^E/, "requirements.md": /^(AK|D)/, "decisions.md": /^D/ };

const REPLACED = /(?:^|[\s_*])Replaced by D\d+/;

export type Findings = { blocked: string[]; notes: string[] };

/** What is not in order in the files of a spec when its card goes on to a later column. The content is not judged. */
export function checkLeaving(root: string, board: string, id: string, to: string, newNotes: boolean): Findings {
  const found: Findings = { blocked: [], notes: [] };
  const task = readTask(board, id);
  const target = COLUMNS.findIndex((column) => column.toLowerCase() === to.toLowerCase());
  const start = COLUMNS.indexOf(task.status);
  if (target <= start) return found;

  if (task.parentTaskId !== null) {
    if (COLUMNS[target] !== "Done") return found;
    const spec = readTask(board, task.parentTaskId);
    const others = spec.subtasks.filter((stage) => stage.id !== task.id).map((stage) => readTask(board, stage.id));
    const since = [spec, ...others.filter((stage) => stage.status === "Done")].map(lastMove).toSorted().at(-1) ?? "";
    if (!hasHandover(board, spec, since)) found.notes.push(`the handover on card ${spec.id} is missing or old`);
    return found;
  }

  const folder = specPath(root, id.padStart(3, "0"));
  const read = (name: string) => {
    const path = join(folder, name);
    return existsSync(path) ? readFileSync(path, "utf8") : undefined;
  };

  const intent = read("intent.md") ?? "";
  const unticked = /^- \[ \] Approved by the user/m.test(intent);
  const ticked = /^- \[x\] Approved by the user/im.test(intent);
  // specs from before 2026-12-29 have no box; they have left Intent long ago
  if (unticked || (task.status === "Intent" && !ticked)) found.blocked.push("intent.md is not approved by the user");
  if (hasOpenQuestion(intent)) found.blocked.push("intent.md still has an open question");

  const left = COLUMNS.slice(start, target);
  for (const { file, lines, writtenIn } of LENGTHS) {
    const count = read(file)?.trimEnd().split("\n").length ?? 0;
    if (count > lines && writtenIn.some((column) => left.includes(column)))
      found.notes.push(`${file} has ${count} lines, at most about ${lines}`);
  }

  for (const [file, own] of Object.entries(NUMBERS)) {
    const before = entries(committedBefore(root, join(folder, file), lastMove(task)) ?? "");
    const now = entries(read(file) ?? "");
    const lost = [...before.keys()].filter((number) => own.test(number) && !now.has(number));
    if (lost.length > 0) found.notes.push(`${file}: ${lost.join(", ")} no longer there`);
    if (file !== "decisions.md") continue;
    // one replaced in an earlier step stays: who replaced it knew the reason, this conversation does not
    const long = [...now].filter(([number, text]) => isLongReplaced(text) && !isReplaced(before.get(number) ?? []));
    if (long.length > 0)
      found.notes.push(`${file}: ${long.map(([number]) => number).join(", ")} replaced, but longer than one line`);
  }

  if (COLUMNS[target] !== "Done" && !newNotes && !hasHandover(board, task, lastMove(task)))
    found.notes.push("the handover (notes of the card) is missing or old");
  return found;
}

type Task = ReturnType<typeof readTask>;

function lastMove(task: Task): string {
  return task.workflowHistory.at(-1)?.at ?? task.createdAt;
}

/** Whether the card has notes and its content was changed since. Ticking a criterion counts as a change too. */
function hasHandover(board: string, task: Task, since: string): boolean {
  if (!task.implementationNotes?.trim()) return false;
  const changed = /^ {2}content: '([^']+)'/m.exec(readFileSync(join(board, task.path), "utf8"))?.[1];
  return changed !== undefined && Date.parse(changed) >= Date.parse(since);
}

function hasOpenQuestion(intent: string): boolean {
  const section = /^## Open questions[^\n]*\n([\s\S]*?)(?=^## |$(?![\s\S]))/m.exec(intent)?.[1] ?? "";
  return section.trim() !== "" || /^> \?/m.test(intent);
}

/** Every numbered entry with its lines, up to the next entry or heading. */
function entries(text: string): Map<string, string[]> {
  const found = new Map<string, string[]>();
  let current: string[] | undefined;
  for (const line of text.split("\n")) {
    const number = DEFINITION.exec(line)?.[1];
    if (number !== undefined) {
      current = [line];
      if (!found.has(number)) found.set(number, current);
    } else if (/^#/.test(line)) current = undefined;
    else if (line.trim() !== "") current?.push(line);
  }
  return found;
}

/** The mark stands at the end of the title or begins a line; in the middle of a sentence it speaks of another decision. */
function isReplaced(lines: string[]): boolean {
  return lines.some((line, index) => (index === 0 ? REPLACED.test(line) : /^[\s_*]*Replaced by D\d+/.test(line)));
}

function isLongReplaced(lines: string[]): boolean {
  return isReplaced(lines) && lines.length > 2;
}

/** The file as it was when the card came into its column; undefined if it did not exist yet. */
function committedBefore(root: string, path: string, time: string): string | undefined {
  const cwd = mainFolder(root);
  const name = relative(cwd, path);
  if (name.startsWith("..")) return undefined;
  const git = (...args: string[]) => execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const commit = git("log", "-1", "--format=%H", `--before=${time}`, "--", name).trim();
  if (commit === "") return undefined;
  try {
    return git("show", `${commit}:${name}`);
  } catch {
    return undefined; // deleted in that commit
  }
}
