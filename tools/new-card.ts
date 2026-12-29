/** Puts a card for an existing spec folder on the board, e.g. for an idea that is taken up now. */
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { addCard, boardFolder, mainFolder, specPath } from "./specs/board.ts";

const root = fileURLToPath(new URL("..", import.meta.url));

try {
  const [number, kind = "feature", ...rest] = process.argv.slice(2);
  if (number === undefined || !/^\d{3}$/.test(number) || rest.length > 0)
    throw new Error("usage: npm run new-card -- <number, e.g. 034> [feature|improvement|bug|research]");
  const main = mainFolder(root);
  if (!readdirSync(`${main}/specs`).some((name) => name.startsWith(`${number}-`)))
    throw new Error(`card ${number}: there is no folder specs/${number}-… in the main folder ${main}`);
  const text = readFileSync(`${specPath(main, number)}/requirements.md`, "utf8");
  const title = /^# \d{3} (.+)$/m.exec(text)?.[1];
  if (title === undefined) throw new Error(`the requirements.md of ${number} has no heading "# ${number} Title"`);
  addCard(main, boardFolder(main), number, title, kind);
  console.log(`card ${number} is in "Intent"`);
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
}
