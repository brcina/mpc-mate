/** The clips of a saved project file against what was sent; the difference as text. */
import { PPQ } from "../../src/model.ts";
import type { NoteInput } from "../../src/write.ts";
import { decodeXpj } from "../../src/xpj.ts";

export interface FoundNote {
  note: number;
  /** Pulses. */
  start: number;
  length: number;
  velocity: number;
}

export interface FoundClip {
  track: string;
  /** From 1; 0 is the arrangement. */
  scene: number;
  notes: FoundNote[];
}

interface Entry {
  key: string;
  value: {
    eventList?: {
      events?: { type: number; time: number; note?: { note: number; velocity: number; length: number } }[];
    };
  };
}

const byPosition = (a: FoundNote, b: FoundNote) => a.start - b.start || a.note - b.note;

function clip(e: Entry, scene: number): FoundClip {
  const notes = (e.value.eventList?.events ?? []).flatMap((ev) =>
    ev.type === 3 && ev.note
      ? [{ note: ev.note.note, start: ev.time, length: ev.note.length, velocity: Math.round(ev.note.velocity * 127) }]
      : [],
  );
  return { track: e.key, scene, notes: notes.sort(byPosition) };
}

/** Every clip of the scenes, also an empty one, and every clip of the arrangement that has notes. */
export function clipsOf(xpj: Uint8Array): FoundClip[] {
  const data = decodeXpj(xpj).data as {
    sharedClipMatrixData?: { clips?: Entry[] }[];
    sequences?: { value: { trackClipMaps?: Entry[][] } }[];
  };
  const scenes = (data.sharedClipMatrixData ?? []).flatMap((row, i) => (row.clips ?? []).map((e) => clip(e, i + 1)));
  const arrangement = (data.sequences ?? [])
    .flatMap((s) => (s.value.trackClipMaps?.[0] ?? []).map((e) => clip(e, 0)))
    .filter((c) => c.notes.length > 0);
  return [...scenes, ...arrangement];
}

export function expected(track: string, scene: number, notes: NoteInput[]): FoundClip {
  const found = notes.map((n) => ({
    note: n.note,
    start: Math.round(n.start * PPQ),
    length: Math.round(n.length * PPQ),
    velocity: n.velocity,
  }));
  return { track, scene, notes: found.sort(byPosition) };
}

const where = (c: FoundClip) => `${c.track}, ${c.scene === 0 ? "arrangement" : `scene ${c.scene}`}`;
const said = (n: FoundNote) => `pitch ${n.note} start ${n.start} length ${n.length} velocity ${n.velocity}`;

/** The first difference, or undefined if both are the same. */
export function difference(want: FoundClip[], got: FoundClip[]): string | undefined {
  const left = new Map(got.map((c) => [where(c), c]));
  for (const w of want) {
    const g = left.get(where(w));
    if (!g) return `${where(w)}: expected a clip with ${w.notes.length} notes, found none`;
    left.delete(where(w));
    if (g.notes.length !== w.notes.length)
      return `${where(w)}: expected ${w.notes.length} notes, found ${g.notes.length}`;
    for (const [i, a] of w.notes.entries()) {
      const b = g.notes[i]!;
      if (said(a) !== said(b)) return `${where(w)}, note ${i + 1}: expected ${said(a)}, found ${said(b)}`;
    }
  }
  const [extra] = left.values();
  return extra && `${where(extra)}: expected no clip, found one with ${extra.notes.length} notes`;
}
