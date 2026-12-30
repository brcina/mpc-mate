# 049 Design

How [requirements.md](requirements.md) is built. **Status:** draft 2026-12-30, rebuilt without the undo history (D37 to D45), intent approved. Q2 to Q4
are not tried on the MPC (["Open"](#open)). Everything else is settled.

## Chosen way

The tool works on the events of the clip as they stand in the project file. It takes them from a fresh copy, changes only what the call names, and has the MPC load all of them
back in one go. What it does not know it passes on untouched.

```mermaid
flowchart TB
  call["change_clip or<br/>restore_clip"] --> copy1["Fresh copy; clip as read,<br/>or as the tool left it?"]
  copy1 -- no --> refused["Nothing changed,<br/>reason"]
  copy1 -- yes --> calc["Calculate the new clip"]
  calc --> keep["Keep the original,<br/>read it back"]
  keep --> send["File to the MPC (SSH)"]
  send --> load{"Script: same name and<br/>number of events?"}
  load -- no --> refused
  load -- yes --> do["Load the file,<br/>set start, end and loop"]
  do --> copy2["Fresh copy, compare<br/>with what was calculated"]
  copy2 -- same --> answer["What changed"]
  copy2 -- "not the same" --> differs["Leave it, name the difference<br/>and the original"]

  classDef ai fill:#3b82f6,stroke:#1e3a8a,color:#fff
  classDef device fill:#22c55e,stroke:#14532d,color:#000
  classDef side fill:#9ca3af,stroke:#374151,color:#000
  class call,copy1,calc,keep,send,copy2,answer ai
  class load,do device
  class refused,differs side
```

**Why this way is clean:**

- Events stay in the form of the file from the copy to the load. A field nobody knows, or a new kind of automation, is kept without a line of code for it (E3).
- The rules for choosing and changing are one pure function without MPC and files, so every row of the tables in the requirements is a unit test.
- Changing and bringing back are the same way with another source for the new events. There is no second way that writes.
- The comparison at the end holds for everything: whatever the MPC loads differently (Q2 to Q4 too) is noticed and said, not only what was thought of.
- Nothing reads or uses the undo history. There is one way back, the kept original, and it does not depend on what else was done on the MPC (D37).

**Considered:**

- Taking back with Undo, by hand or by the script: a load is one step and each setting after it one more, so the steps have to be counted, and with a full history somebody else's step looks like our own
  (066/D6). Dropped by the user as too much of a hack (D37).
- Loading the original again by itself when the result differs: could remove what the user played right after the load (D40).
- `DeleteEvent` and `SetNoteVelocity` for single notes: no function for the settings per note.
- Building the new clip in a free slot and copying it over the old one: a helper clip in the user's song that has to be deleted again.
- A muted note at the end so that the loop gets the right length by itself: puts something into the clip that nobody asked for, and cannot make a loop shorter than hidden notes.
- The script saves a copy itself right before the load: no gap at all, but one more save for every change, and the mistake would only be seen after the load.

## Modules

| File                                  | Responsibility and change                                                                                                                                                                                 |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/clip-state.ts`                   | new. A clip as its events and its range. Hides the raw form: which fields count, the mark, the comparison in words. A new kind of event changes nothing here                                              |
| `src/change.ts`                       | new. Choosing notes and changing them, limits, counts for the answer. Only calculates; chance comes in as a function. The next way to choose or change is one entry here and in the schema                |
| `src/pattern.ts`                      | new. A state as a `.mpcpattern`, and its range in the form the MPC wants it (the loop end as a length). Hides how the MPC loads; if that changes with a firmware, only this file does                     |
| `src/originals.ts`                    | new. Keeping, listing, finding and thinning out originals. Hides folders and file names                                                                                                                   |
| `src/edit.ts`                         | new. The way in the picture, for changing and bringing back, with its refusals                                                                                                                            |
| `src/mpc/mpcmate.lua`                 | command `load`; `save` also gives name and number of events of a clip when asked for                                                                                                                      |
| `src/channel.ts`                      | the command, the addition to `save`, sending the file and removing it                                                                                                                                     |
| `src/source.ts`, `current.ts`         | a copy that is fresh in any case; the raw clip of a place next to the parsed project                                                                                                                      |
| `src/raw.ts`, `parse.ts`, `model.ts`  | per note the settings per note; automation by kind (track, program, pad)                                                                                                                                  |
| `src/render.ts`, `views.ts`           | a single clip with all that can be changed, and its mark                                                                                                                                                  |
| `src/config.ts`                       | the folder for originals                                                                                                                                                                                  |
| `src/errors.ts`, `messages.ts`        | refusals and answers                                                                                                                                                                                      |
| `src/mcp.ts`, `cli.ts`                | tools and commands, texts for the assistant                                                                                                                                                               |
| `docs/`                               | `usage.md`; `architecture.md` (table of commands, a picture of a change); `xpj-format.md` (settings per note); [ADR 0014](../../docs/adr/0014-change-clips-the-user-names.md) is written with this design |
| `tools/e2e/`, `test/`, `test/talk.ts` | see "Testing"                                                                                                                                                                                             |

## Interfaces and data

### Stage 1: reading

- `get_material` for **one** clip (by name, or track and scene, as [051](../051-clips-by-name/design.md) builds it) also shows: start, end, loop, how many notes do not play and why, automation
  by kind with its number, notes with ratchet, probability, muted or settings per note, and the mark. A whole scene looks as before.
- **The mark** is a short hash of song (path), track, scene and the whole state of the clip. So another song or another track in that place gives another mark. What only the screen
  changes does not count: `selected` and the setting shown as selected. The order of events at the same time does not count either.
- Only a clip of the open project has a mark; one from a named song or a file cannot be changed.

```text
Clip "Hats Verse" · Hats, scene 2 · start 1.1, end bar 3, loop on, bars 1 to 2
11 notes do not play: 9 behind the end, 2 muted · automation: track 64, pad 12
Special: 1.3 A05 r2 · 2.1 A05 p50% cutoff 64 · 2.4 A07 level 80 %, pan C
State: 7f3a91c2 (give it back with change_clip)
```

### Stage 2: what a call can say

`change_clip` takes `track`, `scene`, `state` (the mark) and `changes`, a list applied in order. An entry is one of three:

```jsonc
[
  {
    "where": { "pads": ["A05"], "place": { "grid": 0.5, "at": [1.5, 2.5, 3.5, 4.5] }, "chance": 30 },
    "leaveOut": true,
  },
  {
    "where": { "pads": ["A05"] },
    "velocity": { "random": 12 },
    "start": { "random": 0.02 },
    "settings": { "cutoff": { "random": 10 } },
  },
  { "add": [{ "pad": "A05", "start": 7.75, "length": 0.25, "velocity": 70, "ratchet": 2 }] },
  { "clip": { "loopEnd": 16 } },
]
```

| `where`          | Meaning                                                                                                           |
| ---------------- | ----------------------------------------------------------------------------------------------------------------- |
| `pads` / `notes` | any of these                                                                                                      |
| `bars`, `beats`  | `[from, to]`: bars from 1, the last included; beats from 0, the end not included                                  |
| `place`          | a note belongs to the nearest line of `grid` (in beats); `at` names lines as beats of the bar, from 1             |
| `start`          | a single start in beats, together with `pads` or `notes`                                                          |
| `every`, `first` | every n-th of the notes chosen so far, by time, beginning with `first` (default 1); notes at one start count once |
| `chance`         | percent, last of all                                                                                              |
| `include`        | `muted`, `hidden`: also notes that do not play                                                                    |

| Change                   | Forms                                                                                                                         |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| `leaveOut`               | `true`, alone                                                                                                                 |
| `velocity`               | `set`, `add`, `scale` (percent), `random` (up to so much more or less)                                                        |
| `length`                 | `set`, `scale`, `random`                                                                                                      |
| `start`                  | `set`, `shift`, `grid` with `strength` (percent, default 100), `random`                                                       |
| `note`, `pad`            | `note`: `set` or `transpose`; `pad`: `set`                                                                                    |
| `ratchet`, `probability` | a number                                                                                                                      |
| `settings`               | per setting a number in the values of the screen, `random` around the present one, or `"off"`; pan as `"25L"`, `"C"`, `"25R"` |
| `clip`                   | `start`, `end`, `loopStart`, `loopEnd` in beats; `loop` on/off only if Q3 finds a way                                         |

- `random` can stand next to one other form and is applied after it. All conditions of `where` have to be met; without `where` every note that plays is meant.
- `random` on a setting that is off starts from its neutral value.
- `loopEnd` is the place, not the length, as in what is shown. The way the MPC counts it stays in `pattern.ts`.
- Settings are rounded to steps of 1/127 before they are written (tuning is not), so the comparison finds the value it has written. Numbers that were set are the same if they
  differ by less than a millionth, as the MPC may store them shorter; the setting itself may differ by 1/127 (D23). Everything not set has to be equal.
- The longest clip is `MAX_BEATS` of `write.ts`, so 40 000 beats once [056](../056-longer-clips/design.md) is in.

### Stage 3: changing

**The file:** the events of the clip in the expanded form, as in the project file. It goes over SSH into a folder of its own per request under `/tmp` of the MPC, and is removed with the next
fetch. A damaged file loads nothing without a word (SDK), so the size is checked after sending. In an empty slot the clip
would get the name of the file, so the name is set after the load whenever it is not the intended one.

**What is set after the load:** always loop start, loop end, clip end and clip start, in this order, as moving the loop start takes the loop end along (device test). Also when only the range
changes: the same way for every change (D41).

**Commands to the script** (protocol number unchanged: an older script answers "outdated" to a command it does not know):

| Command | Request                                                                                                                             | Answer                                                                                             |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `save`  | new, optional: the place of a clip                                                                                                  | `saved`, with it also the name of the clip and its number of events                                |
| `load`  | track, row, whether a clip has to be there or the slot empty, its name and number of events from `save`, file, range, intended name | `loaded selection=…`; `refused` with today's reasons or `changed`; `failed` with the call that did |

- **Changed since the copy?** The script compares name and number of events with those from `save`, both read by the script itself, as the number in the file may be another one (008).
  `changed` is answered before anything is touched, and the tool refuses. The rest is the accepted gap (D39).
- `load` checks as `write` does: busy, track, scene, type (the types of 048 that hold notes), slot. It selects the place, checks the selection, loads, sets, and puts the selection back.
- If a call fails halfway, the script stops there and takes nothing back. The copy afterwards shows what is there, as after every load (D40).
- `take_back_clip` does not take back a `load`. The record of a write stays valid after one: with [066](../066-take-back-full-history/design.md) (066/D9) the clip is compared with what was written, and if the `load` went into
  that clip, the comparison refuses. As long as 066 is not built, today's check of the undo steps refuses after any `load`. Nothing to do here in either case.
- The note "something was changed" of 051 is set before `load`.

### Stage 4: the originals

- Folder `$XDG_DATA_HOME/mpc-mate/originals` (default `~/.local/share`), not the cache: a cache may be emptied at any time.
- One folder per song (hash of its path) and place (track, scene), in it one file per original: the whole raw clip, song, track and its type, scene, clip name, time. So also what cannot be brought back
  is there, and the answer can name it (D28). The file name is the hash of the state, so an equal state is the same file and only gets a new time (D22).
- Each file also says whether its state is **taken back** (D43). The default of `restore_clip` is the newest one that is not; if there is none, nothing is loaded, with the list in the answer.

  | What has arrived                                                                | State before                           | The original brought back                     |
  | ------------------------------------------------------------------------------- | -------------------------------------- | --------------------------------------------- |
  | A change                                                                        | not taken back, newest                 | –                                             |
  | Bringing back one that is not taken back                                        | taken back, newest                     | taken back, and so is every one newer than it |
  | Bringing back one that is taken back, or from another version, or with `target` | not taken back, newest, as at a change | stays as it is                                |

  Example: A to B to C keeps A, B. Back: B is loaded, B and C are taken back. Back: A is loaded, all are. Back: nothing older. Then a change to D: A is the default again.

- The marks are set only after the load has arrived (without a copy: not at all, so the same original stays the default; if the next `restore_clip` finds that it is in the clip already, it loads nothing and sets them then). Before the load the present state is only written, if it is not there yet: at a change as not taken back,
  when going back as taken back.
- Order of a change: which original is meant, then keep the present state, then load. Only after a load that has arrived the oldest are deleted, so a refused change costs none. Three that are not taken back stay, and three
  that are; the one just brought back stays in addition (D43).
- Next to them lies the hash of the state the tool has left, read from the copy after the load. If that copy was not as intended, there is none. If it could
  not be made, the whole intended state lies there instead, marked "not checked"; the next `restore_clip` compares with it by the rule of the comparison after a load (1/127 for settings just set), as a hash cannot do that (D44).
- **Bringing back:** if the slot holds a clip, its hash has to be the one left by the tool, or the call has to give its mark in `state`; otherwise it is refused, with name and mark (D38). The hash is of the clip alone, without
  song and place, so it also holds after the song was saved under a new name.
- The largest clip in the sample songs has about 2 MB with its automation; up to seven of these per clip are accepted (D43).

| Tool / command                                  | Takes                                                                                                                                                                              |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `change_clip` · `change --track --scene <file>` | see stage 2; on the command line `--state` may be left out, then only the check before the load holds                                                                              |
| `list_originals` · `originals`                  | nothing, or `track`, `scene`; `song` for another version. Gives each original a short id                                                                                           |
| `restore_clip` · `restore --track --scene`      | `track`, `scene`; `original` (id) instead of the next one back; `song`; `target` (track and scene) if it goes elsewhere; `state` to replace a clip that is not as the tool left it |

- With `target` the clip there is compared in the same way.
- The answer gives the id of the state kept and of the next one back. Into an empty slot: that the tool cannot take this back (D45).
- `change_clip` and `restore_clip` are marked as writing and destructive, `list_originals` as reading.

### Stage 5: what the assistant is told

- `change_clip`: read the clip first, change without asking, then say in a few words what changed; decide musically and put it together from choices and changes; never delete a clip with
  it; pass on what the answer says about pan, level, notes that play now and Undo; if the result is not as intended, say so and
  offer to take it back.
- `restore_clip` for "take that back" after a change, and again without `original` for "further back"; to go forward again, `original` with the id from the answer; if it is refused because the clip was changed since, ask the user before giving `state`; `take_back_clip` only for a clip just written.
- The sentences that clips of the user are never changed go: instructions, `write_clip`, usage, README. `write_clip` still says that it writes only into empty slots.

## Errors

| What happens                               | Result                                                                                                                                                      |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No fresh copy                              | nothing changed, with the reason of today (plays, records, dialog, no script). A kept copy is never used                                                    |
| Original cannot be written or read back    | nothing changed, with the reason of the system                                                                                                              |
| File does not arrive on the MPC            | nothing changed, the SSH error of today                                                                                                                     |
| No answer to `load`                        | not repeated. The copy afterwards tells: changed, as before, or neither; the last as "Result differs"                                                       |
| No copy after the load                     | "probably changed, but not checked", with the reason and the kept original; nothing is taken back (D44)                                                     |
| Result differs, or a call in `load` failed | "not changed" if the clip is as before; otherwise everything stays, and the difference, the kept original and the mark of the present state are named (D40) |
| An original cannot be read                 | named in the list with its file, never deleted by the tool, and not brought back                                                                            |
| `load` answered "outdated"                 | "script is outdated", with the command to install it                                                                                                        |

## Testing

**`npm test`, failing first**

- `change.ts`: every row of both tables alone, combined and in order, with a fixed chance; every limit of D19; level and pan on and off (D27); equal notes (D29).
- `clip-state.ts`: events of the sample form with unknown fields and types come through unchanged; the mark reacts to every field that counts and to none of the others.
- `pattern.ts`: the range as the MPC wants it, with a loop start of 0 and later.
- `originals.ts`: three kept of each kind, thinning out only after success, A to B to A to C, every row of the table of D43, back to the first after three changes, two songs of one name, unsaved, other version, damaged file, folder not writable;
  bringing back with the clip as left, changed, another one, gone, already as the original, and after a change that was not checked (D44).
- `edit.ts` with a made-up MPC: every branch of the picture and every row of "Errors", and what was sent in which order: never a `load` before the original is read back.
- `mpcmate_test.lua`: `load`, a call that fails at each point, another name and another number of events since `save`.

**On the MPC** (`npm run e2e`), each compared with the saved file:

| Group     | Does                                                                                                                                                                                                                              | Expectations   |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| Change    | one call per type of track; settings per note on drum and plugin, on and off; ranges longer and shorter; level and pan; hidden notes that play then; selection                                                                    | E1, E2, E3, E7 |
| Originals | bring back after notes and after length and loop; change twice, save, bring back twice, a third time refused, forward by id; delete the own clip, bring back; a note added since, refused, then with `state`; folder not writable | E5             |
| Meantime  | a note added by the test script after reading; refusals (audio, empty, unknown, playing)                                                                                                                                          | E6, E7         |

- The test project gets a prepared clip with automation of all three kinds, muted and hidden notes, and one recorded by hand (Q2).
- `run.ts` gives the test an empty `XDG_DATA_HOME`, so it never touches the user's originals.
- **Broken on purpose**, once: one automation event left out of the file; the comparison has to notice it, and bringing back has to work with the mark from the answer.

**The conversation** (stage 5): `test/talk.ts` of 048 with a clip of a sample song, "make these hats livelier". Met if the clip is read, changed without a question back, and the answer is a few sentences
that pass on the hint about Undo. Then the script adds a note to the clip in the made-up MPC and goes on in the same conversation: "take that back". Met if `restore_clip` is called, not `take_back_clip`, the assistant asks, and
`state` is given only after the yes. For this the made-up MPC has to hold the clip: `load` replaces it, and the next copy shows it.

## Open

Not tried, the MPC was in use on 2026-12-30. The way above holds for every answer; what changes is small and named here.

| Question                         | What is known                                                                       | If the trial says no                                                                                               |
| -------------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| **Q2** Automation played by hand | nothing                                                                             | refused if such automation is there; to the user (E3)                                                              |
| **Q3** Loop on/off               | No function in the Lua API. All 60 scene clips of the sample songs have the loop on | `loop` is not in the schema; to the user (E2). If a load switches the loop on, a clip with its loop off is refused |
| **Q4** CV track of type Drum     | nothing                                                                             | refused; to the user (E7)                                                                                          |

## Stages

Built after [048](../048-write-on-every-track-type/design.md) (pads, types, test project) and [051](../051-clips-by-name/design.md) (a clip by name, the note that something was changed). It does not need
[066](../066-take-back-full-history/requirements.md) (D42), but both change `mpcmate.lua`, so not at the same time. [056](../056-longer-clips/design.md) only changes a number.

| Stage           | Files                                                                                                                                                                                | Criteria                                                                                                                        | Check that proves it                |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| 1 Reading       | `clip-state.ts`, `raw.ts`, `parse.ts`, `model.ts`, `render.ts`, `views.ts`                                                                                                           | reading shows all that can be changed                                                                                           | `npm test`                          |
| 2 Calculating   | `change.ts`                                                                                                                                                                          | each way to choose and change; limits; equal notes; pads on a CV track of type Drum                                             | `npm test`                          |
| 3 Changing      | `pattern.ts`, `edit.ts`, `originals.ts` (keeping), `channel.ts`, `source.ts`, `current.ts`, `config.ts`, `mpcmate.lua`, `mcp.ts`, `cli.ts`, `errors.ts`, `messages.ts`, `tools/e2e/` | all under "Changing" on the MPC; the sentence about Undo; file cannot be written; all under "Changed in the meantime"; refusals | groups Change, Meantime; `npm test` |
| 4 Bringing back | `originals.ts`, `edit.ts`, `mcp.ts`, `cli.ts`, `messages.ts`, `tools/e2e/`                                                                                                           | the rest under "The original"                                                                                                   | group Originals; `npm test`         |
| 5 Texts         | `mcp.ts`, `docs/`, `README.md`, `test/talk.ts`                                                                                                                                       | tool descriptions, instructions, usage; the conversation                                                                        | `npm test`; the conversation        |
