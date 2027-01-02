# 045 Tidy clips and scenes

**Area:** both · **Version:** v2 · **Depends on:** [062](../062-permissions/requirements.md) (permissions),
[051](../051-clips-by-name/requirements.md) (the overview names every clip), [065](../065-e2e-screenshot/requirements.md) (pictures of the screen) · **Design:** –

## Goal

The assistant has the tools to tidy up the open song: rename, colour, copy, move, delete. The tool gives the abilities and the protection; what is
named how and what may go is decided in the conversation (D14).

## Expectations

From [intent.md](intent.md), same numbers.

- **E1** It renames clips and tracks.
- **E2** It moves or copies a clip into another scene. The clip sounds the same there.
- **E3** It copies a scene, name included.
- **E4** It gives a scene or a track a colour.
- **E5** It deletes clips and scenes.
- **E6** Before anything is changed there is a safety copy that I can open on the MPC, with everything as it was before.
- **E7** Nothing is overwritten, and if something no longer lies where the assistant thought, it stops there.

## Can it be met?

| Expectation | Answer                                                                                                                                                                                                                                     |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1          | Clips: yes, `SetClipName` (008, 040). Tracks: `unknown`, `SetTrackName` is in the SDK, not tried (T5).                                                                                                                                     |
| E2          | Probably: `CopyClip` takes notes, ratchets and automation along (040/Q10). Settings per note, loop, launch settings and audio clips: `unknown` (T1, T2).                                                                                   |
| E3          | Probably: `CopyRow` takes the name along (040/Q7), tried with one empty clip only. Full scenes, colour and the target: `unknown` (T3).                                                                                                     |
| E4          | Yes: `SetRowColour` and `SetTrackColour` work, a single clip cannot be coloured (T4, run on 2026-12-30).                                                                                                                                   |
| E5          | Yes: `DeleteClip` (008), `DeleteRow` (040/Q8). With notes and at the smallest number of scenes: `unknown` (T6).                                                                                                                            |
| E6          | Yes: `Save` leaves the open project alone (007), and a renamed copy opened on the MPC with its samples (038, checked by the user).                                                                                                         |
| E7          | Yes for the check before the list: names and contents are in the copy. A change by the user while the list runs shows in the number of undo steps, with the known gap of 008/D15; whether each of our steps counts as one: `unknown` (T7). |

## Device checks

**T4 run on 2026-12-30** ([results](#t4-results-2026-12-30)); T1 to T3 and T5 to T7 not run. All in the test project, never in a song; script to start from:
[`040/tools`](../040-lua-api-probe/tools/README.md), for T4 the one on the local branch `research/045-colours-clip-names`. Before and after each step a copy of the project is
saved and both are compared in all fields. Raw output goes into this folder.

### T1 Does a copied clip arrive complete? (E2)

- _Trial:_ `CopyClip` into an empty slot of another scene, on a drum, keygroup, plugin, MIDI and CV track. The clip has settings per note, ratchet, probability, a muted note, automation of
  track, program and pad, a loop other than its end, and launch settings of its own; one more clip has its loop off.
- _Yes, if_ every field of the clip is equal, name and colour aside. _No, if_ one is missing or different.
- _If no:_ what can be set by script is set afterwards. Otherwise a clip with such content is refused, and that goes to the user.

### T2 And an audio clip? (E2, E5)

- _Trial:_ an audio track with a recording as a clip. Is it in the saved copy (this is also 051/Q1)? Then `CopyClip` and compare as in T1.
- _Yes, if_ both clips are in the file and equal, the reference to the recording included.
- _If no:_ moving an audio clip is refused, as the tool cannot check it (D21), and that goes to the user.

### T3 Where does a copied scene land? (E3, E7)

- _Trial 1:_ `CopyRow` of a scene with clips on all types of track, a name and a colour, to an empty scene. _Good, if_ the number of scenes is the same and the target has the clips, name and colour.
  If there is one scene more, `CopyRow` inserts and the scenes below have moved.
- _Trial 2:_ the same to a scene that holds a clip. The clip is gone: it overwrites. It lies one scene further down: it inserts.
- _Trial 3:_ no empty scene is left: `InsertRows` behind the last one, then `CopyRow`. _Good, if_ there is one scene more, and none has moved.
- _Trial 4:_ an empty scene with a name. _Good, if_ the copy is there with this name.
- _If trial 3 fails:_ the call is refused with "no empty scene", and the user adds one by hand.

### T4 Do the colours arrive, and what do they do to clips? (E4)

From the user's comments on the card (2026-12-30). A clip has a colour of its own or `As Track` (User Guide 3.10.1). In all sample projects on the laptop the colour of
every clip is `0`, so `0` is presumably `As Track`. Three colours that can be told apart: track `0xFF1133EE`, scene `0xFFEE3311`, clip `0xFF11EE33`.

| No. | Trial                                                                                                                                   | How the answer is recognised                                                                                                                                                                           |
| --- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| T4a | `SetRowColour` on a scene, `SetTrackColour` on a track                                                                                  | File: `optionalColour` or `colour` is the value without its first byte. Picture: the scene or track has the colour. Another value in the file: the MPC picks from a palette                            |
| T4b | `SetRowColour` with `0`                                                                                                                 | `optionalColour` is `0` and the picture shows no colour: a colour can be taken away. Black: it cannot                                                                                                  |
| T4c | A clip with colour `0`, then `SetTrackColour`                                                                                           | Picture: the clip changes with the track; file: its colour stays `0`. Also note what `GetClipColour` gives before and after. The user expects: it changes                                              |
| T4d | `CreateClip` in a scene without a colour                                                                                                | File: colour `0`, so new clips are `As Track`                                                                                                                                                          |
| T4e | `SetRowColour` with a clip already in the scene; then a clip is copied into it with `CopyClip`, and one is made there with `CreateClip` | For each of the three: file colour `0` and the picture with the colour of the track = not changed; the scene's colour in one of them = changed. The user expects a change, at least for the copied one |
| T4f | Assign `Colour` of `dev.clipMatrixAperture.clipProperties[0][0]`, inside `pcall`, with a clip there                                     | An error such as `cannot write to a readonly property`: no. No error: only `GetClipColour`, the file **and** the picture count, as an assignment can change just the table (040/Q7b)                   |

- _If T4a fails:_ E4 cannot be met for scene or track, and that goes to the user.
- _If T4e shows a change:_ the answer of the tool says that the clips of the scene changed too, and a colour of a clip chosen by hand is not lost without a word.
- _If T4f works:_ the intent says that the assistant cannot colour a single clip. The user decides whether it is added.

#### T4 results (2026-12-30)

MPC Live III, firmware 3.11.0.12, test project. Trial script over USB MIDI, `GetClipColour` and `GetTrackColour`, a saved copy of the project, pictures of the screen
([`device/`](device/), steps and answers in [`output.txt`](device/output.txt)).

| No. | Answer                                                                                                                                                                                                                                                                                                                                                             |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| T4a | **Yes.** `mpc.clipMatrix.SetRowColour(row, 0xFFEE3311)` and `mpc.tracks.SetTrackColour(trackName, 0xFF1133EE)` set the colour ([picture](device/t4-3-scene-colour-clips-unchanged.png)). In the file the track has the value without its first byte (`0x1133EE`), the scene the whole value (`0xFFEE3311`); the scenes of the project before had theirs without it |
| T4b | **Yes** by the picture: after `SetRowColour(3, 0)` the scene is black ([picture](device/t4-1-scene3-without-colour-new-clip.png)). The file was not read in this state                                                                                                                                                                                             |
| T4c | **Yes, the clip follows the track.** `GetClipColour` gives the track's colour, before `0x00FF0000`, after `0xFF1133EE`; the colour in the file stays `0` ([picture](device/t4-2-track-colour.png))                                                                                                                                                                 |
| T4d | **Yes:** a new clip has colour `0`, `As Track`                                                                                                                                                                                                                                                                                                                     |
| T4e | **No change** of any clip: the one that was there, the one copied in with `CopyClip` (from another track), the one made with `CreateClip`. All three: colour `0` in the file, the track's colour on the screen ([picture](device/t4-3-scene-colour-clips-unchanged.png))                                                                                           |
| T4f | **No.** `clipProperties[1][3].Colour = 0xFF11EE33` gives no error but only replaces the entry of the Lua table: `GetClipColour`, the file and the screen are unchanged ([picture](device/t4-4-after-assign.png)). `Colour` is a plain number, `.Colour.value = …` fails. The same for `[0][0]`                                                                     |

Seen on the way, for T7 and the design:

- `CreateClip`, `CopyClip`, `SetRowColour`, `SetClipName`, `InsertRows`, `CreateMidiTrack`, `CreateAudioTrack`: one undo step each. **`SetTrackColour` adds none**, so
  `Undo` does not take a track colour back.
- **The undo history ends at 512 steps:** `NumCommands()` stays at 512, older steps cannot be undone.
- `CopyClip` works from a track to another track of the same type; the copy keeps the name.
- By hand the dialog "Row Settings" has a button `Apply to Clips` ([picture](device/t4-5-row-settings-apply-to-clips.png)). The API has no call for it; not tried.

For E4: scenes and tracks can be coloured, single clips cannot.

### T5 What hangs on the name of a track? (E1)

The project file points to tracks by name: clips, the state of playback and the Q-Link assignments (seen in Tuzla 1).

- _Trial 1:_ `SetTrackName` on a track with clips in scenes and in the Arrange, with a knob assigned to it in the Q-Link project mode. _Good, if_ the only difference in the file is the new name, in all of these places, and the
  knob still moves the parameter after the saved copy has been read again. _Bad, if_ the old name is left somewhere.
- _Trial 2:_ the name of another track. Refused, changed (`Bass 1`) or taken twice? Whichever: the tool refuses before (D24).
- _Trial 3:_ 64 characters, umlauts. _Good, if_ the name comes back the same.
- _If trial 1 is bad:_ a track with such an assignment is refused with the reason, and that goes to the user.

### T6 Does deleting take only what was meant? (E5)

- _Trial:_ `DeleteClip` and `DeleteRow` with notes, on a scene in the middle, on the last one, on the selected one, and with only the 8 scenes of a new project.
- _Good, if_ all other clips, scenes, names, colours and the Arrange are equal and only the scenes below have moved up. Note how many scenes there are afterwards.
- _If a scene cannot be deleted at 8:_ it is emptied, and the answer says so.
- _Part answered by [069/T2](../069-several-clips-at-once/decisions.md#device-test-t1-to-t4) (2027-01-01):_ added empty scenes at the end go without a trace, apart from the selection.
  Still open: notes, a scene in the middle, fewer than 8 scenes.

### T7 Does each step count as one? (E7)

- _Trial:_ in T1 to T6 `mpc.commandManager.NumCommands()` is noted before and after each call.
- _Good, if_ each call adds exactly one, and a change by hand adds one as well. Otherwise the number each call adds is what the tool expects.
- _Note from [066](../066-take-back-full-history/decisions.md) (2026-12-30):_ with a full history the number stays at 512 and shows no change by the user. 066 itself no longer reads the history (066/D9)
  and leaves no step waiting for Redo. To be settled in the design of 045.

**Known already:** a safety copy under another name opens on the MPC (038). Not checked: how long saving takes for songs above 169 MB of samples (4.3 s there).

## Requirements

Decisions, with reasons: [decisions.md](decisions.md). Changes [ADR 0004](../../docs/adr/0004-write-only-to-new-clips.md) (existing clips are never modified) and
amends [ADR 0009](../../docs/adr/0009-read-the-open-project-from-a-copy.md) (a copy may stay on the MPC, D16); both are written with the design.

### Order of a list

```mermaid
flowchart TD
  A[Assistant hands over a list] --> B{MPC stands still,<br/>no dialog, enough room?}
  B -- no --> X[Nothing changed, reason]
  B -- yes --> C[Save the project]
  C --> D{Copy complete?}
  D -- no --> X
  D -- yes --> E{Everything as read,<br/>all targets free?}
  E -- no --> Y[Copy removed,<br/>nothing changed, reason]
  E -- yes --> F[Keep it as the safety copy]
  F --> G[Rename, colour, copy]
  G --> H{Anything moved?}
  H -- no --> K[Delete what the list names]
  H -- yes --> I{Copies equal,<br/>nothing else changed?}
  I -- yes --> J[Delete the originals] --> K
  I -- no --> Z[Stop: originals stay]
  K --> L[Say what was done]
```

### What a list can hold (D8)

| Step         | Names                                                            | Result                                                          |
| ------------ | ---------------------------------------------------------------- | --------------------------------------------------------------- |
| Rename clip  | track, scene, new name                                           | only the name is different                                      |
| Rename track | track, new name                                                  | only the name is different, wherever the project uses it (T5)   |
| Colour scene | scene, colour                                                    | the scene has the colour                                        |
| Colour track | track, colour                                                    | the track has the colour                                        |
| Copy clip    | track, scene, target scene; a new name if wanted                 | the clip lies in both scenes                                    |
| Move clip    | as copy                                                          | the clip lies only in the target scene                          |
| Copy scene   | scene; target scene if wanted; new names for its clips if wanted | a scene with the same name and clips; without a target: D22     |
| Delete clip  | track, scene                                                     | the slot is empty                                               |
| Delete scene | scene                                                            | the scene and its clips are gone, the ones below move up by one |

- One list is one tidying with one safety copy (D6). At least 50 steps fit into it.
- Every place means the state before the list; the tool chooses the order (D18).
- Names have 1 to 64 characters and no control characters (as 008). Clips may share a name, tracks may not (D24).
- A colour is given as red, green and blue. Taking a colour away waits for T4b.
- A copied scene has the name, colour and tempo of its source. Its clips keep their names unless the list gives new ones (D7).

### Refused before the first step (D9, D19, D20)

Nothing is changed, and all reasons found are named at once:

- The MPC plays or records, a dialog is open, or the read-only mode is on (as 008/D8, 008/D16).
- Less than 1 GB is free on the internal drive (D25), saving fails, or the copy is not complete (samples missing).
- A clip, scene or track of the list is not there, or not as the assistant read it: another name, another content, or another song is open.
- A target slot holds a clip, also an empty one, or a target scene is in use (D22).
- Two steps get in each other's way: the same target twice, two new names for one thing, a clip renamed and deleted, a target in a scene that the list deletes.
- A clip of the Arrange, a master track, another track as the target.
- A list that changes nothing: the answer says so.

A clip may be copied out of a scene that the same list deletes.

### While the list runs (D2, D21)

- Right before the first step and before each deletion the script checks that nobody else has changed anything since. Otherwise it stops.
- Moved clips are read back from a further copy of the project and compared with the original in everything except name and colour. Only then the originals are deleted. If one differs, no original is
  deleted.
- If a step fails, the tool stops. It does not turn back what is done, and names what was done, what not, and the safety copy.
- What the list does not name stays: all other clips, notes, automation, the Arrange, and the selection on the MPC (as 008/D13), as far as it still exists.

### The safety copy (D3, D6, D16, D17)

- It holds the project with its samples as it was before the list, unsaved changes included.
- It lies in a folder of its own on the internal drive, where the user can open it under Places > Internal. Its name holds the song, date and time.
- The last three are kept. The oldest goes only when the new one is complete. Never deleted: a copy the user has saved again, one that is open, and anything the tool did not make.
- A refused list leaves none. `mpc-mate list` does not show the copies.

### The answer

It holds the facts, so that the assistant can report and put things back (D14, D23): per step what was done, with the old name, old colour or old place; the scenes that have a new number; what was
not done and why; the safety copy. For something deleted it says whether a clip with the same notes still exists elsewhere (D5). If the tempo of the target scene differs from the old one, it says so (D26).

After a list the next reading takes a new copy (051/D11).

Wording and syntax are for the design:

```text
$ mpc-mate tidy list.json
Safety copy: Internal > mpc-mate-copies > Berlin-36 2026-12-30 14-32-05
Renamed: Bass, scene 3, "Bass 2" is now "Bass Chorus".
Moved: Lead "Lead Bridge", scene 2 to scene 4.
Copied: scene 1 "Verse" to scene 6 "Verse" (4 clips).
Deleted: scene 5 "Test" (2 clips). "Pad 3" existed nowhere else. Scene 6 is now scene 5.

Nothing changed: Bass, scene 3 holds "Bass Verse", not "Bass 2". Read the song again.
Nothing changed: Lead, scene 4 is not empty ("Lead 3").
Nothing changed: the safety copy could not be saved (300 MB free, 1 GB needed).
Stopped after 3 of 5 steps: the song was changed on the MPC in the meantime. Not done: …
```

### What the assistant is told

In the tool descriptions, as hints and not as promises of the tool (D14). What the user says counts more.

- "Tidy up" alone means naming clips that the user has not named (D11). Names are part, then scene: `Bass Chorus`; the part comes from the scene or the user, never from a guess (D12, D1).
- Do not ask before a change. Delete only what the user told you to delete; what else could go you only name (D10).
- Afterwards say briefly what was changed and what not.
- The name of a scene cannot be set, nor the colour of a single clip; the user does both on the MPC.

**Non-goals**

- Setting the name of a scene; colouring a single clip (unless T4f works and the user wants it); changing notes ([049](../049-change-notes-in-clips/requirements.md)).
- Moving a clip to another track; clips of the Arrange; master tracks; deleting tracks.
- Swapping two clips in one list (D18).
- Restoring a safety copy by the tool: the user opens it on the MPC.
- A command of its own for taking back (D23).
- Guaranteeing how names are chosen or that only what the user named is deleted: that is the assistant's part (D14).
- Finding the originals of 049 under a new track name or a new place: they stay under the old one (049/D21).
- Working while the MPC plays.

## Acceptance criteria

End-to-end test (`e2e`) on the MPC in the test project, compared by copies saved before and after. "All else equal" means every field of the project the list does not name. `npm test` with a made-up MPC where
the real one cannot be brought into that state.

Abilities:

- [ ] A clip gets a new name, all else equal, the name of the scene included (E1; D1) · e2e.
- [ ] A track gets a new name; its clips, the Arrange and a Q-Link assignment belong to it as before, all else equal (E1; D15) · e2e; waits for T5.
- [ ] The name of another track is refused (E1; D24) · e2e.
- [ ] A clip is copied, and one is moved, on each type of track: equal in everything but name and colour, the old slot full or empty (E2; D2) · e2e; waits for T1, audio for T2.
- [ ] A clip moved to a scene with another tempo is reported with it (E2; D26) · `npm test`: calculation only.
- [ ] A scene is copied with name, colour and clips, behind the last one in use, to a place named, and when no empty scene is left; clips get the names given (E3; D7, D22) · e2e; waits for T3.
- [ ] A scene and a track have the colour given, in the file and in a picture (E4; D13) · e2e; the assistant looks at the picture; waits for T4.
- [ ] A clip is deleted, and a scene in the middle and the last one; the scenes below move up, all else equal (E5; D5) · e2e; waits for T6.
- [ ] The answer says of a deleted clip whether the same notes exist elsewhere (E5; D5) · `npm test`: calculation only.
- [ ] One list with every kind of step gives the result described, whatever the order of its steps (E1 to E5; D8, D18) · e2e with one order, `npm test` with others.

Safety copy:

- [ ] After a list there is a new safety copy; its content is equal to a copy saved right before, unsaved changes and samples included (E6; D3, D16) · e2e.
- [ ] It opens on the MPC (E6; D16) · e2e: the test loads it by script and compares; that it shows under Places was seen in 038.
- [ ] After four lists there are three; one saved again and a file not made by the tool are still there (E6; D6, D16) · `npm test` of the shell script in a folder on the laptop, as in 038; e2e for two lists.
- [ ] If saving fails, samples are missing or the room is too small, nothing is changed (E6; D3, D25) · e2e with the limit set above the free room; the others `npm test`.
- [ ] A refused list leaves no new safety copy and deletes no old one (E6; D17) · e2e.

Protection:

- [ ] A list with an occupied target slot, or a scene in use as the target, is refused; project unchanged (E7; D2, D22) · e2e.
- [ ] A clip renamed, changed in its notes or moved after reading is refused, also if another one of the same name lies there; a change elsewhere does not stop the list (E7; D20) · e2e.
- [ ] One bad step among good ones: nothing is changed, and all bad steps are named (E7; D19) · e2e.
- [ ] Each conflict within a list named above is refused (E7; D18) · `npm test`: calculation only.
- [ ] A change by the user before the first step, or between copy and deletion of a move: the tool stops and the original is still there (E7; D21) · `npm test`: the moment cannot be hit on the real MPC.
- [ ] A copy that differs from its original: no original is deleted, and the answer says what differs (E2, E7; D21) · `npm test`: the real MPC does not copy wrongly on demand.
- [ ] A step that fails in the middle: the answer says what was done and what not (E7; D8) · `npm test`, for the same reason.
- [ ] A playing MPC is refused with the reason, project unchanged (E7; D9) · e2e; recording, dialog and read-only mode: `npm test`.
- [ ] The selection on the MPC is as before (E7) · e2e, read by script.

Texts:

- [ ] From the answer alone a rename, a colour, a move and a copied scene are put back with a second list; the project is as before (E1 to E5; D4, D23) · e2e; a scene that had no colour waits for T4b.
- [ ] Tool descriptions, instructions of the server and [usage](../../docs/usage.md) hold the hints above, and nowhere that existing clips are never touched (D10 to D12, D14) · `npm test`: texts only.

No criterion checks how the assistant names, reports or decides what to delete: these are not promises of the tool (D14).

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
