/** Joins the two sources of the Lua API reference: one entry per name, with the sources that know it. */
import type { Api, Func, Table } from "./reference.ts";
import type { Access, Sdk, SdkFunction, SdkTable } from "./sdk.ts";

export type Source = "seen" | "program" | "SDK";

export interface JoinedFunc extends Func {
  sources: Source[];
  type?: string;
  access?: Access;
  /** The signature by each source, if arguments or types really differ. */
  differs?: { program: string; sdk: string };
}

export interface JoinedTable {
  functions: Record<string, JoinedFunc>;
  properties: Record<string, { sources: Source[]; type?: string; access?: Access }>;
  buttons?: string[];
}

export interface Joined {
  firmware: { program: string; seen: string; sdk: string };
  tables: Record<string, JoinedTable>;
  unseen: Api["unseen"];
}

/** `mpc.tracks` is above `mpc.tracks.normalTracks`, and that above `mpc.tracks.normalTracks[i]`. */
export const isAbove = (table: string, other: string) => other.startsWith(`${table}.`) || other.startsWith(`${table}[`);

/** The SDK says less than the program with these, so the program's type stays. */
const VAGUE = ["table", "data"];
const differ = (program?: string, sdk?: string) => !!program && !!sdk && program !== sdk && !VAGUE.includes(sdk);

const text = (params: { name: string | null; type?: string }[], returns?: string) =>
  `(${params.map((p) => (p.name ?? "?") + (p.type ? `: ${p.type}` : "")).join(", ")})` +
  (returns && returns !== "nothing" ? ` → ${returns}` : "");

/** Who knows a function that a script saw. */
function known(program: Func | undefined, sdk: SdkFunction | undefined): Source[] {
  const sources: Source[] = [];
  if (program) sources.push("seen");
  if (program && (program.params || program.property)) sources.push("program");
  if (sdk) sources.push("SDK");
  return sources;
}

function joinFunction(program: Func | undefined, sdk: SdkFunction | undefined, sources: Source[]): JoinedFunc {
  if (!sdk) return { ...program, sources };
  const { params: theirs, returns: theirReturns, ...rest } = sdk;
  const out: JoinedFunc = { ...rest, ...program, sources };
  if (!theirs) return out;
  const ours = program?.params;
  out.params = ours
    ? ours.map((p, i) => {
        const type = p.type ?? theirs[i]?.type;
        const name = p.name ?? theirs[i]?.name ?? null;
        return type ? { name, type } : { name };
      })
    : theirs;
  out.returns = program?.returns ?? theirReturns;
  if (
    ours &&
    (ours.length !== theirs.length ||
      ours.some((p, i) => differ(p.type, theirs[i]!.type)) ||
      differ(program.returns, theirReturns))
  )
    out.differs = { program: text(ours, program.returns), sdk: text(theirs, theirReturns) };
  return out;
}

function joinTable(program: Table | undefined, sdk: SdkTable | undefined): JoinedTable {
  const names = (a: object = {}, b: object = {}) => [...new Set([...Object.keys(a), ...Object.keys(b)])];
  const out: JoinedTable = { functions: {}, properties: {} };
  for (const name of names(program?.functions, sdk?.functions)) {
    const [ours, theirs] = [program?.functions[name], sdk?.functions[name]];
    out.functions[name] = joinFunction(ours, theirs, known(ours, theirs));
  }
  for (const name of names(program?.properties, sdk?.properties)) {
    const ours = program?.properties[name];
    const theirs = sdk?.properties[name];
    const sources: Source[] = [];
    if (ours) sources.push("seen");
    if (ours?.program) sources.push("program");
    if (theirs) sources.push("SDK");
    out.properties[name] = { ...theirs, sources };
  }
  const buttons = [...new Set([...(program?.buttons ?? []), ...(sdk?.buttons ?? [])])];
  if (buttons.length > 0) out.buttons = buttons;
  return out;
}

/** The names of all tables; a table only the SDK has stands behind its parent and what belongs to it. */
function tableNames(api: Api, sdk: Sdk): string[] {
  const names = Object.keys(api.tables);
  for (const name of Object.keys(sdk.tables)) {
    if (name in api.tables) continue;
    const parent = names.filter((n) => isAbove(n, name)).sort((a, b) => b.length - a.length)[0];
    const last = parent ? names.findLastIndex((n) => n === parent || isAbove(parent, n)) : names.length - 1;
    names.splice(last + 1, 0, name);
  }
  return names;
}

/** Whether the SDK's function can be the one the program registers: same number of arguments, no other names or types. */
const sameCall = (f: Func, s: SdkFunction) =>
  !!f.params &&
  f.params.length === s.params?.length &&
  f.params.every((p, i) => {
    const theirs = s.params![i]!;
    return (!p.name || p.name === theirs.name) && !differ(p.type, theirs.type);
  });

export function join(api: Api, sdk: Sdk): Joined {
  const tables: Joined["tables"] = {};
  for (const name of tableNames(api, sdk)) tables[name] = joinTable(api.tables[name], sdk.tables[name]);

  // What no script saw leaves that list if the SDK has it in a table of its own that the program does not know
  const unseen: Api["unseen"] = {};
  const own = Object.entries(sdk.tables).filter(([name]) => !(name in api.tables));
  for (const [owner, functions] of Object.entries(api.unseen)) {
    for (const [name, f] of Object.entries(functions)) {
      const found = own.filter(([, t]) => t.functions[name] && sameCall(f, t.functions[name]));
      if (found.length !== 1) (unseen[owner] ??= {})[name] = f;
      else {
        const [table, t] = found[0]!;
        tables[table]!.functions[name] = joinFunction(f, t.functions[name], ["program", "SDK"]);
      }
    }
  }
  return { firmware: { program: api.firmware, seen: api.seen, sdk: sdk.firmware }, tables, unseen };
}
