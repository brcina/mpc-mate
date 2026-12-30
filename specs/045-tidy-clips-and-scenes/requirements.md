# 045 Tidy clips and scenes

**Area:** both · **Version:** v2 · **Depends on:** 008, 035 · **Design:** –

## Goal

The assistant renames clips and deletes scenes in the open project when the user tells it to, without asking back, and it can be undone. From daily
use (2026-12-29).

## Expectations

The result of [intent.md](intent.md), taken apart: what the user can try and answer with yes or no.

- **E1** I say "tidy up", and the assistant renames, copies and moves without asking back. What it would delete it only names.
- **E2** Afterwards the clips have names that say what a clip is and where it belongs, e.g. `Drums Chorus`.
- **E3** I name a scene once, and the assistant makes a copy of it with the same name when I ask.
- **E4** Clips I want in another scene lie there, sound the same and are gone from the old place.
- **E5** Scenes I told it to delete are gone, everything else is untouched.
- **E6** Before it starts there is a safety copy that I can open on the MPC, with everything as it was before.
- **E7** At the end I am told what was done and what was not.

## Facts

From the SDK (MPC 3.11) and the program of 3.10.1.12, read 2026-12-29:

- `mpc.clipMatrix.SetClipName(column, row, name)` renames a clip; `write_clip` uses it for its own clips.
- `DeleteRow(row)` deletes a scene with all its clips, the rows below move up (User Guide 3.10.1, p. 173); `DeleteClip` deletes one clip.
- **The name of a scene cannot be set by a script.** For a row there are only `SetRowColour` and `SetRowTempoTrigger`;
  `sceneProperties[row].Name` is read-only. `CopyRow(fromIndex, toIndex)` and `InsertRows(rowIndex, numRows)` take no name. The list is
  the same in both versions, so nothing was removed. The app has the command (`SetClipRowNameCommand`), but does not offer it.
- **A script can open the window, not fill the field** (040/Q9, tried on the device): `RequestModeChange("Row Settings")` opens it, but it
  names no buttons to press. Setting the name directly fails as read-only (040/Q7b).
- On the device: hold the Row Launch button, Settings, field Name (p. 173 and 174).

## Open questions

- **Copying a scene with its name** (user, 2026-12-29). The user makes a scene once and names it, e.g. `Verse`, empty in the template or
  with clips; the assistant copies it when another one is needed. `CopyRow` takes clips and name along in one undo step
  (040/Q7, Q8). To settle:
  - The target: only an empty row, or a new one by `InsertRows`; never over clips.
  - What is not tried yet: T1 and T2 below.
- **Safety copy** (D3, D6). Where does the folder lie, so that the user can open a copy on the MPC like any project? Is there
  enough room, and does `project.Save(path)` leave the open project where it is? The script writes to one path only today; ADR 0009 has to be amended.
- **Moving** (D2). T3 below. What happens to a clip that is used elsewhere?
- **Is it still unchanged?** (D4) By which signs does the tool see that the user has edited a clip or scene it made: the number of
  events (`GetSize()`), or the notes from a fresh copy?
- **The right clip.** Clips move while the user works. The command names track, scene **and** the old name, and the script
  refuses when the name does not match. A scene to delete: its name and its clips have to match as well.
- **Order.** Rename first, delete afterwards from the bottom up, so that the numbers stay right?
- **One command or several?** A list in one command (all or nothing) or one call per clip.
- **Other names in use.** Arrangement clips and master tracks: left out?

## Device checks

**Done** (2026-12-29, firmware 3.11.0.12, one empty clip on a drum track), details in [040](../040-lua-api-probe/requirements.md#outcome):
`CopyRow` takes the name along; renaming a clip, copying, inserting and deleting a scene are one undo step each; the name of a
scene cannot be written.

**Planned**, before the requirements are finished. In a copy of a real song with drum, plugin and audio tracks, never in the song itself;
the user opens it and says yes before the script goes onto the MPC. After each step the copy of the project is read and compared.

| No. | Question                                                                | Good if                                                           | For    |
| --- | ----------------------------------------------------------------------- | ----------------------------------------------------------------- | ------ |
| T1  | `CopyRow` of a scene with clips on drum, plugin and audio tracks        | Notes, length, loop and automation are the same in the copy       | Copy   |
| T2  | `CopyRow` of an empty, named scene                                      | The new row has the name                                          | Copy   |
| T3  | `CopyClip` into another scene of the same track, drum, plugin and audio | As T1; the clip keeps its name                                    | D2     |
| T4  | `DeleteClip` and `DeleteRow` with notes, then Undo on the MPC           | Everything is back, notes included                                | D4, D5 |
| T5  | `project.Save(path)` into the folder of the safety copies               | The open project keeps its name and path; time and size are noted | D3     |
| T6  | The user opens the safety copy on the MPC                               | It opens with all samples and sounds the same                     | D3     |

## Requirements

_Draft, written before the intent was approved: to be checked against it. Becomes final after the device checks T1 to T6._ Decisions with reasons: [decisions.md](decisions.md).

- **No question before it starts** (D10). The steps run as one list, one tidying (D8).
- **Deleting** a clip or a scene only when the user has told it to delete that one. What the assistant itself would delete it only names, and
  says which of the clips exist nowhere else (D5, D10). The original of a moved clip is part of the move (D2).
- **Steps:** rename a clip; copy a scene; copy or move a clip into another scene of the same track; delete a clip or a scene.
- **Before the first step:** the state of the MPC (D9), then the safety copy (D3, D6). Without it nothing is changed.
- **Each step names its target twice:** by place (track, scene) and by the present name. If they do not match, the step is refused
  and the tool stops.
- **Occupied slots and scenes with clips are never overwritten.** Moving: copy, compare, then delete the original (D2).
- **The answer** says per step what was done, where the safety copy lies, and what was not done and why.
- **Taking back** (D4): what the tool made is deleted, if it is unchanged; a rename is set back to the old name.

**Non-goals**

- Setting the name of a scene (D1); changing notes; moving a clip to another track; names of tracks; the arrangement and the
  master tracks; restoring a safety copy by the tool, the user opens it on the MPC.

## Acceptance criteria

- [ ] D1: a clip gets a new name; the scene keeps its own.
- [ ] D2: a moved clip has the same notes, length and loop in the new scene, and the old slot is empty; an occupied target is refused
      and nothing is changed.
- [ ] D3: before the first change there is a new safety copy that the user can open on the MPC; if saving fails, nothing is changed.
- [ ] D4: a scene or clip made by the tool is taken back after other changes too; if the user has edited it, the tool refuses.
- [ ] D5, D10: a scene the user told it to delete is deleted without a question; the answer names its clips that existed nowhere else. After
      "tidy up" alone nothing is deleted, and the answer names what could go.
- [ ] D6: after four tidyings there are three safety copies; nothing else in the folder is touched.
- [ ] D7: a copied scene has the name of its source, its clips the names given in the list.
- [ ] D8, D10: a list runs without a question; if a step fails, the answer says what was done and what not.
- [ ] D9: refused with the reason while the MPC plays, records or shows a dialog.
- [ ] A step whose name does not match what lies there is refused.

## Outcome

_After the build: findings, deviations._

## Input for the grill phase

Moved from the follow-ups on 2026-12-29, nothing decided:

### Take back with DeleteClip

008: take back with `DeleteClip` instead of, or after, the undo. Now `take_back_clip` goes back in the history to the
position before the write and refuses after any other change (Undo, a change by the user, a restart of the app);
the clip then stays, though the user still wants it gone. The clip is ours, so deleting it by `DeleteClip` (one
undo step, works: device check of 008) would do when the history changed, if the slot still holds the clip that was
written (record of column, row, number of events). Risk: the user has edited that clip meanwhile. Open is only the
decision when to delete and when to refuse. User (2026-12-20), not tried now.

### 007: no check of free room on /nvme

007: no check of free room on `/nvme` before the copy (up to 470 MB there, next to the user's MPC Documents).
`df` in the shell script, refuse when it is too little; or 033. (AI review of 007, 2026-12-20)

### Asking before a change, and switching it off

In a spec of its own for all changes: [062](../062-permissions/requirements.md) (user, 2026-12-29).
