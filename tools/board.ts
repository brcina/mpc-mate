/** Makes a new board from ROADMAP.md, in the folder given. */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createBoard } from "./specs/board.ts";
import { parseOverview } from "./specs/overview.ts";

const root = fileURLToPath(new URL("..", import.meta.url));

try {
  const [folder, ...rest] = process.argv.slice(2);
  if (folder === undefined || rest.length > 0) throw new Error("usage: npm run board -- <folder>");
  const cards = parseOverview(readFileSync(`${root}/ROADMAP.md`, "utf8"));
  createBoard(root, resolve(folder), cards);
  console.log(
    `board with ${cards.length} cards made in ${resolve(folder)}/backlog\nopen it: npm run backlog -- browser`,
  );
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
}
