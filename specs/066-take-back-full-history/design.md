# 066 Design

How [requirements.md](requirements.md) is built. **Status:** written anew on 2027-01-02. Built on `develop` with [056](../056-longer-clips/design.md) merged (056/D29). One
question for the MPC is open and is checked before the build: [G6](#open-on-the-mpc).

## Chosen way

The script keeps a list of its writes and deletes clips. The tool decides: it knows the notes it has sent, and it can read the saved project.

```mermaid
flowchart TD
  last["Script: last<br/>the newest write and what is at its place now"] --> other{"yes or keep named<br/>another write?"}
  other -- yes --> told["Told, nothing done"]
  other -- no --> there{"Track in its column,<br/>clip there, same name?"}
  there -- no --> drop["Write dropped,<br/>clip stays"]
  there -- yes --> loaded{"CurrentProject written<br/>since the write? (SSH)"}
  loaded -- yes --> stays["Clip stays"]
  loaded -- "cannot tell" --> unknown["Cannot be told"]
  loaded -- no --> count{"Name readable,<br/>number of events known?"}
  count -- no --> unknown
  count -- yes --> seen{"Same number of events,<br/>same notes as far as saved?"}
  seen -- yes --> del["Script: takeback<br/>DeleteClip"]
  seen -- "no, or notes not comparable" --> warn["Warning"]
  warn -- removeAnyway --> del
  warn -- keep --> dropk["Script: drop"]
  unknown -- keep --> dropk

  classDef ai fill:#3b82f6,stroke:#1e3a8a,color:#fff
  classDef device fill:#22c55e,stroke:#14532d,color:#000
  classDef side fill:#9ca3af,stroke:#374151,color:#000
  class other,there,loaded,count,seen ai
  class last,del,dropk,drop device
  class told,stays,unknown,warn side
```

Blue is the tool, green the script. The port is held from `last` to the last command, so nothing of mpc-mate comes in between.

**Why this way is clean:**

- Each side says only what it knows. The script knows which writes it carried out and what is on the matrix now; the tool knows the content and can read a saved file.
- Nothing is concluded from the undo history: `NumCommands`, `CanRedo` and `UndoToIndex` leave the script.
- One call removes something, `DeleteClip`, and it is guarded in the same request: same write, name and number of events.
- Notes are compared in the model the tool reads anyway (`parse.ts`); no raw form and no templates of the MPC are kept.

**Considered:**

- The script decides and the tool only asks: the script can read neither the time of the project nor a saved file.
- Comparing all fields of a fresh copy (the design before D24): needs a save for each taking back.
- Comparing with our last copy of the project: it is not what the user saved, and moving a note without saving would then warn or not by chance (AK6, D24).
- The history of writes on this computer instead of in the script: only the script knows what was carried out (D18), and it ends with the app start, as the clips' places do.
- The write time from `date` over SSH at each write: a write uses no SSH (048).

## Modules

| File                                         | Change                                                                                                                                               |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/mpc/mpcmate.lua`                        | see [In the script](#in-the-script)                                                                                                                  |
| `src/take-back.ts` (new)                     | `takeBackClip` moves here from `write.ts`: the way in the picture, a pure function from the facts to the verdict, the texts of a successful answer   |
| `src/saved.ts` (new)                         | over SSH: the time of `CurrentProject` and the saved file of the open project; hides where the MPC keeps it (D35)                                    |
| `src/written.ts` (new)                       | the notes of writes on this computer: put, drop, dropOthers, find. Hides folder and form                                                             |
| `src/write.ts`                               | the id `write` of a write; the note before each send, dropped by the outcome                                                                         |
| `src/channel.ts`                             | `PROTOCOL` 6; requests `last`, `drop`; new fields of `takeback` and of the answers; `steps` leaves `written`; `takeCopy`'s `COMMAND_SECONDS` for all |
| `src/device.ts`                              | the line that reads `lastProjectPath` becomes a function used by both scripts                                                                        |
| `src/errors.ts`, `messages.ts`               | `takeBack` with the reasons of [Answers](#answers); `late` of a take-back no longer says "look before asking again" for a named write                |
| `src/mcp.ts`, `cli.ts`                       | parameters and options of D36; description of `take_back_clip`; the sentence of the instructions                                                     |
| `tools/e2e/`, `test/`                        | see [Testing](#testing)                                                                                                                              |
| `docs/lua-api/reference.md`                  | limit of 512 steps, G1 to G6, `timer.Now` wraps at 32 bits                                                                                           |
| `docs/usage.md`, `assistant-interface.md`    | the new behaviour and options (`assistant-interface.md` by `npm run docs`)                                                                           |
| `docs/architecture.md`, `docs/adr/0010-*.md` | table of commands (`last`, `drop`), the picture of the script and of taking back; the way of ADR 0010                                                |

### In the script

| Function     | What it does                                                                                                                                  |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `writes`     | replaces `record`: a list, newest last. Cleared by `OnUnload` only                                                                            |
| `clock`      | new. Milliseconds since the script was loaded: adds `(timer.Now() - before) % 2^32` on each call and on a timer tick each hour (D34)          |
| `at_place`   | new. For a write: is its track still in its column, the slot filled, the name the same, and the number of events now. Puts the selection back |
| `make_clip`  | clip or copy, length, notes; all about steps and a pending Redo goes                                                                          |
| `roll_back`  | `DeleteClip` if the slot holds a clip, nothing else (D12)                                                                                     |
| `write_clip` | after the name it reads the name back and appends the write. A failed or refused write appends nothing                                        |
| `write_clip` | "it is ours" in a refused write: `at_place` of the newest write says same name and number (D13)                                               |
| `last_write` | new, answers `last`. Changes nothing                                                                                                          |
| `take_back`  | newest write has this id, `at_place` gives the same name and the number the tool has seen; `DeleteClip`; the slot has to be empty; then gone  |
| `drop_write` | new, answers `drop`: removes the newest write from the list, if it has this id                                                                |
| `steps`      | goes                                                                                                                                          |

A write in the list: `{ id, at, track, column, row, name, events }`. `id` is the field `write` of the request, not the id of the request (D34). `name` is read back from the
MPC. A name or number that cannot be read is nil.

The timer is also the one of `reload`: `OnLoad` starts the hourly tick, `reload` starts it with 10 ms, and a reload that fails starts the tick again.

## Interfaces and data

### Requests to the script

| Request    | Fields               | Answer                                                                                                             |
| ---------- | -------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `write`    | as 056, plus `write` | as 056 without `steps=`, plus `left=<writes in the list>`                                                          |
| `last`     | none                 | `last write=<id> age=<s> track=<name> scene=<n> there=yes\|no\|? name=same\|other\|? events=<n>\|? counted=<n>\|?` |
| `takeback` | `write`, `counted`   | `taken-back slot=c,r`; `refused other-write`; `refused changed`; `refused failed reason=…`                         |
| `drop`     | `write`              | `dropped`; `refused other-write`                                                                                   |

- All three are refused while the MPC plays, records or shows a dialog, and with another protocol. An empty list: `refused nothing-to-take-back`.
- `there=no`: no track of that name, it stands in another column, or the slot is empty (D28). `events` is the number right after the write, `counted` the number now.
- The messages are small: no parts, and no check sum (056/D36 covers `write` and `part`). A damaged byte ends in a refusal, as the script compares id, name and number.
- **The protocol goes from 5 to 6** (D25, 056/D29). The end-to-end run installs the script of the branch once before it, as
  [056](../056-longer-clips/design.md#the-protocol-goes-to-5) describes.

### The note of a write

One file per write, `writes/<write>.json` in the cache folder, written like the copies (own temporary name, then renamed). Notes are `[pitch, place, velocity 0 to 127, length]`,
as `parse.ts` gives them.

```jsonc
{
  "track": "Lead",
  "scene": 3,
  "notes": [[60, 0, 100, 240]], // as sent
  "copy": { "song": "Berlin-37", "notes": [[48, 0, 90, 960]] }, // only for a copy: the original in the last copy (D26)
}
```

| When                                          | What happens                                      |
| --------------------------------------------- | ------------------------------------------------- |
| before each request goes out, port held       | put (the second send of 048 overwrites it)        |
| `refused`, also `failed`                      | dropped                                           |
| `written` with `left=1`                       | all others dropped: the list of the script is new |
| no answer, cut, or one that is not understood | stays                                             |
| taken back, dropped by `drop`                 | dropped                                           |
| `nothing-to-take-back`                        | all dropped                                       |

- `copy.notes` comes from `lastCopy`, read before the port is opened. No copy, or no clip there: `copy` has no `notes`. The song of the copy is checked against the open project when taking back.
- If the file cannot be written, the clip is written all the same; taking back warns that the notes cannot be compared. A write must not fail because of it.

### The time of the write and the saved file

- The script says how old the write is (`age`). The tool asks the MPC for its clock and the time of `CurrentProject` in one SSH call and counts back:
  `writtenAt = now - age - seconds since the answer to last` (D34).
- **Project loaded** if `CurrentProject` was written at `writtenAt - 2` or later (D14; two seconds for rounding). A `CurrentProject` that cannot be read: "cannot be told".
- **Saved file** (D35): the newer of the project file and its AutoSave, as `CurrentProject` names it. A second SSH call takes their times; only if one is `writtenAt - 2` or newer,
  it is fetched (`transfer`), decoded and parsed. Never saved: nothing to compare. A path that leads to no file: "the saved file cannot be read".
- **Notes as written** if the clip at track name and scene holds the noted notes, as a multiset of `[pitch, place, velocity, length]`: for a copy the notes of the original plus the added ones. G1: the MPC stores them as sent.

### The verdict

In this order; the first that fits decides. "Dropped" happens without being asked (D27), "warned" and "unknown" can be kept (D30).

| Facts                                                                        | Verdict                           | removeAnyway | keep                            |
| ---------------------------------------------------------------------------- | --------------------------------- | ------------ | ------------------------------- |
| option names another write                                                   | nothing done                      | –            | –                               |
| `there=no`, or `name=other`                                                  | other name or no clip, dropped    | as without   | as without                      |
| project loaded                                                               | stays                             | as without   | as without                      |
| no SSH, no time of the project, `name=?`, `counted=?`, `there=?`             | unknown, try again                | as without   | drop                            |
| `events=?`                                                                   | unknown, no new try               | as without   | drop                            |
| `counted` differs from `events`                                              | warned: number of events          | remove       | drop                            |
| no note of the write; copy without notes of the original, or of another song | warned: cannot compare            | remove       | drop                            |
| newer saved file cannot be read                                              | warned: cannot compare, try again | remove       | drop                            |
| newer saved file holds other notes there                                     | warned: notes                     | remove       | drop                            |
| else                                                                         | as written: remove                | remove       | nothing done: can be taken back |

- `takeback` gets `counted` as seen here, so a yes removes only what the warning was about, and a change between the look and the deletion stops it (AK13).
- `removeAnyway` and `keep` together are refused before the port is opened.

### The yes and the keeping (D36)

- `take_back_clip({ removeAnyway?: string, keep?: string })`, `take-back [--remove-anyway <write>] [--keep <write>]`.
- The value names the write: the first 8 characters of its id. Every answer that offers one of them prints it.

### Answers

| `why` of the error (or success) | Content beyond the table of the requirements                                      |
| ------------------------------- | --------------------------------------------------------------------------------- |
| success                         | track and scene; Undo on the MPC brings it back                                   |
| `warned` (seen)                 | `removeAnyway: "3f9a12c0"` and `keep: "3f9a12c0"`, as options on the command line |
| `unknown` (cause)               | `keep: "…"`; for SSH the hint of today (host, key, network)                       |
| `gone`, `otherName`, `loaded`   |                                                                                   |
| success of `keep`               | kept for good                                                                     |
| `otherWrite`                    | track and scene of the newest write                                               |
| `nothing`, `failed`             | as today                                                                          |

## Errors

| Case                                                                                                   | Answer                                                                              |
| ------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| plays, records, dialog, read-only, no cable, port busy, script outdated, a long write is running (056) | as today                                                                            |
| an SSH call fails                                                                                      | `unknown` with the cause, nothing is sent to remove                                 |
| `takeback` answers `changed`                                                                           | "was changed just now", ask again                                                   |
| `takeback` or `drop` answers `other-write`                                                             | `otherWrite`                                                                        |
| `DeleteClip` raises an error or the clip is still there                                                | `failed`, "look at the matrix"; the write stays in the list                         |
| no answer to `takeback` or `drop`                                                                      | `late`; the note stays, the same request again is safe, as it names its write (D31) |
| no answer to `last`                                                                                    | "script does not answer": nothing was changed                                       |

## Testing

`npm test`, failing first. AK1 fails with the code of today, on the device too.

| File                              | What it shows                                                                                                                                                                                                  |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `test/take-back.test.ts`          | the table of the verdict row by row; with a made-up MPC and SSH: AK8, AK12, AK13, AK15, AK20, AK21 to AK23, no fetch without a newer file, all texts                                                           |
| `test/saved.test.ts`              | newer of project and AutoSave, `CurrentProject` as AutoSave, never saved, missing file, path with quote and `&amp;`                                                                                            |
| `test/written.test.ts`            | the table of the note; a folder that cannot be written                                                                                                                                                         |
| `test/lua/mpcmate_test.lua`       | made-up matrix with `GetClipName`, a history that ends at 512, `timer.Now` that wraps: list of writes, `at_place`, `last`, `takeback`, `drop`, AK14 (no `Undo` is called), the hint (D13), `age` over the wrap |
| `test/mcp.test.ts`, `cli.test.ts` | parameters, options, both at once, the descriptions (AK19, AK21)                                                                                                                                               |
| with changed files                | AK5: a fixture saved by the MPC, one note changed in place, length, velocity and pitch                                                                                                                         |

**End-to-end**, group "Take back", rebuilt. Changes of the user are entries of `calls.json` with `changes`, so only in the test project: `SetClipName`, `DeleteClip`, `InsertRows`,
`CreateClip`, `CreateNoteEvent`, `DeleteEvent`, `MoveEvent`, and the call that gives the event of a note. Each is proven on the device before a check uses it; tempo stays with `change`.

| Part, in this order                                | Criteria                          |
| -------------------------------------------------- | --------------------------------- |
| history not full                                   | AK3 to AK6, AK9, AK11, AK16, AK21 |
| one write per track type, saved, taken back        | AK7                               |
| two writes of 256 notes, `NumCommands()` is 512    | AK1, AK2, AK16                    |
| command line twice                                 | AK18                              |
| in each part                                       | AK17                              |
| last: the second file, then the test project again | AK10                              |

- **"Only the clip is gone":** the two files decoded, the clip taken out of the first, compared as a whole; the first difference is named with its path.
- **Second file (AK10):** one new command of the test script, `second`: saves the test project under a fixed name in its own folder and loads that.
- **AK6:** an AutoSave can fall between the move and the taking back. If the warning comes and the AutoSave of the test project is newer than the write, the check is run once more.

## Open on the MPC

| No.    | Question                                 | Assumed | If not                                                                                                                                                             |
| ------ | ---------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **G6** | Does an AutoSave write `CurrentProject`? | no      | Every taking back after the first AutoSave would say "project loaded". D14 is decided anew and "The time of the write and the saved file" with it. **Checked: no** |

G6, tried on 2027-01-02 without the user, MPC times in UTC (AutoSave on, every 300 s, script of `develop`, build 89b6f55b):

| Time     | What                                                                                              |
| -------- | ------------------------------------------------------------------------------------------------- |
| 01:39:14 | `CurrentProject` last written (test project open since then)                                      |
| 01:51:12 | a clip written into the test project, not saved                                                   |
| 01:56:01 | AutoSave appears: `…_[AutoSave]/mpc-mate-test.xpj` (a folder that holds the project file)         |
| 01:58:17 | `CurrentProject` still from 01:39:14, `lastProjectPath` still names the project, not the AutoSave |

So D14 stays. Seen with one AutoSave.

To be seen in the build, neither changes the way: the hourly timer runs (`age` of a write hours old); `GetClipName` right after `SetClipName` gives the new name.

Not verified: `age` after days; a write from before the MPC set its clock by the network.

## What depends on other specs

- **[056](../056-longer-clips/design.md)** is merged before. Kept: a take-back is refused during a long write (`writing.ts`); a write that is sent again after damage keeps
  its `write` id and gets a new request id (D34).
- **[049](../049-change-notes-in-clips/requirements.md)** reads notes of the saved file too: it uses `saved.ts` if it is built after this one. Its sentence that the record of a write is void after a `load` is to be
  adjusted: the list stays, and a load of our clip shows as another content.
- **[051](../051-clips-by-name/design.md)** notes "something was changed" before each command that changes the project. If it is there first, `takeback` sets it too.
- **[069](../069-several-clips-at-once/requirements.md):** several clips in one write make one entry of the list with several places; its design.

## Stages

| Stage                | Files                                                                                                            | Criteria                                               | Check                     |
| -------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ | ------------------------- |
| **1** Write by write | script, `channel.ts`, `take-back.ts`, `saved.ts` (time of the project), `write.ts` (id), errors, texts, MCP, CLI | AK1 to AK4, AK6, AK9, AK10, AK12 to AK19, AK21 to AK23 | `npm test`                |
| **2** Saved notes    | `written.ts`, `write.ts` (note), `saved.ts` (saved file), `take-back.ts` (notes), docs, end-to-end group         | AK5, AK7, AK8, AK11, AK20                              | `npm test`, `npm run e2e` |

After stage 1 a moved or changed note is removed without a warning. The end-to-end test runs once, after stage 2.
