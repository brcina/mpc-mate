/** Passes a command to Backlog.md, on the one board of this project, and notes which conversation holds which card. */
import { fileURLToPath } from "node:url";
import { boardFolder, cardHolder, runBacklog, specNumber } from "./specs/board.ts";
import { addHold } from "./specs/holds.ts";

/** Whether the next argument belongs to this option. */
function takesValue(arg: string): boolean {
  return /^-[a-z]$/i.test(arg) || (/^--[^=]+$/.test(arg) && !/^--(clear-|no-|plain$|json$|help$|force$)/.test(arg));
}

/** The cards of a command that takes, gives back or removes some. */
function changedCards(args: string[]): string[] {
  const [group, command, ...rest] = args;
  if ((group !== "task" && group !== "tasks") || rest.includes("--help")) return [];
  const removes = command === "archive" || command === "complete";
  const assigns = command === "edit" && rest.some((arg) => /^(-a|--assignee|--clear-assignees$)/.test(arg));
  if (!removes && !assigns) return [];
  return rest
    .filter((arg, index) => /^(spec-)?\d+$/i.test(arg) && !takesValue(rest[index - 1] ?? ""))
    .map((id) => specNumber(`SPEC-${id.replace(/^spec-/i, "")}`));
}

/** Set by Claude Code; a person at the terminal has none and leaves no line. */
function note(board: string, card: string, session: string, removed: boolean): void {
  const holder = removed ? undefined : cardHolder(board, card);
  addHold(board, { card, session, name: holder ?? "", event: holder === undefined ? "give" : "take" });
}

try {
  const args = process.argv.slice(2);
  const board = boardFolder(fileURLToPath(new URL("..", import.meta.url)));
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
