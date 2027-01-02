import type { StateAnswer, NoCopy, NoState } from "./channel.ts";

/** `copy of Berlin from 14:32, 20 min ago`: what a refusal that rests on a copy names. */
export type CopyName = string;

/** Why a clip was not written or taken back. */
export type WriteRefusal =
  | { code: "readOnly" }
  | { code: "invalid"; problem: string }
  /** More notes than "maxNotes" of the config file `file`. */
  | { code: "tooMany"; notes: number; max: number; file: string }
  | { code: "trackUnknown"; track: string; known: string[] }
  | { code: "sceneUnknown"; scene: number; scenes: number }
  | { code: "occupied"; track: string; scene: number; free: number[]; ours: boolean }
  | { code: "trackType"; track: string; type?: string }
  | { code: "padsNeeded"; track: string; type: "Drum" | "CV"; copy?: CopyName }
  | { code: "noPads"; track: string; type: "Keygroup" | "Plugin" | "MIDI" | "CV"; copy?: CopyName }
  | { code: "sourceMissing"; track: string; scene: number }
  /** `write`: the ping before a write got no answer. */
  | { code: "state"; reason: NoCopy; write?: boolean }
  /** The request arrived changed or incomplete in every attempt. */
  | { code: "damaged" }
  /** The command was taken but not answered in time: it may have run. */
  | { code: "late"; takeBack?: boolean }
  | { code: "failed"; rolledBack: boolean; detail?: string }
  | { code: "takeBack"; why: "nothing" | "history" | "failed"; detail?: string };

export type FetchError =
  | { kind: "refused"; refusal: WriteRefusal }
  | { kind: "config"; file: string; problem: string }
  | { kind: "notFound"; name: string; similar: string[] }
  /** The open project gives no content without a copy; `name` is missing for a project that was never saved. */
  | {
      kind: "noCopy";
      reason: NoCopy;
      name?: string;
      /** What the script still said about the MPC. */ state?: StateAnswer;
    }
  | { kind: "noState"; reason: NoState | "read-only mode is on" }
  | { kind: "noCurrentProject" }
  | { kind: "openNotFound"; name: string }
  /** The USB cable is not plugged in: no MPC among the sound cards (035). */
  | { kind: "noCable" }
  /** A write of this process runs, so the command was not carried out. */
  | { kind: "writing"; running: string }
  | { kind: "noPermission" }
  | { kind: "portBusy"; pid?: number }
  /** The file that says who holds the port cannot be read, so the tool cannot tell whether the port is its own. */
  | { kind: "portUnreadable"; path: string; problem: string }
  | { kind: "requestTooLarge"; bytes: number; limit: number }
  | { kind: "offline"; host: string }
  | { kind: "hostKey"; host: string }
  | { kind: "hostKeyChanged"; host: string }
  | { kind: "loginRefused"; host: string }
  | { kind: "connectionRefused"; host: string }
  | { kind: "device"; stderr: string }
  | { kind: "fileNotFound"; path: string }
  | { kind: "invalidFile"; path: string; problem: string }
  | { kind: "local"; path: string; problem: string };

export class FetchFailure extends Error {
  readonly error: FetchError;
  constructor(error: FetchError) {
    super(error.kind);
    this.error = error;
  }
}

const LOCAL_PROBLEMS: Record<string, string> = {
  ENOENT: "not found",
  EACCES: "permission denied",
  EPERM: "permission denied",
  ENOSPC: "disk full",
  EDQUOT: "disk quota exceeded",
  ENOTDIR: "a part of the path is a file, not a folder",
  EISDIR: "is a folder, not a file",
  EROFS: "read-only file system",
};

/** A failed file operation on this computer (cache, local .xpj) as a `local` error; undefined for anything else. */
export function localError(err: unknown): FetchError | undefined {
  const e = err as NodeJS.ErrnoException;
  if (!(err instanceof Error) || typeof e.code !== "string" || typeof e.syscall !== "string") return undefined;
  return { kind: "local", path: e.path ?? "", problem: LOCAL_PROBLEMS[e.code] ?? e.code };
}
