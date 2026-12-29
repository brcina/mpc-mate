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
- **A script can reach the window, not the field.** `RequestModeChange("Row Settings")` should open the window (popup name in the SDK),
  `mpc.ui.popups.GetButtons()` names its buttons and `PushButton(name)` presses one, `mpc.tui.MouseDown/MouseUp(x, y)` tap the
  screen. No function puts text into a field, so a name has to be tapped letter by letter on the virtual keyboard. The
  result can be checked: `sceneProperties[row].Name` reads the name. Nothing of it tried.
- On the device: hold the Row Launch button, Settings, field Name (p. 173 and 174).

## Open questions

- **Names of scenes by the window.** Does it work by script alone (Q9 of 040), without the network screen? Then decide whether
  tapping is reliable enough: the positions of the keys depend on the firmware, the screen is busy meanwhile.
- **Names of scenes by copying.** Does `CopyRow` take the name of the row along (Q7 of [040](../040-lua-api-probe/requirements.md))? Even then
  only names that exist can be copied. Other ways: a request to inMusic, or the
  [screen over the network](../../FOLLOW-UPS.md#operate-the-screen-of-the-mpc-over-the-network), which the user sees as a hack.
- **Undo.** Is a rename one undo step, and `DeleteRow` as well (Q8 of 040)? Many renames are many steps: does the tool take
  them back together, as `take_back_clip` does?
- **Deleting.** May the assistant delete only scenes whose clips all lie in another scene with the same notes, or any scene
  after a yes? Proposal: only such duplicates at first.
- **The right clip.** Clips move while the user works. The command names track, scene **and** the old name, and the script
  refuses when the name does not match. A scene to delete: its name and its clips have to match as well.
- **Order.** Rename first, delete afterwards from the bottom up, so that the numbers stay right?
- **While playing.** Refuse, like `write_clip`? A rename may be harmless, not tried.
- **One command or several?** A list in one command (all or nothing) or one call per clip.
- **Other names in use.** Arrangement clips and master tracks: left out?

## Requirements

_Open: outcome of the grill phase._

## Acceptance criteria

- [ ] To be set in the grill phase.

## Outcome

_After the build: findings, deviations._
