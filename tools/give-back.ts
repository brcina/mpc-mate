/** For the hook at the end of a conversation: gives back the cards this conversation still holds. */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { cardHolder, findBoard, releaseCard } from "./specs/board.ts";
import { addHold, heldCards } from "./specs/holds.ts";

try {
  const { session_id: session, agent_id: agent } = JSON.parse(readFileSync(0, "utf8")) as {
    session_id?: string;
    agent_id?: string;
  };
  const board = findBoard(fileURLToPath(new URL("..", import.meta.url)));
  if (board !== undefined && session !== undefined && agent === undefined)
    for (const { card, name } of heldCards(board, session)) {
      try {
        // released by hand, or held by somebody else by now
        if (cardHolder(board, card) !== name) continue;
        try {
          releaseCard(board, card);
        } catch (error) {
          // a card taken off the board cannot be edited and is held by nobody any more
          if (!/archived/i.test((error as Error).message)) throw error;
        }
        addHold(board, { card, session, name: "", event: "give" });
      } catch (error) {
        console.error(`card ${card}: ${(error as Error).message}`);
        process.exitCode = 1;
      }
    }
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
}
