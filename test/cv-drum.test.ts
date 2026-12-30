import { test } from "node:test";
import assert from "node:assert/strict";
import { parseProject } from "../src/parse.ts";
import { pitchShift } from "../src/model.ts";
import { materialText, overviewText } from "../src/views.ts";
import { decodeXpj } from "../src/xpj.ts";
import { makeXpj } from "./helpers.ts";

const event = (time: number, note: number) => ({
  version: 2,
  time,
  type: 3,
  muted: false,
  note: { note, velocity: 0.8, length: 480, probability: 100, ratchet: 1 },
});
const clip = (key: string, notes: number[]) => ({
  key,
  value: {
    name: "Clip",
    startPulses: 0,
    endPulses: 3840,
    loop: false,
    eventList: { events: notes.map((n, i) => event(i * 960, n)) },
  },
});
const cv = (name: string, drum: boolean) => ({
  name,
  transposition: 2,
  program: { type: 5, name: "p", cv: { isDrumProgram: drum }, padNoteMap: { noteForPad: { value0: 7, value4: 7 } } },
});

const project = parseProject(
  decodeXpj(
    makeXpj({
      tracks: [cv("Modular", true), cv("Lead CV", false)],
      sequences: [],
      sharedClipMatrixData: [{ clips: [clip("Modular", [7, 1]), clip("Lead CV", [60])] }],
    }),
  ),
);
const text = (r: ReturnType<typeof overviewText>) => (assert.ok("text" in r, JSON.stringify(r)), r.text);

test("048/D12: the overview says of a CV track of type Drum that it is one", () => {
  const all = text(overviewText(project));
  assert.match(all, /^ {2}Modular · CV, type Drum$/m);
  assert.match(all, /^ {2}Lead CV · CV$/m);
  assert.doesNotMatch(all, /drum machine/);
});

test("048/D14: its clips are shown with pads by its map, without sounds; a Melodic one as before", () => {
  const all = text(materialText(project, { scene: 1 }));
  assert.match(all, /^ *A01 \/ A05 /m);
  assert.match(all, /^ *A02 /m);
  assert.doesNotMatch(all, /Pad sound|transpose \+2.*Modular/);
  assert.match(all, /C3/);
});

test("048/D17: it counts for transposition like a drum kit", () => {
  assert.deepEqual(pitchShift(project.tracks[0]!), { semitones: 0 });
  assert.equal(pitchShift(project.tracks[1]!).semitones, 2);
});

test("048: pads of a CV track of type Drum are not asked for: its sounds are outside the MPC", () => {
  const r = materialText(project, { scene: 1, tracks: ["Modular"], pads: ["A01"] });
  assert.match((r as { invalid: string }).invalid, /Modular is a CV track of type Drum: its sounds are outside the MPC/);
});
