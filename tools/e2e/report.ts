/** The lines of the report (D7, D8). */

/** From this median on the MPC counts as slow (D7). */
export const SLOW_MS = 100;

export interface GroupResult {
  name: string;
  outcome: "ok" | "failed" | "not run";
  /** What was expected and what was found. */
  detail?: string;
  /** The project file of a failed group, on this computer. */
  file?: string;
  /** The project could not be saved after the failure: the file is the last one fetched before. */
  earlier?: boolean;
  /** The screen at the moment of the failure, or why there is none. */
  picture?: string;
  noPicture?: string;
}

export interface Times {
  ping?: number;
  state?: number;
  write8?: number;
  write256?: number;
  /** 256 notes in a clip of 128 beats (056). */
  write256Long?: number;
  write256LongAttempts?: number;
  /** 600 notes, a request of more than one message (056). */
  writeParts?: number;
  writePartsAttempts?: number;
  /** Each of the writes of 1024 notes in a row (056). */
  longWrites?: { slot: string; ms: number; attempts: number; done: boolean }[];
}

const ms = (n: number) => `${Math.round(n)} ms`;
const tries = (n = 0) => `${n} ${n === 1 ? "attempt" : "attempts"}`;

export function groupLine(g: GroupResult): string {
  const mark = { ok: "ok     ", failed: "FAILED ", "not run": "not run" }[g.outcome];
  const detail = g.detail === undefined ? "" : `: ${g.detail}`;
  return `${mark} ${g.name}${detail}${g.file ? ` (project file${g.earlier ? ", perhaps from before the failure" : ""}: ${g.file})` : ""}`;
}

export function timeLines(t: Times): string[] {
  const parts = [];
  if (t.ping !== undefined && t.state !== undefined) parts.push(`ping ${ms(t.ping)}, state ${ms(t.state)}`);
  if (t.write8 !== undefined)
    parts.push(`write 8 notes ${ms(t.write8)}${t.write256 === undefined ? "" : `, 256 notes ${ms(t.write256)}`}`);
  if (t.write256Long !== undefined)
    parts.push(`long clip with 256 notes ${ms(t.write256Long)}, ${tries(t.write256LongAttempts)}`);
  if (t.writeParts !== undefined) parts.push(`600 notes in parts ${ms(t.writeParts)}, ${tries(t.writePartsAttempts)}`);
  const lines = parts.length ? [parts.join(" · ")] : [];
  if (t.longWrites?.length) {
    // one line: each time in the order of the writes, the slot only for one that failed
    const each = t.longWrites.map((w) => {
      const attempts = w.attempts === 1 ? "" : ` (${tries(w.attempts)})`;
      return `${ms(w.ms)}${attempts}${w.done ? "" : ` FAILED (${w.slot})`}`;
    });
    lines.push(`long writes, 1 attempt unless said: ${each.join(", ")}`);
  }
  const slow = (["ping", "state"] as const).filter((k) => (t[k] ?? 0) >= SLOW_MS);
  if (slow.length)
    lines.push(
      `WARNING: the MPC answers slowly: ${slow.map((k) => `${k} ${ms(t[k]!)}`).join(", ")} (usual: below ${SLOW_MS} ms)`,
    );
  return lines;
}

/** A call as the reports name it: the first values take the places of `#`. */
export function withArgs(path: string, values: string[]): string {
  let filled = 0;
  const name = path.replace(/#/g, () => values[filled++] ?? "#");
  return `${name}(${values.slice(filled).join(", ")})`;
}

/** A request as the report of a crash names it: the call of the script interface, else the command. */
export function callName(request: string): string {
  const cmd = /\bcmd = "([^"]*)"/.exec(request)?.[1] ?? "?";
  const path = /\bpath = "([^"]*)"/.exec(request)?.[1];
  if (cmd !== "call" || path === undefined) return cmd;
  const args = /\bargs = \{([^{}]*)\}/.exec(request)?.[1]?.trim();
  const values = args ? args.split(/\s*,\s*/).map((a) => a.replace(/^\[\d+\]\s*=\s*/, "")) : [];
  return withArgs(path, values);
}

/** The pictures the assistant has to judge, and those of failures. */
export function pictureLines(
  taken: { file: string; question: string }[],
  groups: GroupResult[],
  end: { picture?: string; noPicture?: string },
): string[] {
  const lines = [];
  if (taken.length) {
    const width = Math.max(...taken.map((p) => p.file.length));
    lines.push("", `To be looked at: ${taken.length} ${taken.length === 1 ? "picture" : "pictures"}`);
    for (const p of taken) lines.push(`  ${p.file.padEnd(width)}  ${p.question}`);
  }
  for (const g of groups) {
    if (g.picture) lines.push(`Picture of the failure: ${g.picture}`);
    if (g.noPicture) lines.push(`No picture of the failure of ${g.name}: ${g.noPicture}`);
  }
  if (end.picture) lines.push(`Picture of the end: ${end.picture}`);
  if (end.noPicture) lines.push(`No picture of the end: ${end.noPicture}`);
  return lines;
}
