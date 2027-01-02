# 066 Design

How [requirements.md](requirements.md) is built. **Status:** written on 2026-12-30 for the way by deleting ([D9](decisions.md#d9-take-back-by-deleting-the-clip-without-undo)), after its requirements review. G1, G2, G3 and G5 are
[answered on the MPC](#open-on-the-mpc) (2027-01-02); the design is not brought up to the requirements of that day yet. Built on the state of 048; 056 comes after (D25).

## Chosen way

The tool notes what it writes. Taking back compares the clip in a fresh copy with that note, and only then has the script delete it.

```mermaid
flowchart TB
  subgraph W["Write"]
    note["Note on this computer:<br/>what will be written, its id"] --> make["Clip, length, notes, name"]
    make --> rec["Record in the script: id, time, track,<br/>scene, name, number of events"]
  end
  rec -. "later" .-> last
  subgraph T["Take back: one call, the port is held"]
    last["last: which write was it?"] --> copy["Fresh copy over SSH"]
    copy --> song{"Same project,<br/>note there?"}
    song -- yes --> place{"Where is<br/>the clip now?"}
    place -- found --> same{"As in the note?"}
    same -- yes --> guard{"Name, number of events,<br/>scenes still the same?"}
    guard -- yes --> del["DeleteClip"]
  end
  song -- no --> stays["The clip stays,<br/>with the reason"]
  place -- "no, or not clear" --> stays
  same -- no --> stays
  guard -- no --> stays

  classDef ai fill:#3b82f6,stroke:#1e3a8a,color:#fff
  classDef device fill:#22c55e,stroke:#14532d,color:#000
  classDef side fill:#9ca3af,stroke:#374151,color:#000
  class note,copy,song,place,same ai
  class make,rec,last,guard,del device
  class stays side
```

Blue is the tool, green the script.

**Why this way is clean:** each side says only what it knows. The script knows which write was carried out last and what is on the matrix now; the tool knows the content and can read notes. Nothing is concluded from
the undo history any more, so `NumCommands`, `CanRedo` and `UndoToIndex` leave the script. The only call that changes something can hit nothing but the clip that was compared.

**Considered:**

- The script saves the copy itself when asked to take back, and the tool answers in the same request: the script cannot wait for the tool, a request has one answer.
- Keeping what was written in the script and sending it back: the tool would not need notes on disk, but an answer of 256 notes and a copied clip with its automation are too large, and the script cannot read a copied clip at all.
- Comparing with the model of the tool (`model.ts`): drops the settings of a note and only counts automation (D16).
- Comparing a hash of the clip read right after the write: needs a copy and SSH at each write (048 rules it out).
- Leaving the sample headers out of the fresh copy: saves little, as the time goes into the save on the MPC; one more variant of the fetch.

## Modules

| File                                                | Change                                                                                                                                                                                 |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/written.ts`                                    | new. The notes of writes on this computer: add, drop, confirm, find. Hides folder and form                                                                                             |
| `src/as-written.ts`                                 | new. Only calculates: is this raw clip as noted, and which clip of a copy is it. Hides the raw form and what the MPC adds by itself. If a firmware changes that, only this file does   |
| `src/take-back.ts`                                  | new. The way in the picture with its refusals; `takeBackClip` moves here from `write.ts`                                                                                               |
| `src/write.ts`                                      | an id per request; the note before sending, dropped or confirmed after the answer                                                                                                      |
| `src/channel.ts`                                    | `PROTOCOL` 5; the request `last`; `sendCommand` takes the id; the part of `takeCopy` after the ping becomes a function for a port that is already open; the undo steps leave `written` |
| `src/current.ts`                                    | the raw last copy, next to `lastCopy`                                                                                                                                                  |
| `src/mpc/mpcmate.lua`                               | see below                                                                                                                                                                              |
| `src/errors.ts`, `messages.ts`                      | the refusals and texts of the requirements; "or could not read the history" goes from the text for `invalid`                                                                           |
| `src/mcp.ts`                                        | description of `take_back_clip`, one sentence of the instructions                                                                                                                      |
| `tools/e2e/`, `test/`                               | see [Testing](#testing)                                                                                                                                                                |
| `docs/lua-api/reference.md`, `docs/xpj-format.md`   | limit of 512, T6 to T8, G1 to G5; the events of a written note                                                                                                                         |
| `docs/usage.md`, `docs/architecture.md`, `docs/adr` | the way; table of commands and the picture of the script (`last`); ADR 0010                                                                                                            |

### In the script

| Function     | What it does                                                                                                                                                                                                             |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `make_clip`  | clip or copy, length, notes. All about steps and a pending Redo goes                                                                                                                                                     |
| `roll_back`  | `DeleteClip` if the slot holds a clip, nothing else (D12)                                                                                                                                                                |
| `write_clip` | after the name it reads the name back and makes the record. Until then the old record stays, so a failed or refused write leaves it (D12, D18)                                                                           |
| `as_counted` | new. `(column, row)`: has the slot a clip with the name and the number of events of the record? Selects it, puts the selection back. For "it is ours" in a refused write (D13) and as the last check before the deletion |
| `track_now`  | new. The present name of a noted track: the name if it is still there; else the one in its old column, if there are as many tracks as then; else nil (D15)                                                               |
| `last_write` | new, answers `last`. Changes nothing. Refused while the MPC is busy, so no copy is tried then                                                                                                                            |
| `take_back`  | see the request below: id, track, scenes, `as_counted`, then `DeleteClip`; the slot has to be empty afterwards. Then the record goes                                                                                     |
| `steps`      | goes                                                                                                                                                                                                                     |

**Record:** `{ id, at, track, column, row, tracks, scenes, clips, name, events, from }`. `at` is `dev.timer.Now()` at the start of the write (D22), `clips` the number of clips on the track right after it, `from` track and column of
the original. What cannot be read is nil; then taking back is refused with "cannot be told" (D4).

## Interfaces and data

### Requests to the script

| Request    | Fields                            | Answer                                                                                                                       |
| ---------- | --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `write`    | as today; its id is noted         | as today, without `steps=`                                                                                                   |
| `last`     | none                              | `last write=<id> at=<seconds> row=3 scenes=8,9 clips=2 name=… events=16 track=… source=…`; or `refused nothing-to-take-back` |
| `takeback` | `write`, `track`, `row`, `scenes` | `taken-back slot=…`; `refused changed`; `refused failed reason=…`                                                            |

- `scenes=<then>,<now>`; `track` and `source` are the present names; names percent-encoded; `?` for what is not known.
- `takeback` finds the column by the name of the track, so a track moved in the last second does no harm. Another number of scenes than the tool has seen, another id, name or number of events: `changed`, nothing is touched.
- **The protocol goes to 6** (D23, D25). For the end-to-end run the script of the branch is installed once before it, the way [056](../056-longer-clips/design.md) describes for a new number.

### The note of a write

One file per write, `writes/<id>.json` in the cache folder, written like the copies (own temporary name, then renamed):

```jsonc
{
  "id": "…",
  "track": "Lead",
  "scene": 3,
  "pulses": 7680, // not for a copy
  "notes": [[60, 0, 0.7874, 240]], // as sent
  "copyOf": { "track": "Lead", "scene": 1, "clip": {} }, // clip: the raw original from the last copy, if there is one
}
```

| When                                          | What happens to the notes |
| --------------------------------------------- | ------------------------- |
| before each request goes out, port held       | the new one is added      |
| `refused`, also `failed`                      | the new one is dropped    |
| `written`                                     | all others are dropped    |
| no answer, cut, or one that is not understood | all stay                  |
| taken back                                    | all are dropped           |

- A write refused for its type is sent again with other note numbers ([048](../048-write-on-every-track-type/design.md)). That is a request and a note of its own.
- The port is held by one program at a time, so the command line and the assistant do not get in each other's way.
- If the note cannot be written (disk full), the clip is written all the same; taking back says "cannot be told". A write must not fail because of it.
- The raw original is read before the port is opened, and only for a copy. Without a copy on this computer it is left out.

### When is the clip as written?

Compared are the raw JSON values of the copy, all fields. Four rules:

1. **Left out on both sides:** `selected` and the setting shown as selected (`selectedModifierType`, D20), in every event; the order of the events; the **companions** (D21): automation 132 or 133 with the value 0.5, at
   place 0 or at a note of the same number.
2. **Name and number of events** are those of the script's record. The name in the copy is compared with the record, the number by the script right before it deletes. So a missing or an additional companion is seen as well.
3. **A new clip** equals the template of a fresh clip with the noted length as `endPulses` and `loopEndPulses`; its events are exactly the noted notes, each the template of a fresh note with place, number, length and
   velocity. The velocity is the one sent, as a 32-bit number (`Math.fround`).
4. **A copy** equals an original in all fields but the name; its events are those of the original plus the noted notes. An original is any clip now on the source track, or the one in the note (D17).

The two templates are constants with **all** fields, taken from files the MPC has written (G1). A field that is missing or not in the template counts as changed (D16).

### Which clip is it?

```mermaid
flowchart TB
  project{"CurrentProject written<br/>since the write?"} -- yes --> other["other project"]
  project -- no --> track{"Track there?"}
  track -- no --> gone["gone"]
  track -- yes --> scenes{"As many scenes<br/>as then?"}
  scenes -- yes --> old{"Clip in the<br/>old scene?"}
  old -- no --> gone2["gone, names<br/>equal clips"]
  old -- yes --> fits{"As written?"}
  fits -- yes --> found["this one"]
  fits -- no --> changed["changed, or for a copy<br/>does not fit"]
  scenes -- no --> one{"Exactly one as written, and<br/>as many clips as then?"}
  one -- yes --> found
  one -- no --> unclear["not clear which"]

  classDef ai fill:#3b82f6,stroke:#1e3a8a,color:#fff
  classDef side fill:#9ca3af,stroke:#374151,color:#000
  class project,track,scenes,old,fits,one,found ai
  class other,gone,gone2,changed,unclear side
```

- Number of scenes: from the script (then and now). Clips of the track: from the copy, by the name of the track.
- **A copy that does not fit:** if the clip now in the place of the original equals the one in the note, the original has not changed, so the copy has: "was changed since". Otherwise it cannot be told which of the two (D19).

## Errors

| Case                                                                                                | Answer                                                                                      |
| --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| plays, records, dialog, read-only, no cable, port busy, script outdated                             | as today; also if it comes up only at the save                                              |
| no note for the id; name, number of events or time not known; time of `CurrentProject` not readable | "cannot be told" with the cause; the first three without taking a copy                      |
| saving fails, SSH does not answer or refuses, the copy cannot be read                               | "cannot be told" with the cause, and the hint that belongs to it today (host, key, network) |
| `takeback` answers `changed`                                                                        | "was changed since"                                                                         |
| `DeleteClip` raises an error or the clip is still there                                             | refused `failed`, "look at the matrix", as today; record and note stay                      |
| no answer to `takeback`                                                                             | `late`, as today; the note stays, the script knows whether it was done                      |
| no answer to `last`                                                                                 | "Not done: script does not answer": nothing was changed                                     |

## Testing

**`npm test`, failing first.** AK1 and AK3 fail with the code of today, in the made-up MPC and on the device.

| File                             | What it shows                                                                                                                                                                                             |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `test/as-written.test.ts`        | AK6: a written clip, then one field changed at a time, by a loop over **all** fields of the clip and of a note, so none is forgotten; an unknown field; the rules 1 to 4. AK4, AK21 to AK25 for the place |
| `test/written.test.ts`           | the table of the notes; a folder that cannot be written                                                                                                                                                   |
| `test/take-back.test.ts`         | AK15 (no `takeback` is sent), AK16, AK27, the project (AK26), all texts                                                                                                                                   |
| `test/lua/mpcmate_test.lua`      | the made-up MPC gets a history that ends at 512, a default name and `GetClipName`. AK17, AK18 (no `Undo` is called, the record stays), AK23, the hint (AK19), `last` and the refusals of `takeback`       |
| `test/e2e.test.ts`, `e2e-mpc.ts` | the group fails for a script that deletes without looking, one that always deletes in the old place, and one that also changes something else                                                             |

The clips for `as-written` come from a file saved by the MPC in the sitting for G1, not from what the test makes up itself.

**End-to-end:** group "Take back" is rebuilt, "Taking back after a change by someone else" is no refusal any more.

| Part, in this order                                | Criteria                    |
| -------------------------------------------------- | --------------------------- |
| history not full                                   | AK3, AK5, AK8 to AK13, AK20 |
| scenes and tracks moved, each from a fresh load    | AK4, AK21, AK22, AK24, AK25 |
| two writes of 256 notes, `NumCommands()` is 512    | AK1, AK2, AK7, AK19         |
| in each part                                       | AK14                        |
| last: the second file, then the test project again | AK26                        |

- **"Only the clip is gone"**: both files decoded, the clip taken out of the first, then compared as a whole; the first difference is named with its path.
- **Changes by someone else** are entries of `calls.json` with `changes`, so only in the test project: `Undo`, `Redo`, `InsertRows`, `DeleteRow`, `DeleteTrack`, `SelectClip`, `CreateClip`, `CopyClip`, `DeleteClip`, `SetClipName`, `SetClipEnd`,
  `selectedClip.events.CreateNoteEvent`, with fixed arguments. Tempo stays with `change`.
- **After `DeleteTrack`** it is not the test project any more for the test script, which then refuses to save. The guard stays; both files of this check are taken through the script of mpc-mate, then the test project is loaded again.
- **Second file (AK26):** one new command of the test script, `second`: saves the test project under a fixed name in its own folder and loads that. The file is removed with the folder at the end.

## Open on the MPC

Run on 2027-01-02 in the test project ([D32](decisions.md#d32-what-the-mpc-does-with-a-deleted-clip-and-a-written-one-g1-to-g3), [D33](decisions.md#d33-a-plain-save-does-not-write-currentproject-g5)); all assumptions hold. G4 is not needed, as the clip is not looked for (D28).

| No.    | Assumed here                                                                                     | If it is so                                                 | If not                                                                                                                                                                                                                | Result                                                                                          |
| ------ | ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| **G1** | The templates of the plugin track hold on keygroup, MIDI and CV; only drum notes have companions | the templates become constants                              | A fixed difference per type: a template per type. A value that depends on the project (time signature, colour): calculated from it. No rule: left out in `as-written.ts` and named as a limit. Only this file changes | Holds: one template for all types; companions only on the Drum track type, not the drum machine |
| **G2** | `DeleteClip` changes nothing else                                                                | as designed                                                 | Something of the MPC only (selection, view): put back by the script or left out in the test and named. Something of the user: **the way is decided anew**, the design does not hold                                   | Holds: only the clip goes, the selection stays on the empty slot                                |
| **G3** | One Undo brings the clip back, also at 512                                                       | the answer ends with "Undo on the MPC brings it back"       | That sentence goes, also in usage and ADR 0010. Nothing else                                                                                                                                                          | Holds, also at 512                                                                              |
| **G4** | An inserted scene moves the clip down one row, a deleted track changes only the column           | as designed                                                 | "Which clip is it?" and D15 anew; the script's `track_now` as well. If `DeleteTrack` cannot be called, AK22 for the track becomes `npm test`                                                                          | Not needed (D28)                                                                                |
| **G5** | A plain save by hand does not write `CurrentProject`                                             | as designed; the limits after "Save As" and first save hold | Saving must not stop the taking back: the path in `CurrentProject` is compared instead of its time. The write has no SSH, so the path comes from the last copy of the song; without one "cannot be told". D14 anew    | Holds: a save by hand does not write it                                                         |

G2 and G5 decided about the way, G1 about one file, G3 about one sentence.

## Order with other specs

`mpcmate.lua` is changed by all of them, so one at a time.

```mermaid
flowchart LR
  s048["048<br/>track types<br/>(in the build)"] --> s066["066<br/>take back"] --> s056["056<br/>longer clips"]
  s066 -. "either order" .- s049["049<br/>change notes"]
  s066 -. "either order" .- s051["051<br/>clips by name"]

  classDef ai fill:#3b82f6,stroke:#1e3a8a,color:#fff
  classDef side fill:#9ca3af,stroke:#374151,color:#000
  class s066 ai
  class s048,s056,s049,s051 side
```

- **[048](../048-write-on-every-track-type/design.md)** brings the last copy, the second request and the test project with eight tracks.
- **[056](../056-longer-clips/design.md)** is built after this one (D25): it raises the protocol once more and the number of beats, and uses the deleting of a clip. No conflict in what they do.
- **[049](../049-change-notes-in-clips/requirements.md)** plans `clip-state.ts` with the same knowledge of the raw form (what only the screen changes). Whoever is built second uses what is there instead of a second list. To be adjusted there: its sentence that the
  record of a write is void after a `load`. With D9 it stays; if the `load` went into our clip, the comparison refuses.
- **[051](../051-clips-by-name/design.md)** sets a note "something was changed" before each command that changes the project. If it is there first, `takeback` sets it too.

## Stages

| Stage           | Files                                                                                    | Criteria                             | Check                     |
| --------------- | ---------------------------------------------------------------------------------------- | ------------------------------------ | ------------------------- |
| **1** New clips | all above; a copied clip is refused with "cannot be told" until stage 2                  | AK1 to AK7, AK10 to AK24, AK26, AK27 | `npm test`, `npm run e2e` |
| **2** Copies    | `as-written.ts` (rule 4), `written.ts` and `write.ts` (raw original), `current.ts`, docs | AK8, AK9, AK25                       | `npm test`, `npm run e2e` |

The end-to-end test runs once, after stage 2 and the user's yes.
