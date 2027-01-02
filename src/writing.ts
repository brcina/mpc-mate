/** Which write runs in this process, and the refusals that follow from it for other commands. */
import { FetchFailure } from "./errors.ts";
import type { OpenPort } from "./midi.ts";

export interface RunningWrite {
  notes: number;
  since: Date;
  /** It may take longer than another command waits for the port. */
  long: boolean;
}

/** Keyed by the way to the port, so that one server has one list. */
const running = new WeakMap<OpenPort, Set<RunningWrite>>();

/** Notes a write as running; the returned function takes it off again. */
export function announce(open: OpenPort, write: RunningWrite): () => void {
  const writes = running.get(open) ?? new Set();
  running.set(open, writes);
  writes.add(write);
  return () => void writes.delete(write);
}

/** Throws while a write runs that stands against the command: a long one, or with `any` every one. */
export function refuseWhileWriting(open: OpenPort, which: "long" | "any"): void {
  const write = [...(running.get(open) ?? [])].find((w) => which === "any" || w.long);
  if (!write) return;
  const hm = [write.since.getHours(), write.since.getMinutes()].map((n) => String(n).padStart(2, "0")).join(":");
  throw new FetchFailure({ kind: "writing", running: `a write of ${write.notes} notes is running since about ${hm}` });
}
