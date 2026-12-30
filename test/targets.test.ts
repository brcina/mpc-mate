import { test } from "node:test";
import assert from "node:assert/strict";
import { FetchFailure } from "../src/errors.ts";
import { parseProject } from "../src/parse.ts";
import { attemptFor, type LastCopy } from "../src/targets.ts";
import type { NoteInput, WriteInput } from "../src/write.ts";
import { decodeXpj } from "../src/xpj.ts";
import { makeXpj } from "./helpers.ts";

const layer = { layersv: [{ sampleName: "Kick" }] };
/** A kit with a sound on A01, A02 and B01; pad A02 lies on the note of B01. */
const kit = (map?: Record<string, number>) => ({
  type: 0,
  drum: { instruments: Array.from({ length: 17 }, (_, i) => (i === 0 || i === 1 || i === 16 ? layer : {})) },
  ...(map && { padNoteMap: { noteForPad: map } }),
});
const cv = (drum: boolean) => ({
  type: 5,
  cv: { isDrumProgram: drum },
  padNoteMap: { noteForPad: { value0: 7, value1: 8 } },
});

const copyOf = (tracks: unknown[]): (() => LastCopy) => {
  const project = parseProject(decodeXpj(makeXpj({ tracks, sequences: [] })));
  return () => ({ name: "Berlin", when: "14:32, 20 min ago", project });
};
const copy = copyOf([
  { name: "Drums", program: kit({ value1: 52 }) },
  { name: "Modular", program: cv(true) },
  { name: "Melodic", program: cv(false) },
  { name: "Bass", program: { type: 3 } },
]);
const none = () => undefined;
const unread = () => assert.fail("the copy is not needed");

const pads = (track: string, ...names: string[]): WriteInput => ({
  track,
  scene: 1,
  beats: 8,
  notes: names.map((pad) => ({ pad, start: 0, length: 1, velocity: 90 })),
});
const numbers = (track: string): WriteInput => ({
  track,
  scene: 1,
  beats: 8,
  notes: [{ note: 60, start: 0, length: 1, velocity: 90 } as NoteInput],
});

const refusedWith = (fn: () => unknown) => {
  try {
    fn();
  } catch (err) {
    assert.ok(err instanceof FetchFailure && err.error.kind === "refused", String(err));
    return err.error.refusal;
  }
  return assert.fail("not refused");
};
const FROM = "copy of Berlin from 14:32, 20 min ago";

test("048: note numbers go to keygroup, plugin and MIDI first, without a look at the copy", () => {
  assert.deepEqual(attemptFor(undefined, numbers("Bass"), unread), {
    types: ["Keygroup", "Plugin", "MIDI"],
    numbers: [60],
  });
});

test("048: note numbers on a CV track depend on the copy, on a drum track they are refused", () => {
  assert.deepEqual(
    refusedWith(() => attemptFor("CV", numbers("Modular"), copy)),
    {
      code: "padsNeeded",
      track: "Modular",
      type: "CV",
      copy: FROM,
    },
  );
  assert.deepEqual(attemptFor("CV", numbers("Melodic"), copy), { types: ["CV"], numbers: [60] });
  assert.deepEqual(attemptFor("CV", numbers("Modular"), none), { types: ["CV"], numbers: [60] });
  assert.deepEqual(
    refusedWith(() => attemptFor("Drum", numbers("Drums"), unread)),
    {
      code: "padsNeeded",
      track: "Drums",
      type: "Drum",
    },
  );
});

test("048: pads go by the map of the copy, to a CV track of type Drum at once", () => {
  assert.deepEqual(attemptFor(undefined, pads("Drums", "A01", "A02"), copy), { types: ["Drum"], numbers: [36, 52] });
  assert.deepEqual(attemptFor(undefined, pads("Modular", "A01", "A03"), copy), { types: ["CV"], numbers: [7, 2] });
  assert.deepEqual(attemptFor("Drum", pads("Drums", "a1"), copy), { types: ["Drum"], numbers: [36] });
});

test("048: silent pads are named once each, in pad order; another pad with a sound on the note counts", () => {
  assert.equal(
    attemptFor("Drum", pads("Drums", "C01", "B09", "C01", "A01"), copy).remark,
    `No sound on pads B09, C01 (${FROM}).`,
  );
  assert.equal(attemptFor("Drum", pads("Drums", "A03"), copy).remark, `No sound on pad A03 (${FROM}).`);
  // A02 is mapped to 52, which is the note of B01
  assert.equal(attemptFor("Drum", pads("Drums", "B01", "A02"), copy).remark, undefined);
});

test("048: without the track in the copy the usual layout holds, also for F12, F13 and H16", () => {
  const all = ["A01", "F12", "F13", "H16"];
  assert.deepEqual(attemptFor("Drum", pads("Drums", ...all), none), {
    types: ["Drum"],
    numbers: [36, 127, 0, 35],
    remark: "The pads were not checked, there is no copy: the usual layout was used (A01 = note 36).",
  });
  assert.deepEqual(attemptFor("CV", pads("Modular", ...all), none), {
    types: ["CV"],
    numbers: [0, 91, 92, 127],
    remark:
      "The pads were not checked, there is no copy: the usual layout was used (A01 = note 0). The track may be Melodic.",
  });
  // there with another type, or not there
  for (const track of ["Bass", "New"])
    assert.equal(
      attemptFor("Drum", pads(track, "A01"), copy).remark,
      `The pads were not checked, ${track} is not a drum track in the last copy (Berlin from 14:32, 20 min ago): the usual layout was used (A01 = note 36).`,
    );
  assert.match(attemptFor("CV", pads("Drums", "A01"), copy).remark!, /Drums is not a CV track in the last copy/);
});

test("048: pads are refused where there are none", () => {
  assert.deepEqual(
    refusedWith(() => attemptFor("CV", pads("Melodic", "A01"), copy)),
    {
      code: "noPads",
      track: "Melodic",
      type: "CV",
      copy: FROM,
    },
  );
  for (const type of ["Keygroup", "Plugin", "MIDI"])
    assert.deepEqual(
      refusedWith(() => attemptFor(type, pads("Bass", "A01"), unread)),
      {
        code: "noPads",
        track: "Bass",
        type,
      },
    );
});

test("048: audio and unknown types are refused", () => {
  for (const type of ["Audio", "Clip"])
    for (const input of [numbers("X"), pads("X", "A01")])
      assert.deepEqual(
        refusedWith(() => attemptFor(type, input, unread)),
        { code: "trackType", track: "X", type },
      );
});
