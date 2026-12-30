/** After a crash of the app: what has to be read before the run, and what is fetched afterwards (065/E4). */
import { mkdirSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { transfer } from "../../src/device.ts";
import { FetchFailure } from "../../src/errors.ts";
import { describeError } from "../../src/messages.ts";
import { journalCursor, journalSince, listDumps, readSwitches, type Device } from "./device.ts";
import { SWITCHES } from "./ready.ts";

/** How long a minidump may take to be written. */
const DUMP_SECONDS = 20;

/** A part that could not be read holds why. */
type Read<T> = { value: T } | { why: string };

export interface Before {
  cursor: Read<string>;
  dumps: Read<string[]>;
  switches: Map<string, string>;
}

/** What went wrong, also for an SSH call. */
export const textOf = (err: unknown): string => {
  if (err instanceof FetchFailure) return describeError(err.error, "cli").message;
  return err instanceof Error ? err.message : String(err);
};

const attempt = <T>(run: () => Promise<T>): Promise<Read<T>> =>
  run().then(
    (value) => ({ value }),
    (err: unknown) => ({ why: textOf(err) }),
  );

/** Read before the safety copy: from here on the journal and the minidumps are new. */
export async function readBefore(d: Device, switches: Map<string, string>): Promise<Before> {
  return {
    cursor: await attempt(() => journalCursor(d)),
    dumps: await attempt(async () => (await listDumps(d)).map((f) => basename(f.path))),
    switches,
  };
}

/** The new `.dmp` files, once one of them is there twice with the same size. */
async function newDumps(d: Device, known: string[], wait: (ms: number) => Promise<void>): Promise<string[]> {
  let sizes = new Map<string, number>();
  for (let second = 0; second <= DUMP_SECONDS; second++) {
    // by name: the app moves an old one from `pending` to `completed`
    const now = (await listDumps(d)).filter((f) => !known.includes(basename(f.path)));
    if (now.some((f) => f.size > 0 && sizes.get(f.path) === f.size)) return now.map((f) => f.path);
    sizes = new Map(now.map((f) => [f.path, f.size]));
    await wait(1000);
  }
  throw new Error(`none appeared within ${DUMP_SECONDS} s`);
}

/** Writes journal and minidumps to `dir` and returns the lines of the report; every part may fail on its own. */
export async function crashReport(
  d: Device,
  before: Before,
  lastCall: string,
  dir: string,
  wait: (ms: number) => Promise<void>,
): Promise<string[]> {
  const lines = [`The app of the MPC crashed. Last call: ${lastCall}`];

  try {
    if ("why" in before.cursor) throw new Error(before.cursor.why);
    const journal = await journalSince(d, before.cursor.value);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "journal.txt"), journal);
    lines.push(`  ${join(dir, "journal.txt")}`);
  } catch (err) {
    lines.push(`  no journal: ${textOf(err)}`);
  }

  try {
    if ("why" in before.dumps) throw new Error(before.dumps.why);
    for (const path of await newDumps(d, before.dumps.value, wait)) {
      const dump = await transfer(d.run, d.config, path);
      mkdirSync(dir, { recursive: true });
      const file = join(dir, basename(path));
      writeFileSync(file, dump);
      lines.push(`  ${file} (contains memory of the app, do not share)`);
    }
  } catch (err) {
    lines.push(`  no minidump: ${textOf(err)}`);
  }

  try {
    const now = await readSwitches(d);
    const off = [...before.switches]
      .filter(([name, value]) => value === "1" && now.get(name) === "0")
      .map(([name]) => SWITCHES.find(([n]) => n === name)?.[1] ?? name);
    if (off.length)
      lines.push(`Switched off by the crash, please switch on again in Preferences > Enhancements: ${off.join(", ")}`);
  } catch (err) {
    lines.push(`Which enhancements are off now is not known: ${textOf(err)}`);
  }
  return lines;
}
