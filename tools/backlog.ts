/** Passes a command to Backlog.md, on the one board of this project, and notes which conversation holds which card. */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { boardFolder, cardHolder, runBacklog, specNumber } from "./specs/board.ts";
import { addHold } from "./specs/holds.ts";
import { checkLeaving } from "./specs/leaving.ts";

/** Whether the next argument belongs to this option. */
function takesValue(arg: string): boolean {
  return /^-[a-z]$/i.test(arg) || (/^--[^=]+$/.test(arg) && !/^--(clear-|no-|plain$|json$|help$|force$)/.test(arg));
}

function numbers(args: string[]): string[] {
  return args
    .filter((arg, index) => /^(spec-)?\d+$/i.test(arg) && !takesValue(args[index - 1] ?? ""))
    .map((id) => specNumber(`SPEC-${id.replace(/^spec-/i, "")}`));
}

/** The cards of a command that moves some to another column. */
function movedCards(args: string[]): string[] {
  const [group, command, ...rest] = args;
  if ((group !== "task" && group !== "tasks") || command !== "edit" || rest.includes("--help")) return [];
  return rest.some((arg) => /^(-s|--status)(=|$)/.test(arg)) ? numbers(rest) : [];
}

/** Looks at the files of every card that goes on, also of a stage. False if one of them may not go on yet. */
function check(root: string, board: string, args: string[]): boolean {
  const [group, command, ...rest] = args;
  if ((group !== "task" && group !== "tasks") || command !== "edit" || rest.includes("--help")) return true;
  const at = rest.findIndex((arg) => /^(-s|--status)(=|$)/.test(arg));
  const to = rest[at]?.includes("=") ? rest[at].replace(/^[^=]*=/, "") : rest[at + 1];
  if (at < 0 || to === undefined) return true;
  const ids = rest.filter((arg, i) => /^(spec-)?\d+(\.\d+)?$/i.test(arg) && !takesValue(rest[i - 1] ?? ""));
  const newNotes = rest.some((arg) => /^--(append-)?notes(=|$)/.test(arg));
  let free = true;
  for (const id of ids.map((arg) => arg.replace(/^spec-/i, ""))) {
    try {
      const { blocked, notes } = checkLeaving(root, board, id, to, newNotes);
      for (const text of notes) console.error(`card ${id}: ${text}. Put it right now, while the reasons are known.`);
      for (const text of blocked) console.error(`card ${id} stays where it is: ${text}`);
      if (blocked.length > 0) free = false;
    } catch (error) {
      console.error(`warning: card ${id}: its files were not checked: ${(error as Error).message}`);
    }
  }
  return free;
}

/** Counts what the step cost, before the card leaves its column. The count is private and may be missing. */
function count(board: string, card: string): void {
  const script = join(board, "tools/cost.py");
  if (existsSync(script)) spawnSync("python3", [script, "moved", card], { stdio: "inherit" });
}

/** The cards of a command that takes, gives back or removes some. */
function changedCards(args: string[]): string[] {
  const [group, command, ...rest] = args;
  if ((group !== "task" && group !== "tasks") || rest.includes("--help")) return [];
  const removes = command === "archive" || command === "complete";
  const assigns = command === "edit" && rest.some((arg) => /^(-a|--assignee|--clear-assignees$)/.test(arg));
  if (!removes && !assigns) return [];
  return numbers(rest);
}

/** Set by Claude Code; a person at the terminal has none and leaves no line. */
function note(board: string, card: string, session: string, removed: boolean): void {
  const holder = removed ? undefined : cardHolder(board, card);
  addHold(board, { card, session, name: holder ?? "", event: holder === undefined ? "give" : "take" });
}

try {
  const args = process.argv.slice(2);
  const root = fileURLToPath(new URL("..", import.meta.url));
  const board = boardFolder(root);
  if (check(root, board, args)) {
    for (const card of movedCards(args)) count(board, card);
    process.exitCode = runBacklog(board, args);
  } else process.exitCode = 1;
  const session = process.env.CLAUDE_CODE_SESSION_ID;
  if (process.exitCode === 0 && session)
    for (const card of changedCards(args)) {
      try {
        note(board, card, session, args[1] !== "edit");
      } catch (error) {
        console.error(`warning: card ${card}: who holds it was not written down: ${(error as Error).message}`);
      }
    }
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
}
