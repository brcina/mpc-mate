# 069 Several clips at once: decisions

One entry per decision, numbered D1, D2, … and never renumbered: other files refer to them (`NNN/D1`). Newest at the bottom.

## Challenge

- **What do we gain?** One request for a whole frame, taken back together, and less waiting. It hardly saves tokens: the assistant still gives the notes; repeated bars are 056/D11.
- **Another clean way that costs less?** Writing the clips one after the other works today, but only the last one can be taken back.
- **If we do nothing?** Nothing breaks; a frame of eight clips stays eight requests to the tool.
- **Conflicts with something we decided?** Extends 008/D5 (one clip per command). Taking back has to fit 066/D9 and D15 (delete after comparing, no Undo), which know one clip only.

## Grill phase (user, 2027-01-01)

- **D1 For the frame of a song**, several scenes and tracks with one request, not for speed alone.
- **D2 A failed clip does not take the others with it.** It is loaded once more, then deleted and named. Instead of all or nothing, as the assistant first proposed: _because_ only one
  empty clip is left over, and good clips need not be thrown away. What can be seen beforehand is refused before the first load.
- **D3 Taking back only as a whole,** and only if none of the clips was changed since.
- **D4 Occupied places: nothing is written, all of them are named with their clips.** The user says which may go, the assistant deletes them (045/E5, D10) and writes. 069 does not wait for 045.
- **D5 Missing scenes are not added by the tool on its own.** It names them; after the user's yes the assistant adds them and writes. Instead of adding them at once and saying so.
- **D6 New scenes only at the end** (proposed by the assistant, not objected to): _because_ in between, the numbers of the scenes below would change.
- **D7 After 056, a spec of its own.** Said of 068, which was merged into 056 afterwards (056/D9).
- **D8 Empty scenes that were added go when taking back** (assistant, the user has not answered it; approved with the intent or not).

## Device test

MPC Live III, firmware 3.11.0.12, 2027-01-01, project `mpc-mate-test`, trial script, removed afterwards.

- **Loading without a click works:** `SelectClip(column, row)`, then `mpc.project.Load(file)`, several times in one call of the script. 8 clips on 6 tracks (Drum, Keygroup, Plugin, MIDI) in 8 scenes,
  576 notes, about 0.25 s. The saved project has all of them in the right place with the right length.
- **Size:** 1024 notes in one clip about 0.1 s, 4096 about 0.25 s. The transfer of the files is not measured.
- **An error is not reported:** for a broken, empty or missing file `Load` says `true`, without a dialog, and an empty slot gets a clip without notes, named after the file. The next loads go on.
  It is seen by comparing the number of events right after the load.
- **Audio track:** an error dialog opens and the call hangs until somebody presses OK. So the type is checked before the first load.
- **Undo:** every load is one step; `UndoToIndex` took back all clips at once and gave an overwritten clip its old notes.
- **From before:** `InsertRows` adds empty scenes, named by their number (040).
- **Not checked:** loading while the MPC plays (the tool refuses that today). More than 8 clips and CV tracks in a batch: [T3](#device-test-t1-to-t4).

## Device test T1 to T4

MPC Live III, firmware 3.11.0.12, 2027-01-01, project `mpc-mate-test` (8 scenes, all empty, arrangement without notes; tracks Drum, 3 Plugin, Keygroup, MIDI, CV, Audio). Trial script of
[tools/trial](../../tools/trial/README.md), code under the tag `archive/069-several-clips-at-once`, removed afterwards. Each state was saved as a copy and compared value by value.
Raw output: [device/output.txt](device/output.txt).

- **Rows:** row 0 is the arrangement, so `GetRows()` is 9 with 8 scenes. Scene n is row n.
- **T1:** `InsertRows(9, 1)`, and from the same start `InsertRows(9, 4)`: 1 and 4 scenes behind the last one, named by their number, with a colour. Nothing else differs (the list of row
  assignments grows with the scenes). One undo step per call.
- **T2:** `DeleteRow` from the last scene upwards, one step per scene, the selection on a scene to be deleted. Difference to the copy from before: only the selected clip, the selected
  track and its record arm. The selected row stays on the number of a deleted scene (12 with 8 scenes), so the script has to select again afterwards.
  Not tried: scenes in the middle, scenes with clips, an arrangement with notes.
- **T3:** 32 clips on 7 tracks (CV included) in 5 scenes, each 16 beats, all with name, length and notes in the saved copy.

  | Notes per clip | Files   | Transfer (one SSH call, Wi-Fi) | Script (load, count events, set length) | Together |
  | -------------- | ------- | ------------------------------ | --------------------------------------- | -------- |
  | 64             | 0.24 MB | 0.42 s                         | 0.60 s                                  | 1.0 s    |
  | 256            | 0.96 MB | 1.05 s                         | 0.86 s                                  | 1.9 s    |

  Measured once each. Not in the time: the request over SysEx, the checks before the first load, noting the clips for taking back (066).

- **T4:** 4 notes in the first beat, `Load`, then `SetClipEnd` and `SetClipLoopEnd`: lengths 2, 6, 64 and 256 beats are in the saved copy, start 0, 4 notes.
- **Undo steps:** 3 per clip (load, clip end, loop end), 96 for 32 clips. Matters for a full history (066).
- **Trial trap:** a script has no `io` library, so the list of files came with the message.

## Discussion about taking back (user, 2027-01-01)

- **D9 Taking back follows [066/D24](../066-take-back-full-history/decisions.md):** several requests, newest first; a change that can be seen is a warning the user may overrule. Replaces D3. Added scenes are
  deleted with `DeleteRow`, only if empty, not by Undo. So 069 is built after 066. That `DeleteRow` leaves all other scenes as they are is not checked yet (045, T6).
- **D10 Occupied places are only named.** Replaces the part of D4 where the assistant deletes what the user says may go: deleting is [045](../045-tidy-clips-and-scenes/intent.md), which 069 does not wait for.

## Requirements (assistant, 2027-01-01, the user has not seen them)

- **D11 A tool of its own, `write_clips`,** beside `write_clip`. Instead of a list in `write_clip`: _because_ its fields for one clip, copies among them, stay as they are.
- **D12 Every clip of a request has a name.** _Because_ new scenes have only numbers (intent), and taking back knows its clip by the name (066/D24).
- **D13 Several clips always go as files over SSH,** also with few notes. Instead of the threshold of 056/D10: _because_ over SysEx each clip is a request of its own, and
  then not all places are checked before the first write.
- **D14 A refusal names every place that does not work,** of all reasons. _Because_ otherwise the user learns one per try.
- **D15 A clip that is gone does not stop taking back** (proposed by the assistant; the user agreed, 2027-01-01).
- **D16 Adding scenes is part of the request** (`addScenes`), not a tool of its own. _Because_ taking back then knows which scenes belong to it (E7).
- **D17 Added scenes go only while no scene was added or deleted since.** _Because_ new scenes have no name: after that the script cannot tell which ones were added.
- **D18 The selection may get lost when taking back removes scenes** (user, 2027-01-01): a deleted scene is mostly the selected one.
