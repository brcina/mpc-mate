/** Which note numbers go to which type of track, and what there is to say about the pads. Only calculates. */
import { FetchFailure, type CopyName, type WriteRefusal } from "./errors.ts";
import { MUSICAL_KINDS, padLabel, type Project, type Track } from "./model.ts";
import { parsePadLabel, usualNote } from "./pads.ts";
import type { WriteInput } from "./write.ts";

/** The types that hold notes, as the MPC names them. */
export const NOTE_TRACK_TYPES = ["Drum", "Keygroup", "Plugin", "MIDI", "CV"] as const;
export type NoteTrackType = (typeof NOTE_TRACK_TYPES)[number];

/** The copy of the open song that was read last. */
export interface LastCopy {
  name: string;
  /** Time and age as shown. */
  when: string;
  project: Project;
}

export interface Attempt {
  types: NoteTrackType[];
  /** Note number of each note of the request. */
  numbers: number[];
  /** What the answer says about pads. */
  remark?: string;
}

const KEYS: NoteTrackType[] = ["Keygroup", "Plugin", "MIDI"];

const refuse = (refusal: WriteRefusal) => new FetchFailure({ kind: "refused", refusal });

const named = (copy: LastCopy): CopyName => `copy of ${copy.name} from ${copy.when}`;

/** The first track of this name that carries music. */
const trackIn = (copy: LastCopy | undefined, name: string): Track | undefined =>
  copy?.project.tracks.find((t) => t.name === name && MUSICAL_KINDS.has(t.kind));

/**
 * `type`: what the script has named; undefined for the first request. `copy` is read only where the answer depends on
 * it. Throws the refusal.
 */
export function attemptFor(type: string | undefined, input: WriteInput, copy: () => LastCopy | undefined): Attempt {
  const { track } = input;
  const byPad = input.notes[0]!.pad !== undefined;
  const numbers = () => input.notes.map((n) => n.note!);
  if (type === undefined && !byPad) return { types: KEYS, numbers: numbers() };
  if (type !== undefined && !(NOTE_TRACK_TYPES as readonly string[]).includes(type))
    throw refuse({ code: "trackType", track, type });

  if (type === "Keygroup" || type === "Plugin" || type === "MIDI") {
    if (byPad) throw refuse({ code: "noPads", track, type });
    return { types: KEYS, numbers: numbers() };
  }
  if (type === "Drum" && !byPad) throw refuse({ code: "padsNeeded", track, type });

  const last = copy();
  const found = trackIn(last, track);
  const cv = type === "CV" || (type === undefined && found?.kind === "cv" && found.padNotes !== undefined);
  if (cv && found?.kind === "cv") {
    const drum = found.padNotes !== undefined;
    if (drum && !byPad) throw refuse({ code: "padsNeeded", track, type: "CV", copy: named(last!) });
    if (!drum && byPad) throw refuse({ code: "noPads", track, type: "CV", copy: named(last!) });
  }
  if (!byPad) return { types: ["CV"], numbers: numbers() };

  const kind = cv ? "cv" : "drum";
  const map = found?.kind === kind ? found.padNotes : undefined;
  const pads = input.notes.map((n) => parsePadLabel(n.pad!)!);
  const notes = pads.map((pad) => map?.[pad] ?? usualNote(kind, pad));
  const types: NoteTrackType[] = [cv ? "CV" : "Drum"];
  const remark = map ? silent(found!, pads, notes) : unchecked(kind, track, last);
  return { types, numbers: notes, ...(remark !== undefined && { remark: withCopy(remark, map, last) }) };
}

/** The pads of the request on a note that no pad with a sound has; a CV track has its sounds outside the MPC. */
function silent(found: Track, pads: number[], notes: number[]): string | undefined {
  if (found.kind !== "drum") return undefined;
  const sounding = new Set(found.pads.map((p) => p.note));
  const quiet = [...new Set(pads.filter((_, i) => !sounding.has(notes[i]!)))].sort((a, b) => a - b);
  if (quiet.length === 0) return undefined;
  return `No sound on pad${quiet.length === 1 ? "" : "s"} ${quiet.map(padLabel).join(", ")}`;
}

const withCopy = (remark: string, map: unknown, copy: LastCopy | undefined) =>
  map ? `${remark} (${named(copy!)}).` : remark;

function unchecked(kind: "drum" | "cv", track: string, copy: LastCopy | undefined): string {
  const why = copy
    ? `${track} is not a ${kind === "cv" ? "CV" : "drum"} track in the last copy (${copy.name} from ${copy.when})`
    : "there is no copy";
  const usual = `the usual layout was used (A01 = note ${usualNote(kind, 0)})`;
  return `The pads were not checked, ${why}: ${usual}.${kind === "cv" ? " The track may be Melodic." : ""}`;
}
