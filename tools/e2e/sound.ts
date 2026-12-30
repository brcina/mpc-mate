/** Blocks of sound to level, starts, end and gaps (065/design, "Sound"). Only calculates. */
import type { Heard } from "./groups.ts";
import type { Recording } from "./screen.ts";

type Sound = Pick<Recording, "rate" | "channels" | "blocks">;

/** The level is measured per window. */
const WINDOW_S = 0.005;
/** Below this level it counts as silence. */
const SILENT_DB = -60;
/** A rise is a start too: over this level, so much above the loudest from 100 to 50 ms before. */
const RISE_FROM_DB = -30;
const RISE_DB = 20;
/** In windows: 100 ms, 50 ms and 300 ms. */
const QUIET = 20;
const RISE_GAP = 10;
const APART = 60;

const frames = (s: Sound, pcm: Buffer) => pcm.length / 2 / s.channels;

/** Seconds of the recording received so far. */
export function seconds(s: Sound): number {
  const first = s.blocks[0];
  const last = s.blocks.at(-1);
  return first && last ? (last.position - first.position + frames(s, last.pcm)) / s.rate : 0;
}

/** The peak of each window over all channels, in dBFS. */
function levels(s: Sound): number[] {
  const size = s.rate * WINDOW_S;
  const peaks: number[] = [];
  let frame = 0;
  for (const { pcm } of s.blocks)
    for (let f = 0; f < frames(s, pcm); f++, frame++) {
      const window = Math.floor(frame / size);
      let peak = peaks[window] ?? 0;
      for (let c = 0; c < s.channels; c++) peak = Math.max(peak, Math.abs(pcm.readInt16LE((f * s.channels + c) * 2)));
      peaks[window] = peak;
    }
  return peaks.map((p) => 20 * Math.log10(p / 32768));
}

/** Times are seconds from the first block; `gaps` are frames. */
export function measure(s: Sound): Heard {
  const db = levels(s);
  const starts: number[] = [];
  let quiet = QUIET;
  let last = -Infinity;
  let loud: number | undefined;
  let rising = false;
  for (const [i, level] of db.entries()) {
    const sounds = level >= SILENT_DB;
    const rises =
      i >= QUIET && level > RISE_FROM_DB && level - Math.max(...db.slice(i - QUIET, i - RISE_GAP)) >= RISE_DB;
    // a rise lasts some windows; only the one where it begins counts, so that a note too close gives no late start
    if (((sounds && quiet >= QUIET) || (rises && !rising)) && i - last >= APART) {
      starts.push(i * WINDOW_S);
      last = i;
    }
    rising = rises;
    quiet = sounds ? 0 : quiet + 1;
    if (sounds) loud = i;
  }
  let gaps = 0;
  let next: number | undefined;
  for (const b of s.blocks) {
    if (next !== undefined) gaps += Math.abs(b.position - next);
    next = b.position + frames(s, b.pcm);
  }
  return {
    sound: loud !== undefined,
    peak: db.reduce((a, b) => Math.max(a, b), -Infinity),
    starts,
    // an end only if silence follows it
    ...(loud !== undefined && db.length - loud - 1 >= QUIET ? { end: (loud + 1) * WINDOW_S } : {}),
    gaps,
  };
}
