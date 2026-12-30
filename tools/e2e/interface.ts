/** The pass over the script interface: look up every name, call the entries that only read, compare (065/E8). */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { MIN_NAMES, Mismatch, type PassResult } from "./groups.ts";
import { withArgs } from "./report.ts";
import type { Call, Sdk } from "./script.ts";

/** Names in one `kinds` of the script of the test. */
const BATCH = 60;

/** The result of an earlier pass, kept in the repo. */
export interface Kept {
  firmware: string;
  there: string[];
  missing: string[];
}

export interface PassOptions {
  /** Sends a command to the script of the test; the words of its answer, undefined without one. */
  command: (cmd: string, fields: Record<string, unknown>) => Promise<string | undefined>;
  sdk: Sdk;
  calls: Call[];
  /** Where the kept result lies; written only with `renew`. */
  file: string;
  renew: boolean;
}

/** Every function and property of the SDK, buttons written out and indexes 0. */
export function sdkNames(sdk: Sdk): string[] {
  return Object.entries(sdk.tables).flatMap(([name, table]) =>
    (table.buttons ?? [""]).flatMap((button) => {
      const at = name.replace("<button>", button).replace(/\[[ij]\]/g, "[0]");
      return [...Object.keys(table.functions), ...Object.keys(table.properties)].map((member) => `${at}.${member}`);
    }),
  );
}

async function lookUp(command: PassOptions["command"], names: string[]): Promise<Set<string>> {
  const there = new Set<string>();
  for (let i = 0; i < names.length; i += BATCH) {
    const paths = names.slice(i, i + BATCH);
    const words = await command("kinds", { paths });
    const letters = /^kinds ([a-z-]*)$/.exec(words ?? "")?.[1];
    if (letters?.length !== paths.length) throw new Mismatch(`the names could not be looked up (${words ?? "no answer"})`);
    paths.forEach((path, k) => {
      if (letters[k] !== "-") there.add(path);
    });
  }
  return there;
}

/** Calls every reading entry whose name is there, with the first value of each argument. */
async function read(o: PassOptions, there: Set<string>): Promise<{ errors: string[]; firmware: string }> {
  const errors: string[] = [];
  let firmware = "unknown";
  for (const { path, args = [], changes } of o.calls) {
    if (changes || !there.has(path.replaceAll("#", "0"))) continue;
    const first = args.map((a) => (Array.isArray(a) ? a[0]! : a.from));
    const words = await o.command("call", { path, args: first });
    const shown = withArgs(path, first.map(String));
    if (words === undefined) throw new Mismatch(`${shown}: no answer`);
    const ok = /^ok \w+:(.*)$/.exec(words);
    if (!ok) errors.push(`${shown}: ${decodeURIComponent(words.replace(/^error /, ""))}`);
    else if (path === "mpc.engine.Version") firmware = decodeURIComponent(ok[1]!);
  }
  return { errors, firmware };
}

/** What the report says beyond the line of the group. */
export async function runPass(o: PassOptions): Promise<{ result: PassResult; notes: string[] }> {
  const kept = existsSync(o.file) ? (JSON.parse(readFileSync(o.file, "utf8")) as Kept) : undefined;
  if (!kept && !o.renew)
    throw new Mismatch(`no kept result at ${o.file}: write it with npm run e2e -- --renew-interface`);
  const known = sdkNames(o.sdk);
  const names = [...new Set([...known, ...(kept?.there ?? []), ...(kept?.missing ?? [])])];
  const found = await lookUp(o.command, names);
  const { errors, firmware } = await read(o, found);

  const there = names.filter((n) => found.has(n)).sort();
  const gone = (kept?.there ?? []).filter((n) => !found.has(n));
  const before = new Set(kept?.there);
  const added = kept ? there.filter((n) => !before.has(n)) : [];
  const lost = known.filter((n) => !found.has(n) && !gone.includes(n));

  const notes = [`${lost.length} functions of the SDK are not on the MPC`];
  if (added.length) notes.push(`new since the kept result: ${added.join(", ")}`);
  const renewed = o.renew && errors.length === 0 && there.length >= MIN_NAMES;
  if (renewed) {
    const missing = known.filter((n) => !found.has(n)).sort();
    writeFileSync(o.file, `${JSON.stringify({ firmware, there, missing } satisfies Kept, null, 2)}\n`);
    if (gone.length) notes.push(`gone since the result before: ${gone.join(", ")}`);
    notes.push(`kept result renewed: ${there.length} names there, ${missing.length} missing`);
  } else if (o.renew) {
    const why = errors.length ? "a call gave an error" : `only ${there.length} names`;
    notes.push(`kept result not renewed: ${why}`);
  }

  return {
    result: { there, gone: renewed ? [] : gone, added, errors },
    notes: notes.map((n) => `Interface: ${n}`),
  };
}
