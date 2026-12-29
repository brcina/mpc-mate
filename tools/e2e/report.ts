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
}

export interface Times {
  ping?: number;
  state?: number;
  write8?: number;
  write256?: number;
}

const ms = (n: number) => `${Math.round(n)} ms`;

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
  const lines = parts.length ? [parts.join(" · ")] : [];
  const slow = (["ping", "state"] as const).filter((k) => (t[k] ?? 0) >= SLOW_MS);
  if (slow.length)
    lines.push(
      `WARNING: the MPC answers slowly: ${slow.map((k) => `${k} ${ms(t[k]!)}`).join(", ")} (usual: below ${SLOW_MS} ms)`,
    );
  return lines;
}
