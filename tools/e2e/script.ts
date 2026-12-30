/** Builds the script of the end-to-end test: the list of allowed calls (calls.json) goes into the source (065/D22). */
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { luaValue } from "../../src/channel.ts";
import { ScriptError } from "../../src/script.ts";
import { buildScript, type BuildResult } from "../script/build.ts";

/** The values one argument may have: a list, or all whole numbers of a range. */
export type CallArg = (string | number)[] | { from: number; to: number };

export interface Call {
  /** As `sdk.json` names it, an index written out or as `#`, which the first arguments fill. */
  path: string;
  args?: CallArg[];
  /** It changes something: only in the test project. */
  changes?: boolean;
  /** The first two arguments have to name a filled slot. */
  needs?: "clip";
  /** File or date of the try. */
  proven: string;
}

export interface Sdk {
  tables: Record<
    string,
    { functions: Record<string, unknown>; properties: Record<string, unknown>; buttons?: string[] }
  >;
}

/** The line of the source that the list replaces; without it the script refuses every call. */
const CALLS_LINE = /^local CALLS = \{\}.*$/m;

const bad = (path: string, why: string): never => {
  throw new ScriptError(`calls.json: ${path}: ${why}`);
};

/** A function is called, of a property the `.value` is read. */
function isFunction(path: string, sdk: Sdk): boolean {
  if (!/^[A-Za-z0-9.[\]#]+$/.test(path)) bad(path, "only letters, digits, dots, brackets and #");
  const dot = path.lastIndexOf(".");
  let index = 0;
  const table = sdk.tables[path.slice(0, dot).replace(/\[(\d+|#)\]/g, () => `[${"ij"[index++]}]`)];
  const name = path.slice(dot + 1);
  if (table && Object.hasOwn(table.functions, name)) return true;
  if (table && Object.hasOwn(table.properties, name)) return false;
  return bad(path, "not in sdk.json");
}

function argument(path: string, arg: CallArg): string {
  if (Array.isArray(arg)) {
    if (!arg.every((v) => typeof v === "string" || Number.isSafeInteger(v)))
      bad(path, "values are texts or whole numbers");
    return `{ ${arg.map(luaValue).join(", ")} }`;
  }
  if (!Number.isSafeInteger(arg.from) || !Number.isSafeInteger(arg.to) || arg.from > arg.to)
    bad(path, "a range goes from a whole number to one not below it");
  return `{ from = ${arg.from}, to = ${arg.to} }`;
}

/** The list as the table of the script. */
export function luaCalls(calls: Call[], sdk: Sdk): string {
  const seen = new Set<string>();
  const lines = calls.map((c) => {
    if (seen.has(c.path)) bad(c.path, "listed twice");
    seen.add(c.path);
    const args = c.args ?? [];
    if (c.path.split("#").length - 1 > args.length) bad(c.path, "fewer arguments than #");
    if (c.needs !== undefined && (c.needs !== "clip" || args.length < 2))
      bad(c.path, "needs only a clip, named by two arguments");
    const fields = [
      isFunction(c.path, sdk) ? "call = true" : "",
      c.changes ? "changes = true" : "",
      c.needs ? `needs = ${luaValue(c.needs)}` : "",
      `args = { ${args.map((a) => argument(c.path, a)).join(", ")} }`,
    ];
    return `  [${luaValue(c.path)}] = { ${fields.filter(Boolean).join(", ")} },`;
  });
  return `local CALLS = {\n${lines.join("\n")}\n}`;
}

const json = (file: string | URL) => JSON.parse(readFileSync(file, "utf8"));
export const readCalls = (): Call[] => json(new URL("calls.json", import.meta.url));
export const readSdk = (): Sdk => json(new URL("../../docs/lua-api/sdk.json", import.meta.url));

/** The filled source and the template next to it go to `<outDir>/source`, the built script to `outDir`. */
export function buildTestScript(o: { source: string; outDir: string; calls?: Call[] }): BuildResult {
  const lua = readFileSync(o.source, "utf8");
  if (!CALLS_LINE.test(lua)) throw new ScriptError(`${o.source}: no line \`local CALLS = {}\`.`);
  const list = luaCalls(o.calls ?? readCalls(), readSdk());
  const dir = join(o.outDir, "source");
  const source = join(dir, basename(o.source));
  const template = `${basename(o.source, ".lua")}.ini.in`;
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    source,
    lua.replace(CALLS_LINE, () => list),
  );
  copyFileSync(join(dirname(o.source), template), join(dir, template));
  return buildScript({ source, outDir: o.outDir });
}
