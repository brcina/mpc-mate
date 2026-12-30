/** Passes a command to Backlog.md, on the one board of this project, and notes which conversation holds which card. */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { boardFolder, cardHolder, runBacklog, specNumber } from "./specs/board.ts";
import { addHold } from "./specs/holds.ts";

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
  const board = boardFolder(fileURLToPath(new URL("..", import.meta.url)));
  for (const card of movedCards(args)) count(board, card);
  process.exitCode = runBacklog(board, args);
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
