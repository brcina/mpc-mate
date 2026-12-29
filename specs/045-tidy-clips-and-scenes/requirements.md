# 045 Tidy clips and scenes

**Area:** both · **Version:** v2 · **Depends on:** 008, 035 · **Design:** –

## Goal

The assistant renames clips and deletes scenes in the open project after the user has said yes, and it can be undone. From daily
use (2026-12-29).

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
  - The copy has the same name, a script cannot make it `Verse 2`. Then a name alone does not say which scene is meant: ask,
    or name the number as well. The clips can be told apart by their names (`Drums Verse 2`).
  - The target: only an empty row, or a new one by `InsertRows`; never over clips.
  - What is not tried yet: T1 and T2 below.
- **Safety copy** (D3, D6). Where does the folder lie, so that the user can open a copy on the MPC like any project? Is there
  enough room, and does `project.Save(path)` leave the open project where it is? What counts as one tidying (proposal: the list
  the user said yes to)? The script writes to one path only today; ADR 0009 has to be amended.
- **Moving** (D2). T3 below. What happens to a clip that is used elsewhere?
- **Is it still unchanged?** (D4) By which signs does the tool see that the user has edited a clip or scene it made: the number of
  events (`GetSize()`), or the notes from a fresh copy?
- **The right clip.** Clips move while the user works. The command names track, scene **and** the old name, and the script
  refuses when the name does not match. A scene to delete: its name and its clips have to match as well.
- **Order.** Rename first, delete afterwards from the bottom up, so that the numbers stay right?
- **While playing.** Refuse, like `write_clip`? A rename may be harmless, not tried.
- **One command or several?** A list in one command (all or nothing) or one call per clip.
- **Other names in use.** Arrangement clips and master tracks: left out?

## Device checks

**Done** (2026-12-29, firmware 3.11.0.12, one empty clip on a drum track), details in [040](../040-lua-api-probe/requirements.md#outcome):
`CopyRow` takes the name along; renaming a clip, copying, inserting and deleting a scene are one undo step each; the name of a
scene cannot be written.

**Planned**, before the requirements are finished. In a copy of a real song with drum, plugin and audio tracks, never in the song itself;
the user opens it and says yes before the script goes onto the MPC. After each step the copy of the project is read and compared.

| No. | Question                                                                | Good if                                                                    | For    |
| --- | ----------------------------------------------------------------------- | -------------------------------------------------------------------------- | ------ |
| T1  | `CopyRow` of a scene with clips on drum, plugin and audio tracks        | Notes, length, loop and automation are the same in the copy                | Copy   |
| T2  | `CopyRow` of an empty, named scene                                      | The new row has the name                                                   | Copy   |
| T3  | `CopyClip` into another scene of the same track, drum, plugin and audio | As T1; the clip keeps its name                                             | D2     |
| T4  | `DeleteClip` and `DeleteRow` with notes, then Undo on the MPC           | Everything is back, notes included                                         | D4, D5 |
| T5  | `project.Save(path)` into the folder of the safety copies               | The open project keeps its name and path; time and size are noted          | D3     |
| T6  | The user opens the safety copy on the MPC                               | It opens with all samples and sounds the same                              | D3     |
| T7  | `SetClipName` while the MPC plays                                       | No interruption that can be heard; only needed if it shall be allowed then | –      |

## Requirements

_Open: outcome of the grill phase._

## Acceptance criteria

- [ ] To be set in the grill phase.

## Outcome

_After the build: findings, deviations._
