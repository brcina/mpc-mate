# 066 Design

How [requirements.md](requirements.md) is built. **Status:** outdated since 2026-12-30, not to be built

> **Outdated.** This page describes the way with Undo, a count of steps and a mark. The user has decided that the clip is deleted instead ([D9](decisions.md#d9-take-back-by-deleting-the-clip-without-undo)). It is written anew after the
> requirements review. Not valid any more: the chosen way, `undo_ours`, `leave_mark` and `not_last`, Q1 to Q3 (replaced by [G1 to G4](requirements.md#open-questions)), and the numbers of the criteria (AK1 to AK20 were
> replaced by new ones). Also wrong below: 049 does not use `undo_ours` or the mark any more (049/D42) and does not wait for 066.

## Chosen way

The script counts its own steps and leaves a mark in the undo history: one more step, undone again, that can be told from every other one. Taking back first looks
whether the mark is still the next thing to redo. Only then the history stands exactly where the write left it.

```mermaid
flowchart TB
  subgraph W["Write"]
    make["Clip, length, notes, name:<br/>count each step"] --> mark["Leave the mark: set the name<br/>with a space at the end, Undo"]
    mark --> rec["Record: slot, steps,<br/>notes, name"]
  end
  rec -. "later" .-> known
  subgraph T["Take back"]
    known{"Steps and<br/>mark known?"} -- yes --> cheap{"Something to redo?<br/>Clip, name, notes<br/>as written?"}
    cheap -- yes --> look["Redo one step,<br/>read the name"]
    look --> ours{"Our mark?"}
    ours -- yes --> undo["Undo the mark and the steps,<br/>stop when the clip is gone"]
    undo --> done["Taken back"]
  end
  known -- no --> tell["Refused:<br/>cannot be told"]
  cheap -- no --> changed["Refused:<br/>history changed"]
  ours -- "no: Undo that step again" --> changed

  classDef device fill:#22c55e,stroke:#14532d,color:#000
  classDef side fill:#9ca3af,stroke:#374151,color:#000
  class make,mark,rec,known,cheap,look,ours,undo,done device
  class tell,changed side
```

**Why this way is clean:** it asks the history itself where it stands instead of concluding it from a number that stops at 512. One function answers "is our write
still the last thing?" for taking back and for "it is ours" in a refused write. The position in the history (`NumCommands`, `UndoToIndex`) is no longer used at all.

**Considered:**

- Only `CanRedo()`, as D2 said first: wrong after two changes and one Undo ([D6](decisions.md#d6-the-step-waiting-for-redo-has-to-be-recognisable)).
- `CanRedo()` together with `NumCommands()`: sees that case only below 512 steps.
- A mark other than the name (end of the clip, colour): changes how the clip sounds or looks when the user presses Redo.
- `UndoToIndex` with the counted steps: needs the number, which can be one too high right after a step (T6). `Undo()` one by one was tried with 260 steps, 0.23 s.

## Modules

| File                                                | Change                                                                                                                  |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `src/mpc/mpcmate.lua`                               | counting, mark, take back, see below                                                                                    |
| `src/channel.ts`, `src/errors.ts`                   | the reason `cannot-tell`; `takeBack` gets `why: "unknown"`                                                              |
| `src/write.ts`, `src/messages.ts`                   | the three texts of the requirements; "or could not read the history" goes from the text for `invalid`                   |
| `tools/e2e/calls.json`, `tools/e2e/groups.ts`       | calls for the checks, group "Take back full history"                                                                    |
| `docs/lua-api/reference.md`                         | limit of 512, T6 to T8, answers to Q1 to Q3                                                                             |
| `docs/usage.md`, `docs/architecture.md`, `docs/adr` | how taking back works; the picture "Writing a clip"; ADR 0010: way back and the gap "Undo once, then one change" closed |

### In the script

| Function     | What it does                                                                                                                                               |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `make_clip`  | raises `state.steps` by one after each call that came back without an error: clip or copy, end, loop end, each note. The part about a pending Redo goes    |
| `undo_ours`  | new. `(column, row, count)`: `Undo()` at most `count` times, stops as soon as the slot is empty or a call fails                                            |
| `leave_mark` | new. After the name. Returns the name as the MPC gives it, or nil if the mark is not there for certain                                                     |
| `not_last`   | new. nil if our write is the last thing in the history, otherwise `cannot-tell` or `history-changed`. Leaves history and selection as they were            |
| `roll_back`  | `undo_ours` with the count, then `DeleteClip` if the clip is still there, as today                                                                         |
| `take_back`  | busy, record there, `not_last`, then `undo_ours` with one step more: the mark is redone first, so that it is undone with the rest                          |
| `write_clip` | name only if it differs from the one the clip has; "ours" asks `not_last`; marks the record of the write before as passed (D7) directly before `make_clip` |

`steps()` goes.

**Record:** `{ column, row, steps, events, name, passed }`. `steps` is nil if they are not known for certain or the mark is missing.

**`leave_mark`**, in this order:

1. Read name and number of notes. Not readable: nil.
2. Set the name with a space at the end and read it. If it does not come back exactly so: nil, and the name is set back if it is now another one.
3. `Undo()`. The mark is there if the name and the number of notes are as in 1 and `CanRedo()` is true.
4. If not: if the name still has the space, it is set back. If something else is gone, the Undo took a step of the write: `Redo()` (D4). Nil in both cases.

**`not_last`**, in this order: `passed` → `history-changed`; no `steps` → `cannot-tell`; `CanRedo()` or the name not readable → `cannot-tell`; nothing to redo, no clip, other
name → `history-changed`; select the clip, other number of notes → `history-changed`; `Redo()`, read the name, `Undo()`. Name with the space: ours. Otherwise
`history-changed`. The selection is put back in every case.

**Counting one too many does no harm:** `undo_ours` stops when the slot is empty, and that is so exactly after the first step of the write is undone. The case is
a call that comes back without an error and did nothing.

## Interfaces and data

- The commands stay, and so does the protocol number: no parameter changes. A new tool with an old script behaves as today. An old tool with a new script reads
  `cannot-tell` as "script is outdated"; both come from the same install.
- `written … steps=<count>`, or `steps=?`, instead of `steps=<before>-<after>`. Only for the journal, the tool does not read it.
- `takeback` → `refused cannot-tell`.

## Errors

| Case                                                           | Answer                                                                                                                        |
| -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| the name of the write cannot be set                            | written, name failed; taking back later: cannot be told (AK18)                                                                |
| the mark cannot be left                                        | written; taking back later: cannot be told (AK11)                                                                             |
| `Redo()` or `Undo()` raises an error while looking at the mark | refused `failed` with the error of the MPC; nothing of the write is undone                                                    |
| `Undo()` raises an error in the middle of taking back          | refused `failed` with the error, "look at the matrix", as today                                                               |
| a write fails                                                  | own steps undone, a clip that is still there is deleted; the write before cannot be taken back any more: history changed (D7) |

## Testing

**`npm test`, failing first** (`test/lua/mpcmate_test.lua`): the made-up MPC gets a history that ends at 512 steps and drops the oldest one, `Undo`, `Redo`, `GetClipName`, a default name
per slot, and a name that takes part in Undo (today it does not). A switch makes `SetClipName` drop spaces at the end, and one makes `NumCommands` one too high right after a step.

- AK11, AK12, AK18, AK20 only here. AK1, AK3, AK4, AK6, AK7, AK9, AK13 to AK17, AK19 here as well, before the MPC.
- Two changes and one Undo, below 512 steps and at 512.
- A `CreateClip` that does nothing: the last step of the user stays.
- `test/write.test.ts`, `test/channel.test.ts`: `cannot-tell` and the three texts.

**End-to-end**, group "Take back full history" behind "Take back" (which stays, AK8 is added there). The changes "by someone else" are entries of `calls.json` with
`changes`, so only in the test project: `mpc.commandManager.Undo`, `.Redo`, `mpc.clipMatrix.InsertRows` (2, 1), `mpc.clipMatrix.SelectClip` and
`mpc.clipMatrix.selectedClip.events.CreateNoteEvent` with fixed values, `mpc.project.BPM` stays with `change`. `NumCommands` and `GetClipName` are read.

| Part, in this order                         | Criteria                                    |
| ------------------------------------------- | ------------------------------------------- |
| history not full                            | AK6, AK7, AK8, AK15                         |
| one write of 256 notes, then filling to 512 | AK3                                         |
| history full, `NumCommands()` is 512        | AK1, AK2, AK4, AK5, AK9, AK13 to AK17, AK19 |
| in each part                                | AK10                                        |

- "As before" compares the whole decoded file, not only `clipsOf`; the first difference is named.
- `test/e2e-mpc.ts` learns the same calls, and `test/e2e.test.ts` shows that the group fails for a script that undoes one step too many, one too few, and one that looks only at `CanRedo()`.

## Device questions

Not run: the MPC is used by the build of 048. All in the test project, without the end-to-end test. The trial script is not kept; its commands are at the top of
[device/output.txt](device/output.txt), the frame to build it from is [056/tools](../056-longer-clips/tools/).

| No.    | Question                                                          | How                                                                                                                                                                            | Good, if                                                                          | Otherwise                                                                                                     |
| ------ | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| **Q1** | Does a name keep a space at its end?                              | Write; set the name with the space, `GetClipName`; `Undo`, read; in the next request `Redo`, read, `Undo`, read. For a name of 4 and of 64 characters and for the default name | the space is read each time after setting and after `Redo`, and gone after `Undo` | another ending, the first that holds: a no-break space, a full stop. If none holds, D6 has to be decided anew |
| **Q2** | Does looking at a step of the user leave everything as it is?     | Write, tempo, insert a scene, `Undo`, save a copy; `Redo`, `Undo`, save a copy                                                                                                 | both copies are the same, `CanRedo()` is true                                     | the difference goes into the requirements as a limit                                                          |
| **Q3** | How long do 260 times `Undo` take with `HasClip` before each one? | Write 256 notes with a name, take the time                                                                                                                                     | under 1 s                                                                         | `HasClip` only before the last steps                                                                          |

Q1 decides whether the way works, so the spec is not Ready before it. Q2 and Q3 are asked in the same sitting.

## Order with other specs

`mpcmate.lua` is changed by all three; only one of them at a time runs its end-to-end test on the MPC.

```mermaid
flowchart LR
  s048["048<br/>track types<br/>(in the build)"] --> s056["056<br/>longer clips<br/>(Ready)"] --> s066["066<br/>take back"] --> s049["049<br/>change notes"]

  classDef ai fill:#3b82f6,stroke:#1e3a8a,color:#fff
  classDef side fill:#9ca3af,stroke:#374151,color:#000
  class s066 ai
  class s048,s056,s049 side
```

- **[048](../048-write-on-every-track-type/design.md) first:** it is being built, changes the checks in `write_clip`, and brings the test project with eight tracks and the
  comparison of lengths. 066 starts from the end of `write_clip`; no conflict in what they do.
- **[056](../056-longer-clips/design.md) second:** it is Ready, 066 waits for Q1. It raises the protocol to 5. After its end-to-end run a branch with protocol 4 does not reach the script on the
  MPC, so 066 starts its branch from `main` after 056 is merged. Different functions: limits there, history here.
- **[049](../049-change-notes-in-clips/design.md) after 066:** it uses `undo_ours` and the mark. Its text "Anything since the mark?" still relies on `CanRedo()` alone and has the gap of D6; to be
  adjusted there.
- **[045](../045-tidy-clips-and-scenes/requirements.md):** the note at its T7 holds, with D6 instead of D2.

## Stages

One stage: all files above, AK1 to AK20.

- [ ] Q1 to Q3 on the MPC, answers here and in the Lua reference
- [ ] Entries of `calls.json`, the group, the made-up MPC of the end-to-end test
- [ ] Made-up MPC of the unit tests with the limit of 512; failing tests
- [ ] Script: counting, `undo_ours`, `leave_mark`, `not_last`, record
- [ ] Tool: reason and texts
- [ ] Docs, ADR 0010, architecture picture
- [ ] End-to-end run, after the user's yes
