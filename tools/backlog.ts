/** Passes a command to Backlog.md, on the one board of this project. */
import { fileURLToPath } from "node:url";
import { boardFolder, runBacklog } from "./specs/board.ts";

try {
  process.exitCode = runBacklog(boardFolder(fileURLToPath(new URL("..", import.meta.url))), process.argv.slice(2));
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
}
