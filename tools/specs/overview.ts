/** The steps of a spec, one column of the board each. A card lies in the column of the step that comes next. */
export const COLUMNS = [
  "Intent",
  "Requirements",
  "AI requirements review",
  "Design",
  "E2E checks",
  "Build",
  "E2E",
  "AI review",
  "Code review",
  "Pull request",
  "Done",
];

export const KINDS = ["feature", "improvement", "bug", "research"];

/** One spec on the board. */
export type Card = {
  number: string;
  title: string;
  /** Folder name below `specs/`. */
  folder: string;
  column: string;
  kind: string;
  /** Numbers of the specs that have to be finished first. */
  waitsFor: string[];
};

const START = /^<!-- board: .*-->$/m;
const END = "<!-- /board -->";
const FINISHED = "<!-- finished -->";
const LINE =
  /^- \[ \] \[(\d{3}) ([^[\]]+)\]\(specs\/(\d{3}-[a-z0-9.-]+)\/\) · (\w+)(?: · waits for (\d{3}(?:, \d{3})*))?$/;

/** The open specs as Markdown: column by column, in the order of the cards. */
export function renderOverview(cards: Card[]): string {
  const open = cards.filter((card) => card.column !== "Done");
  const numbers = new Set(open.map((card) => card.number));
  return COLUMNS.flatMap((column) => {
    const lines = open.filter((card) => card.column === column).map((card) => renderLine(card, numbers));
    return lines.length > 0 ? [`### ${column}\n\n${lines.join("\n")}\n`] : [];
  }).join("\n");
}

function renderLine(card: Card, open: Set<string>): string {
  const waitsFor = card.waitsFor.filter((number) => open.has(number));
  const line = `- [ ] ${link(card)} · ${card.kind}${waitsFor.length > 0 ? ` · waits for ${waitsFor.join(", ")}` : ""}`;
  if (!LINE.test(line))
    throw new Error(`card ${card.number}: "${card.title}" cannot be written as a line of ROADMAP.md`);
  return line;
}

function link(card: Card): string {
  return `[${card.number} ${card.title}](specs/${card.folder}/)`;
}

/** Reads the cards back from the text of `ROADMAP.md`. */
export function parseOverview(roadmap: string): Card[] {
  const cards: Card[] = [];
  let column = "";
  for (const line of split(roadmap).open.split("\n")) {
    if (line.trim() === "") continue;
    if (line.startsWith("### ")) {
      column = line.slice(4);
      if (!COLUMNS.includes(column) || column === "Done") throw new Error(`ROADMAP.md: unknown column "${column}"`);
      continue;
    }
    const [, number, title, folder, kind, waitsFor] = LINE.exec(line) ?? [];
    if (!number || !title || !folder || !kind || !KINDS.includes(kind) || column === "" || !folder.startsWith(number))
      throw new Error(`ROADMAP.md: cannot read this line between the marks: ${line}`);
    if (cards.some((card) => card.number === number)) throw new Error(`ROADMAP.md: ${number} is listed twice`);
    cards.push({ number, title, folder, column, kind, waitsFor: waitsFor?.split(", ") ?? [] });
  }
  return cards;
}

/** `ROADMAP.md` with the current open specs, and with the cards in "Done" added to the finished ones. */
export function updateRoadmap(roadmap: string, cards: Card[], date: string): string {
  const { before, after } = split(roadmap);
  const [head, list, ...rest] = after.split(`${FINISHED}\n\n`);
  if (head === undefined || list === undefined || rest.length > 0)
    throw new Error(`ROADMAP.md: the mark ${FINISHED} is missing or there twice`);
  const finished = list.split("\n").filter((line) => line.startsWith("- [x] "));
  const added = cards
    .filter((card) => card.column === "Done" && !finished.some((line) => line.includes(`(specs/${card.folder}/)`)))
    .map((card) => `- [x] ${link(card)} (${date})\n`);
  const overview = renderOverview(cards);
  return `${before}\n\n${overview}${overview === "" ? "" : "\n"}${END}${head}${FINISHED}\n\n${added.join("")}${list}`;
}

function split(roadmap: string): { before: string; open: string; after: string } {
  const start = START.exec(roadmap);
  const from = start ? start.index + start[0].length : -1;
  const to = roadmap.indexOf(END);
  if (from < 0 || to < from) throw new Error(`ROADMAP.md: the marks <!-- board: … --> and ${END} are missing`);
  return { before: roadmap.slice(0, from), open: roadmap.slice(from, to), after: roadmap.slice(to + END.length) };
}
