# 048 Design

How [requirements.md](requirements.md) is built. **Status:** ready 2026-12-30

## Chosen way

The script knows the type of the track, the tool knows the copy. So the tool says for which types its notes are meant, and the script writes only if the track is of
one of them. Otherwise it names the type, nothing has been written, and the tool answers with a refusal or asks once more with the notes for that type.

```mermaid
flowchart TB
  ask["write: pads or note numbers"] --> shape{"Request in order?"}
  shape -- no --> refused["refused and why"]
  shape -- pads --> copy["Read the last copy<br/>(this computer only)"]
  copy --> first["Request 1: notes and<br/>the types they are meant for"]
  shape -- "note numbers" --> first
  first --> type{"Track of one<br/>of these types?"}
  type -- yes --> write["Clip is written"]
  type -- "no, it is a …" --> other{"Do the notes fit<br/>this type too?"}
  other -- no --> refused
  other -- yes --> second["Request 2: notes<br/>for this type"]
  second --> write
  write --> answer["Written: … and what is<br/>to say about the pads"]

  classDef ai fill:#3b82f6,stroke:#1e3a8a,color:#fff
  classDef device fill:#22c55e,stroke:#14532d,color:#000
  classDef side fill:#9ca3af,stroke:#374151,color:#000
  class ask,shape,copy,first,other,second,answer ai
  class type,write device
  class refused side
```

**Why this way is clean:**

- The type is checked at the moment of writing, by the one who knows it. No type is guessed from the copy and then trusted (D15).
- Pads, maps and texts stay in the tool, in one pure function that is tested without an MPC. The script gets no pad logic.
- A second request is safe: it follows only on a refusal, after which nothing has been written (008/D17 stays: a request without an answer is never repeated).
- Usually it is one request. Two are needed only if the last copy does not say what the track is.

**Considered:**

- Asking for the type first, then writing: always two requests, and the type can change in between, so the script would have to check anyway.
- Sending the pads and the map to the script: more Lua, and the rules for the map would lie in two places.
- Raising the protocol to 5: the script on the MPC would then refuse even the safety copy that `npm run e2e` takes before it installs the new one. An old script is
  noticed without that (see "Errors").

## Modules

| File                                    | Change                                                                                                                                |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `src/mpc/mpcmate.lua`                   | `write_clip`: `types` in the request; source of a copy: every type that holds notes                                                   |
| `src/targets.ts`                        | new: which notes go to which type, with remarks and refusals. Only calculates                                                         |
| `src/write.ts`                          | `NoteInput` with `pad` or `note`; `checkShape` refuses mixed ones and unknown pads; one or two requests; remarks behind the answer    |
| `src/copy.ts`                           | `ScriptCopy` gets `name`; `newestScriptCopy(root)`                                                                                    |
| `src/current.ts`                        | `lastCopy(deps)`: the newest copy, parsed, with name and time                                                                         |
| `src/source.ts`                         | writes `name` with the copy                                                                                                           |
| `src/raw.ts`, `parse.ts`, `model.ts`    | `Track.padNotes`: the note of each of the 128 pads, on a drum track and a CV track of type Drum; `isDrumTrack` is true for the latter |
| `src/pads.ts`                           | `usualNote(kind, pad)`; `rowLabels` of a CV track of type Drum: only the pads                                                         |
| `src/render.ts`, `src/views.ts`         | the CV track of type Drum in the overview and in the grid; `pads` refuses it with a text of its own                                   |
| `src/errors.ts`, `messages.ts`          | refusals `padsNeeded` and `noPads`; `trackType` with new text                                                                         |
| `src/mcp.ts`, `cli.ts`, `docs/usage.md` | texts; `docs/assistant-interface.md` is generated from them                                                                           |
| `docs/architecture.md`                  | the diagram "Writing a clip"; `docs/xpj-format.md`: CV, keygroup and MIDI tracks seen, `cv.isDrumProgram`                             |

End-to-end test: `tools/e2e/groups.ts`, `compare.ts`, `run.ts`, `mpce2e.lua`, `test/fixtures/mpc-mate-test.xpj`, `test/e2e-mpc.ts`.

## Interfaces and data

### Request to the script

One field more: `types = { "Keygroup", "Plugin", "MIDI" }`, the names as the MPC gives them. The answers stay as they are.

- Target: its type has to be in `types` and in the table of the script `Drum, Keygroup, Plugin, MIDI, CV`. Otherwise `refused track-type track=… type=…`, as today.
- Source of a copy: its type has to be in the table of the script.
- Without `types`, `{ "Plugin" }` holds: a tool from before this spec works as it did.
- The order of the checks does not change: state, shape, track, scene, type of the target, source, slot.

### Notes for a type (`targets.ts`)

```ts
type NoteTrackType = "Drum" | "Keygroup" | "Plugin" | "MIDI" | "CV";
interface Attempt {
  types: NoteTrackType[]; // for the script
  numbers: number[]; // note number of each note of the request
  remark?: string; // what the answer says about pads
}
/** `type`: what the script has named; undefined for the first request. Throws the refusal. */
function attemptFor(type: string | undefined, input: WriteInput, copy: () => LastCopy | undefined): Attempt;
```

"In the copy" means: the first track with this name that carries music has the same type there (D15). For CV the copy also says Drum or Melodic.

| Given   | Type named by the script  | In the copy    | Result                                                     |
| ------- | ------------------------- | -------------- | ---------------------------------------------------------- |
| numbers | none yet                  | not read       | `Keygroup, Plugin, MIDI`                                   |
| numbers | `CV`                      | CV, Drum       | refused: takes pads, with song and age                     |
| numbers | `CV`                      | Melodic or not | `CV`                                                       |
| numbers | `Drum`                    | not read       | refused: takes pads                                        |
| pads    | none yet                  | CV, Drum       | as for `CV`                                                |
| pads    | none yet                  | anything else  | as for `Drum`                                              |
| pads    | `Drum`                    | drum track     | `Drum`, map of the copy, remark on silent pads             |
| pads    | `Drum`                    | not            | `Drum`, usual layout from 36, remark "not checked"         |
| pads    | `CV`                      | CV, Drum       | `CV`, map of the copy, no remark                           |
| pads    | `CV`                      | CV, Melodic    | refused: takes note numbers, with song and age             |
| pads    | `CV`                      | not            | `CV`, usual layout from 0, remark "not checked, may be …"  |
| pads    | `Keygroup, Plugin, MIDI`  | not read       | refused: has no pads                                       |
| any     | `Audio` or something else | not read       | refused: holds recordings, or: this type is not written to |

- Note numbers need the copy only on a CV track, so a melody is written exactly as fast as today. For pads, reading and parsing the copy took 20 to 60 ms on the laptop.
- Usual layout: drum `(36 + pad) % 128`, CV `pad`. A pad missing in the map of the copy gets the usual note.
- A pad is silent if no pad with a sound (`Track.pads`) lies on its note. So another pad with the same note counts.
- `writeClip` keeps the port for both requests. A track type refused in the second one as well (somebody changed the track in between) is told as it is; there is no third.

### The last copy (`copy.ts`, `current.ts`)

- `newestScriptCopy` looks through `copies/*/copy.json` and takes the one written last, by the time of the file on this computer. The clock of the MPC does not matter, and the
  copy written last is also the one read last: a kept copy is used again only while no other project has been opened (`currentMtime`). Songs read by name lie elsewhere (D13).
- Time and age in the texts come from the same file time, by the clock of this computer.
- `copy.json` gets `name`, `unsaved project` for a song never saved. A copy from before this spec has none and counts as no copy, until the song is read again.
- If the newest copy cannot be read, that is "no copy" and never an older one: that could be another song.

### Texts

```text
Written: … Selection put back. No sound on pads B09, C01 (copy of Berlin from 14:32, 20 min ago).
Written: … Selection put back. The pads were not checked, there is no copy: the usual layout was used (A01 = note 36).
Written: … Selection put back. The pads were not checked, Drums is not a drum track in the last copy (Berlin from 14:32, 20 min ago): the usual layout was used (A01 = note 36).
Written: … Selection put back. The pads were not checked, there is no copy: the usual layout was used (A01 = note 0). The track may be Melodic.
Not written: Drums is a drum track, it takes pads (A01 to H16), not note numbers.
Not written: Modular is a CV track of type Drum (copy of Berlin from 14:32, 20 min ago), it takes pads (A01 to H16), not note numbers.
Not written: Modular is a CV track of type Melodic (copy of Berlin from 14:32, 20 min ago), it has no pads: give note numbers.
Not written: Bass is a keygroup track, it has no pads: give note numbers.
Not written: Vocals is an audio track, it holds recordings, not notes.
Not written: X is a track of type Clip, which this tool does not write to.
Not written: note 3: there is no pad "I01" (A01 to H16). Nothing on the MPC was changed.
Not written: pads and note numbers are mixed: give one or the other. Nothing on the MPC was changed.
```

Silent pads are named once each, in pad order.

**For the assistant:**

- `write_clip`: works on drum, keygroup, plugin, MIDI and CV tracks, not on audio. Notes with `pad` on drum kits and CV tracks of type Drum, with `note` on all others, drum plugins included.
- Instructions: before suggesting a beat, look up in the song which sound lies on which pad, suggest it by pad and sound (`A01 Kick`), never by note number; pass on what the
  answer says about pads.
- `note` and `pad` are both optional in the schema of the tool. "Exactly one of them" is checked by `checkShape`, so that the assistant and the CLI get the same text.

### Reading a CV track of type Drum (D12, D14)

- `program.type` 5 with `program.cv.isDrumProgram` true; the map is `program.padNoteMap.noteForPad`, as on a drum track.
- Overview, every drum kit with sounds: a second line `Pads: A01 Kick, A02 Snare, …` (`padList`), so the sounds are seen without any clip.
- Overview: `CV, type Drum`; a Melodic one stays `CV`. Its clips are shown in the drum grid, rows `A01`, or `A01 / A05` if both have the same note. No block "Pad sound".
- As `isDrumTrack` it no longer counts for key and transposition, like a drum kit (D17).

## Errors

| What happens                                                               | Result                                                              |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| The script refuses a type that was in `types` or a source that holds notes | "script is outdated": only a script from before this spec does that |
| Copy missing, damaged or without `name`                                    | written with the usual layout, "there is no copy"                   |
| Track missing in the copy or there with another type                       | written with the usual layout, the copy is named                    |
| No answer to one of the two requests                                       | as today: "may have been written after all", nothing is repeated    |
| Map in the copy changed since, or another song opened                      | not noticed (D7, D13)                                               |

## Testing

**`npm test`, without an MPC**

- `targets.ts`: every row of the table; F12, F13 and H16 in both usual layouts; a changed map; two pads on one note; silent pads.
- `write.ts` with the made-up port: number and content of the requests per case, no SSH and no `save` in any of them, notes added to a copy, an old script.
- Copies: several ones, one never saved, a newer one that is damaged, one without `name`, MPC clock wrong.
- `mpcmate_test.lua`: every type as target and as source, `types` missing, `Audio` refused even if it is in `types`.
- Reading: a made-up project with a CV track of each type; the texts of tool, instructions and usage contain no "plugin track(s) only".

**On the MPC** (`npm run e2e`), each compared with the saved file:

| Group       | Does                                                                                                                              |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Track types | new: a clip each on the drum (pads), keygroup, MIDI and CV track, of different lengths; the plugin is in "Write"                  |
| Copy        | also `Lead` to the drum track and the drum track to the keygroup track, each with a note added; no word about types in the answer |
| Refuse      | instead of "a drum kit is refused": note numbers on the drum track, pads on the keygroup track, audio as target and as source     |
| Take back   | also write and take back on each type; then the file has no clips                                                                 |

- `compare.ts` also compares the length of the clip (`endPulses`, `loopEndPulses`), which it does not do yet; for a copy it is that of the source.
- `run.ts` gives the test an empty `XDG_CACHE_HOME`. Otherwise the pads would come from the last copy of the user's own song.
- **Broken on purpose**, once: one pad expected on the wrong note, one length off by a beat.

**The conversation (D16):** `test/talk.ts` starts the real MCP server with a made-up MPC and the song `Berlin-35`. A fresh `claude -p` with only this server is asked in plain words for a
beat on the drum kit, then gets a yes. Met if the suggestion names pads and sounds and no note numbers, nothing is written before the yes, and the request afterwards has pads. The
transcript is quoted in "Outcome". It is run by hand, not by `npm test`.

**Not verified:** a CV track of type Drum on the MPC (its file was looked at in the device test, there is none in the repo), how clips sound and what leaves MIDI and CV (D10).

## What depends on 065

[065](../065-e2e-screenshot/design.md) is rebuilding `tools/e2e` at the moment. **048 is built after 065 is merged**; `src/` is not touched by 065.

| In 065                                                             | What 048 has to do with it                                                                                                              |
| ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| Test project = exactly four normal tracks, three known names (D12) | becomes eight tracks, at most one name unknown. Changes 065/D12: same idea, other number                                                |
| `test/fixtures/mpc-mate-test.xpj`                                  | gets four more tracks **behind** the four, with the same current track, so that the places in `views.ts` (strips, fader, settings) stay |
| `calls.json`: ranges tried on the first tracks                     | stays; the new tracks are not needed there                                                                                              |
| Group "Screen": exactly one of four names is changed               | compares the names of all tracks                                                                                                        |
| Order of the groups: Interface last                                | "Track types" goes behind "Write"                                                                                                       |
| `groups.ts`, `run.ts`, `mpce2e.lua`, `test/e2e-mpc.ts`             | same files, so the checks of 048 are written on top of the merged state                                                                 |

Independent of that, [052](../052-preset-category/design.md) changes the same places in `parse.ts`, `raw.ts`, `model.ts`, `render.ts`, `current.ts` and the instructions in `mcp.ts`, but nothing in what
they do for this spec. Whoever comes second rebases.

**Answered on the test project (2026-12-30):** `CreateTrack("Audio")` makes an audio track; new tracks go behind the four in the order they are made, and
the current track is put back with `clipMatrix.SelectClip`. The names are those of the MPC: `Keygroup 001`, `MIDI 001`, `CV 001`, `Audio 001`. The Track
Mixer shows all eight strips, the first four in their old places. Differing from the table above: `calls.json` allows the names of all eight tracks
(the group "Screen" compares them), and the fader levels are still compared on the first four, as the strips of a MIDI and a CV track have no such fader.

## Parts

| Part                | Files                                                                                                                                                                                | Criteria                                                                                      | Check that proves it                                                 |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| 1 Test project      | fixture, `mpce2e.lua`, `compare.ts`, `run.ts`, `test/e2e-mpc.ts`                                                                                                                     | none yet, ground for the four on the MPC (extension of the test, `build.md`)                  | all groups of 038 and 065 pass with eight tracks and compare lengths |
| 2 Writing           | `mpcmate.lua`, `targets.ts`, `write.ts`, `copy.ts`, `current.ts`, `source.ts`, `raw.ts`, `parse.ts`, `model.ts`, `pads.ts`, `errors.ts`, `messages.ts`, `cli.ts`, schema in `mcp.ts` | the four on the MPC; without the MPC all except the overview and the texts                    | groups Track types, Copy, Refuse, Take back; `npm test`              |
| 3 Reading and texts | `render.ts`, `views.ts`, `mcp.ts`, docs, `test/talk.ts`                                                                                                                              | overview and clips of a CV track of type Drum; texts for assistant and user; the conversation | `npm test`; the conversation                                         |

## Tasks

- [ ] **1** Unknowns 1 and 2; test project with eight tracks; recognising it; lengths; empty cache folder
- [ ] **1** End-to-end checks by a separate agent, seen failing
- [ ] **2** `types` in the script; the last copy; pad notes in the model; `targets.ts`; one or two requests; refusals and remarks
- [ ] **3** CV track of type Drum in overview and grid; texts; usage, architecture diagram, file format; the conversation
- [ ] Whole run on the MPC, proof per expectation into "Outcome"
