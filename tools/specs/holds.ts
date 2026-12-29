import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** One line per time a conversation took or gave back a card. */
export type Hold = { at: string; card: string; session: string; name: string; event: "take" | "give" };

function holdsFile(board: string): string {
  return join(board, "holds.jsonl");
}

export function addHold(board: string, hold: Omit<Hold, "at">): void {
  appendFileSync(holdsFile(board), `${JSON.stringify({ at: new Date().toISOString(), ...hold })}\n`);
}

function readHolds(board: string): Hold[] {
  const file = holdsFile(board);
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8")
    .split("\n")
    .flatMap((line) => {
      try {
        return [JSON.parse(line) as Hold];
      } catch {
        return []; // empty or half written
      }
    });
}

/** The cards whose last line is a take by this conversation. */
export function heldCards(board: string, session: string): Hold[] {
  const last = new Map<string, Hold>();
  for (const hold of readHolds(board)) last.set(hold.card, hold);
  return [...last.values()].filter((hold) => hold.event === "take" && hold.session === session);
}
