/** Links the cards to the results of their finished steps. Backlog.md runs this whenever a card is moved. */
import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { boardFolder, updateLinks } from "./specs/board.ts";

const ATTEMPTS = 20;
const moved = process.env.TASK_ID;
const card = process.argv[2];

if (moved !== undefined && card === undefined) {
  // Backlog.md locks the card until this command has ended, so the work is done right after it
  const file = fileURLToPath(import.meta.url);
  spawn(process.execPath, [file, moved], { detached: true, stdio: "ignore" }).unref();
} else {
  for (let attempt = 1; ; attempt++) {
    try {
      const root = fileURLToPath(new URL("..", import.meta.url));
      updateLinks(root, boardFolder(root), card);
      break;
    } catch (error) {
      if (card !== undefined && attempt < ATTEMPTS) {
        await sleep(250);
        continue;
      }
      console.error((error as Error).message);
      process.exitCode = 1;
      break;
    }
  }
}
