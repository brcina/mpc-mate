/**
 * The second source of the Lua API reference: names, arguments and types from the reference page of the
 * official SDK. No description is taken over. What the reader does not understand is an error, never left out.
 */
import { isDeepStrictEqual } from "node:util";

/** The page holds something the reader does not understand. */
export class SdkError extends Error {}

export type Access = "read-only" | "read/write" | "unclear";

export interface SdkFunction {
  params?: { name: string; type?: string }[];
  returns?: string;
  /** Set for `GetX` and `SetX` that the page lists as accessors. */
  property?: string;
  type?: string;
  access?: Access;
}

export interface SdkTable {
  functions: Record<string, SdkFunction>;
  properties: Record<string, { type: string; access: Access }>;
  buttons?: string[];
}

export interface Sdk {
  firmware: string;
  tables: Record<string, SdkTable>;
}

const MEMBERS = "| Member | Kind | Type | Access |";
const FUNCTIONS = "| Function | Returns |";
/** Tables that list values, not members. */
const VALUES = ["| Area |", "| Argument |", "| Value |", "| Object |", "| Member | Values | Default |"];

const tableName = (s: string) =>
  s
    .replace("<deviceName>", "dev")
    .replaceAll("[column][row]", "[i][j]")
    .replace(/\[(index|row|column)\]/g, "[i]");

const code = (s: string) => [...s.matchAll(/`([^`]+)`/g)].map((m) => m[1]!);

const TYPES = /^(nothing|list of string|(integer|number|boolean|string|table|data)( or nil)?)$/;

/** A type in the words of api.json; `undefined` if the page says it names none. */
function typeName(s: string, fail: (what: string) => Error): string | undefined {
  const type = s.replace(/\s*\(\[.*?\]\(.*?\)\)/, "").trim();
  if (type === "*not specified*") return undefined;
  if (type === "—") return "nothing";
  if (type === "array of string" || type === "table of strings") return "list of string";
  if (!TYPES.test(type)) throw fail(`unknown type "${type}"`);
  return type;
}

function accessName(s: string): Access | undefined {
  if (s === "see note") return "unclear";
  if (s === "read/write") return s;
  // an accessor that points to another function for writing
  return s.startsWith("read-only") || s.startsWith("see `") ? "read-only" : undefined;
}

export function readSdk(markdown: string): Sdk {
  const firmware = /MPC (\d+(?:\.\d+)+) \(interface version/.exec(markdown)?.[1];
  if (!firmware) throw new SdkError("no MPC version on the page");
  const tables: Record<string, SdkTable> = {};
  const table = (name: string) => (tables[name] ??= { functions: {}, properties: {} });
  /** The tables that a member table below belongs to. */
  let section: string[] = [];
  let kind: "members" | "functions" | "values" | undefined;
  /** A member may be listed again, but not with another signature. */
  const add = <T>(into: Record<string, T>, name: string, member: T, fail: (what: string) => Error) => {
    if (name in into && !isDeepStrictEqual(into[name], member)) throw fail(`"${name}" is listed twice, differently`);
    into[name] = member;
  };

  for (const [i, line] of markdown.split("\n").entries()) {
    const fail = (what: string) => new SdkError(`line ${i + 1}: ${what}: ${line}`);
    if (line.startsWith("#")) {
      kind = undefined;
      const title = /^## ((?:`[^`]+`(?: \/ )?)+)$/.exec(line)?.[1];
      if (line.startsWith("## ") || line.startsWith("# ")) section = title ? code(title).map(tableName) : [];
      continue;
    }
    // "`normalTracks[index]` / `masterTracks[index]` … each have:": the tables below belong to these
    if (line.endsWith("each have:")) {
      section = code(line).map((short) => {
        const stem = short.replace(/\[.*/, "");
        const parent = section.find((name) => name.endsWith(`.${stem}`));
        if (!parent) throw fail("no table of this section has that name");
        return `${parent}[i]`;
      });
      continue;
    }
    if (line.includes("each have")) throw fail('unreadable "each have" line');
    if (line.includes("button names")) {
      const buttons = /^`(mpc\.\w+)` button names: (.+)$/.exec(line);
      if (!buttons) throw fail("unreadable list of buttons");
      table(`${buttons[1]}.<button>`).buttons = code(buttons[2]!);
      continue;
    }
    if (/^\s+\|/.test(line)) throw fail("indented table line");
    if (!line.startsWith("|")) {
      kind = undefined;
      continue;
    }
    if (!kind) {
      if (VALUES.some((head) => line.startsWith(head))) kind = "values";
      else if (line.startsWith(MEMBERS)) kind = "members";
      else if (line.startsWith(FUNCTIONS)) kind = "functions";
      else throw fail("unknown table");
      if (kind !== "values" && section.length === 0) throw fail("table without a heading that names it");
      continue;
    }
    if (kind === "values" || /^\|[ :|-]+$/.test(line)) continue;

    const cells = line
      .slice(1, -1)
      .split(/(?<!\\)\|/)
      .map((c) => c.trim());
    const names = /^`[^`]+`(, `[^`]+`)*$/.test(cells[0]!) ? code(cells[0]!) : [];
    if (names.length === 0 || cells.length < (kind === "functions" ? 2 : 4)) throw fail("unreadable row");
    for (const name of names) {
      const call = /^(\w+)(?:\((.*)\))?$/.exec(name);
      if (!call) throw fail("unreadable row");
      const [, id, args] = call;
      for (const target of section) {
        if (kind === "functions") {
          if (args === undefined) throw fail("unreadable row");
          const params = args
            ? args.split(",").map((a) => {
                const argument = /^\s*(\w+)\s*(?::([^:]+))?$/.exec(a);
                if (!argument) throw fail("unreadable argument");
                const [, n, type] = argument;
                return type ? { name: n!, type: typeName(type, fail) } : { name: n! };
              })
            : [];
          const returns = typeName(cells[1]!, fail);
          add(table(target).functions, id!, returns ? { params, returns } : { params }, fail);
          continue;
        }
        const [, rowKind, typeCell, accessCell] = cells;
        const type = typeName(typeCell!, fail);
        const access = accessName(accessCell!);
        if (!type || !access) throw fail(`unknown type or access, "${typeCell}", "${accessCell}"`);
        if (rowKind === "property") add(table(target).properties, id!, { type, access }, fail);
        else if (rowKind!.startsWith("accessor function"))
          add(table(target).functions, id!, { property: id!.replace(/^(Get|Set)/, ""), type, access }, fail);
        else throw fail(`unknown kind "${rowKind}"`);
      }
    }
  }

  for (const [name, t] of Object.entries(tables))
    if (name.endsWith(".<button>") && !t.buttons?.length) throw new SdkError(`no button names for ${name}`);

  // Both clip matrices have the same child; the page gives it a heading for one of them only
  const events = tables["mpc.clipMatrix.selectedClip.events"];
  if (events && tables["mpc.masterClipMatrix"])
    tables["mpc.masterClipMatrix.selectedClip.events"] ??= structuredClone(events);
  return { firmware, tables };
}

const members = (sdk: Sdk) =>
  new Map<string, unknown>(
    Object.entries(sdk.tables).flatMap(([table, t]) => [
      ...Object.entries({ ...t.functions, ...t.properties }).map(([name, m]) => [`${table}.${name}`, m] as const),
      ...(t.buttons ?? []).map((b) => [`${table}: button ${b}`, true] as const),
    ]),
  );

/** What a new page changes, one line per member. */
export function difference(before: Sdk, after: Sdk): string[] {
  const [old, now] = [members(before), members(after)];
  const lines = before.firmware === after.firmware ? [] : [`changed: firmware ${before.firmware} → ${after.firmware}`];
  for (const name of now.keys()) if (!old.has(name)) lines.push(`new: ${name}`);
  for (const [name, m] of now)
    if (old.has(name) && !isDeepStrictEqual(old.get(name), m)) lines.push(`changed: ${name}`);
  for (const name of old.keys()) if (!now.has(name)) lines.push(`gone: ${name}`);
  return lines;
}
