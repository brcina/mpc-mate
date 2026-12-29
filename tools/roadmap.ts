/** Writes the open specs of the board into ROADMAP.md. */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { boardFolder, readCards } from "./specs/board.ts";
import { parseOverview, updateRoadmap } from "./specs/overview.ts";

const root = fileURLToPath(new URL("..", import.meta.url));

try {
  const file = `${root}/ROADMAP.md`;
  const before = readFileSync(file, "utf8");
  const cards = readCards(root, boardFolder(root));
  const after = updateRoadmap(before, cards, new Date().toLocaleDateString("sv"));
  if (after !== before) writeFileSync(file, after);
  console.log(after === before ? "ROADMAP.md is up to date" : "ROADMAP.md updated");
  for (const { number, title, folder } of parseOverview(before))
    if (!parseOverview(after).some((c) => c.number === number) && !after.includes(`- [x] [${number} `))
      console.log(`${number} ${title} is no longer on the board and not finished either: specs/${folder}/`);
  for (const card of cards.filter((c) => c.column === "Done"))
    console.log(`${card.number} is finished; take it off the board: npm run backlog -- task archive ${card.number}`);
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
}
