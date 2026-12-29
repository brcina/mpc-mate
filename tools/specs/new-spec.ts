import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { KINDS } from "./overview.ts";

/** Folder names below `specs/`, now and in the history of all branches: a deleted spec keeps its number. */
export function specNames(root: string): string[] {
  const history = execFileSync("git", ["log", "--all", "--no-renames", "--format=", "--name-only", "--", "specs"], {
    cwd: root,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  const committed = history.split("\n").map((path) => path.split("/")[1] ?? "");
  return [...readdirSync(join(root, "specs")), ...committed];
}

/** One above the highest number, so a gap is never filled. */
export function nextNumber(names: string[]): string {
  const numbers = names.map((name) => Number(/^(\d{3})-/.exec(name)?.[1] ?? 0));
  return String(Math.max(0, ...numbers) + 1).padStart(3, "0");
}

/** Creates `specs/NNN-title/` with `intent.md`, `requirements.md` and `decisions.md` from the template and returns the folder name. */
export function createSpec(root: string, title: string, kind = "feature", cards: string[] = []): string {
  if (!KINDS.includes(kind)) throw new Error(`"${kind}": the kind is ${KINDS.join(", ")}`);
  if (!/^[a-z0-9.]+(-[a-z0-9.]+)*$/.test(title) || /^\d{3}-/.test(title))
    throw new Error(`"${title}": use a short title like write-notes, lower case with hyphens, without the number`);
  const number = nextNumber([...specNames(root), ...cards.map((card) => `${card}-`)]);
  const folder = `${number}-${title}`;
  mkdirSync(join(root, "specs", folder));
  for (const file of ["intent.md", "requirements.md", "decisions.md"]) {
    const from = file === "intent.md" && kind === "bug" ? "intent-bug.md" : file;
    const template = readFileSync(join(root, "specs/_template", from), "utf8");
    writeFileSync(join(root, "specs", folder, file), template.replace("# NNN Title", `# ${number} ${heading(title)}`));
  }
  return folder;
}

/** `write-notes` as a title: `Write notes`. */
export function heading(title: string): string {
  const words = title.replaceAll("-", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}
