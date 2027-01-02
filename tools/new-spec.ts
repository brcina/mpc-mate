/** Creates the next spec folder from the template and its card; without a title it only prints the next free number. */
import { fileURLToPath } from "node:url";
import { addCard, cardNumbers, findBoard, mainFolder } from "./specs/board.ts";
import { createSpec, heading, nextNumber, specNames } from "./specs/new-spec.ts";

// also from a worktree: a spec is written in the main folder, on `develop`
const root = mainFolder(fileURLToPath(new URL("..", import.meta.url)));
const [title, kind, ...rest] = process.argv.slice(2);

if (title === undefined) {
  console.log(nextNumber(specNames(root)));
} else {
  try {
    if (rest.length > 0) throw new Error("a title (words joined with hyphens) and optionally the kind");
    const board = findBoard(root);
    const folder = createSpec(root, title, kind, board === undefined ? [] : cardNumbers(board));
    console.log(`created specs/${folder}/ (intent.md, requirements.md, decisions.md)`);
    if (board === undefined) {
      console.log("no card: this project has no board here (npm run board -- <folder>)");
    } else {
      addCard(root, board, folder.slice(0, 3), heading(folder.slice(4)), kind ?? "feature");
      console.log(`card ${folder.slice(0, 3)} is in "Intent"`);
    }
  } catch (error) {
    console.error((error as Error).message);
    process.exitCode = 1;
  }
}
