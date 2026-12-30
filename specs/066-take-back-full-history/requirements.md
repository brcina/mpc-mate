# 066 Take back full history

**Area:** both · **Version:** v2 · **Depends on:** [048](../048-write-on-every-track-type/requirements.md), [056](../056-longer-clips/requirements.md) (same script, D8) · **Design:** [design.md](design.md)

## Goal

"Take back" works for the last write, however long the user has been working in the project.

## Expectations

From [intent.md](intent.md).

- **E1** I can take back the last write, however much was done in the project before.
- **E2** If the clip itself was changed since, it stays and I am told. My other changes stay and do not stop it.

## Cause

Read in `src/mpc/mpcmate.lua`, seen on the MPC in [056, T2](../056-longer-clips/requirements.md#t2-how-many-notes-arrive-in-time-e1-d3).

- The script notes `NumCommands()` before and after a write and goes back with `UndoToIndex(before)`. The MPC keeps 512 steps; from
  then on both numbers are 512, nothing is undone and the answer is `failed reason=still-there`.
- If the history gets full during the write, `before` is too high as well: only a part of the write is undone.
- The check "nothing happened since" compares the same number. With a full history it sees no other change.
- **It has a gap without a full history too:** Undo by the user and then one other change give the same number again. If the notes are
  also as many as before (the last note undone, another one added), the user's note would be taken back with the clip. By the code; the number was seen on the MPC.

## Research

- **E1** Yes. `DeleteClip` removes a clip whatever the history holds: done several times at 512 steps ([raw output](device/output.txt)), one undo step (008).
- **E2** Yes, by comparing: a copy of the project holds the notes, name, length, loop and automation of every clip. How a written clip comes back in it is known for plugin and drum tracks (G1). The script alone cannot tell: it can
  count notes, not read them.

## Open questions

For the MPC, all in the test project, in one sitting. **Not run:** the MPC is used by the build of 048. They have to be answered before "Ready". What each answer changes: [design](design.md#open-on-the-mpc).

| No.    | Question                                                                            | How                                                                                                                                                           | Good, if                                                                                                                                                                                         | Otherwise                                                                    |
| ------ | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| **G1** | How does a written clip stand in the copy, on a drum track and on another one?      | Write notes with all kinds of velocity, places and lengths, equal and overlapping ones; the same on a copy, one note on a note of the original. Save, compare | what differs follows a rule: velocity rounded, fixed values for the fields the tool does not set, on drum tracks automation points 132 and 133 per new note (048: none on keygroup, MIDI and CV) | what follows no rule is left out of the comparison and becomes a named limit |
| **G2** | Does `DeleteClip` remove only the clip, also when it is selected?                   | Copy of the project, delete, copy again; once selected, once not. As [045, T6](../045-tidy-clips-and-scenes/requirements.md)                                  | the copies differ only in this clip                                                                                                                                                              | what else changes goes into the requirements, or the way is decided anew     |
| **G3** | Does one Undo bring the deleted clip back as a whole, also at 512?                  | Delete, `Undo`, save, compare with the copy before                                                                                                            | the same                                                                                                                                                                                         | the answer to the user does not promise it                                   |
| **G4** | Where is the clip after a scene was inserted above it or a track before it deleted? | Write, insert a scene above, save; delete a track before it, save                                                                                             | the clip is as written, one scene further down; the track is found by its name                                                                                                                   | D15 is decided anew                                                          |
| **G5** | When does the MPC write `CurrentProject`?                                           | Note its time; save by hand, load the same project, load another one, "Save As", new project; look after each                                                 | written by each except the plain save                                                                                                                                                            | D14 is decided anew                                                          |

**Known already**, read on 2026-12-30 in files saved earlier by the MPC (firmware 3.11.0.12), nothing new was tried:

- **G1, plugin tracks:** clips the tool wrote in trials of 035, by their names (64 and 256 notes, a copy with one note added). All fields the tool does not set have one fixed value in every note and clip. The velocity is the one sent, stored as a
  32-bit number. No automation. The copy differs from its original only in its name and the added note.
- **G1, drum track:** notes written by script in 040. The same fixed values, and per note the points 132 and 133 (0.5) at its place. If no note is at the start, two more there, marked `invented`. For two equal notes at
  one place the points were missing (their history is not known in full).
- **G1, open:** keygroup, MIDI and CV; velocities other than 90, 100, 110 and 127; overlapping notes; equal notes on a drum track; a song that is not in 4/4 (each clip carries a time signature, all files here have 4/4).
- **G5:** `Save` by script does not touch `CurrentProject`, loading writes it ([007](../007-message-channel-to-script/requirements.md)); "Save As" and the first save write it ([003](../003-cli-fetch-list/requirements.md)). Open: the plain
  save by hand.

## Device checks

MPC Live III, firmware 3.11.0.12, test project, trial script; [raw output](device/output.txt). Tried for the way with Undo (D1 to D7), which D9 has replaced. The facts hold.

| No. | Question                                                             | Answer                                                                                                                                                                                                                                      |
| --- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T1  | How many steps has a write?                                          | A new clip: 3 (clip, end, loop end), also if the length is already the default. Each note 1, the name 1. A copy: 1, name 1                                                                                                                  |
| T2  | Does undoing that many remove exactly the clip, with a full history? | **Yes,** for 3 and 256 notes. 260 steps take about 0.25 s                                                                                                                                                                                   |
| T3  | Can one go back, look, and go forward again if it was wrong?         | **No.** Same project file after tempo, note, velocity, automation and scene colour, but after an inserted scene a colour was different                                                                                                      |
| T4  | Does a step waiting for Redo show other changes?                     | **Yes,** with a full history and without: still there if nothing was done; gone after tempo, new clip, scene colour, inserted scene, and after Undo with a tempo change. Without a full history also after a note and an automation point   |
| T5  | Is the user's Undo seen, though the MPC can still redo then?         | **Yes,** by the name: "Lead 1" instead of ours; after Undo and Redo it is ours again                                                                                                                                                        |
| T6  | Is `NumCommands()` reliable right after a step?                      | **Not always.** Once 513, at the next request 512 again. `CanRedo()` likewise: right after a tempo change still true, at the next request false                                                                                             |
| T7  | Is every note one step, also an equal one?                           | **Yes:** the same note twice, with another velocity and length, overlapping, inside another, beyond the end of the clip, and on a note of a copy. Each also counts in `GetSize()`                                                           |
| T8  | Does a name equal to the default name make a step?                   | **Yes,** and its Undo shows nowhere: name and number of notes stay                                                                                                                                                                          |
| T9  | Does the step waiting for Redo work after a write without a name?    | **Yes,** with a full history and without, also on a copy: name, notes and project file stay the same, a tempo change removes it, after Undo and Redo of the last note it is there again, undoing the counted steps removes exactly the clip |

- T7 to T9 were tried after the requirements review. `SetClipName` on an empty slot raises no error and makes a step too; note 200, a negative place and velocity 2 are taken
  without an error.
- Setting the volume of a track by script made no step and was not seen. By hand it makes one (040).
- After taking back, the project file was the same as before the write (compared once, without a full history). After all trials, those with a full history included, it
  differed from the safety copy only in the selected track.
- A write of 256 notes took 1.4 and 1.5 s with a full history, once 2.2 s. The guess in 056 that a full history doubles the time does not hold in general.
- The test project is as before, except for the selected track and scene, and its history. It is not saved. Script and copies are removed.

## Requirements

Decisions, with reasons: [decisions.md](decisions.md). Changes 008/D15, D17 and D21.

**Taking back**

- The clip written last is deleted if it is as it was written. The number of undo steps, before or since, does not matter (D9).
- Whether it is, is seen in a copy of the project taken after the request, never in an older one (D9). Compared is everything the copy shows of the clip (D16).
- All other changes since the write stay and do not stop it: other clips, tempo, scenes, tracks, sounds, also Undo and Redo as long as the clip is as written (D9).
- If inserted or deleted scenes or tracks have moved the clip, it is found in its new place, as long as it is clear which one it is (D15).
- For a copy, changes of the original do not stop it, if a copy of the project from before the write shows the original as it was (D17).
- It works for every write: with and without a name, with a name that could not be set, with equal and overlapping notes, for a copy with added notes.
- It works after a write whose answer came too late or not at all, if the script carried it out (D18).
- It works on every type of track that can be written to (048).
- It works in a later call of the command line and after a restart of the assistant, as today. After a restart of the MPC app there is nothing to take back, as today.
- As today: one request; refused while the MPC plays, records or shows a dialog; the selection is put back.
- After a successful one a second request says that there is nothing to take back, also if Undo has brought the clip back. After a refusal it can be asked for again.

**The clip stays, nothing is changed, and the answer names the reason**

- The clip was changed, by hand, by Undo or by another tool (E2, D16).
- The original of a copy was changed or removed since, and no copy from before the write shows it as it was (D17).
- The clip is not there any more, or it is not clear which one it is (D15).
- Another project was opened since, or the project was saved under a new name (D14).
- It cannot be told: no copy could be taken or read, the script does not know the name or the number of notes for certain, or the tool has no note of what was written (D4, D18).

**A write that fails** leaves no clip and changes nothing else, also with a full history. The write before it can still be taken back (D12). The same after a refused write (D18).

**A write into the slot of our last clip** says that the last written clip lies there, if name and number of notes fit (D13).

**Answers.** The commands and the parameters stay.

| Case                   | Text                                                                                                                                                                                                                                            |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| taken back             | "Taken back: the clip written last (track Lead, scene 3) is deleted, everything else is as it was. Undo on the MPC brings it back." The last sentence only if G3 is good                                                                        |
| clip changed           | "Not taken back: the clip written last (track Lead, scene 3) was changed since. It stays; delete it by hand if it is not needed."                                                                                                               |
| original changed       | "Not taken back: the clip written last (track Lead, scene 3) is a copy of track Lead, scene 1, and the two do not fit any more: one of them was changed or removed since, and it cannot be told which. It stays." (D19)                         |
| gone                   | "Not taken back: the clip written last is not in its place any more (track Lead, scene 3)." If there are equal ones: "Equal clips lie in scenes 4 and 6; delete the right one by hand."                                                         |
| not clear which        | "Not taken back: scenes were inserted or deleted since, and it is not clear which clip on track Lead was written last (scenes 4, 6). Delete the right one by hand." If there is none: "… and no clip on track Lead is as it was written." (D19) |
| other project          | "Not taken back: since the write a project was opened, or this one was saved under a new name, so it cannot be told whether the clip is the one written. Delete it by hand if it is not needed."                                                |
| cannot be told         | "Not taken back: it cannot be told whether the clip was changed (…). It stays." With the cause in the brackets                                                                                                                                  |
| nothing, state, failed | as today                                                                                                                                                                                                                                        |

- The description of `take_back_clip` and the instructions for the assistant no longer say "if nothing else happened since".
- The [Lua reference](../../docs/lua-api/reference.md) gets the limit of 512 steps, T6 to T8 and the answers to G1 to G5; [usage](../../docs/usage.md),
  [assistant-interface](../../docs/assistant-interface.md), [architecture](../../docs/architecture.md) and [ADR 0010](../../docs/adr/0010-write-clips-through-the-script.md) are adjusted where they describe the way.

**Limits**

- The next Undo of the user after taking back brings our clip back; their own older steps lie behind it and the steps of the write (D9).
- Taking back needs SSH and takes about 1 to 2 s, longer for large songs (D9). Without SSH the clip stays.
- An edit between the copy and the deletion that keeps name and number of notes is not seen (D9).
- A copied clip stays if its original was changed or removed since and no copy of the project from before the write shows it as it was (D17).
- After the first save of a new project and after "Save As" the clip stays (D14).
- After an inserted or deleted scene and another clip made or deleted on the same track the clip stays (D15).
- After a write that failed, the next Undo of the user brings the unfinished clip back (D12).

**Non-goals**

- A longer Undo history, and taking back more than the last write (intent).
- Taking back after a restart of the app, or a clip that was changed; the user deletes it.
- Changing the way 045 and 049 take back.

## Acceptance criteria

Written anew on 2026-12-30 for D9; the numbers do not match the earlier ones in design.md and on the card.

`e2e` is the end-to-end test on the MPC, in the test project. "Full history": two writes of 256 notes before, then `NumCommands()` is 512; the test checks this number first. **"Only the clip is gone":** the test
saves a copy directly before taking back and one after it; they differ in nothing but this clip. **"Nothing changed":** the two copies are the same. A failing test comes before the fix (bug): AK1 and AK3 fail
with the code of today.

- [ ] **AK1** Full history, a clip of the user in another scene; write 8 notes without a name, take back: only the clip is gone (E1; D9) · e2e.
- [ ] **AK2** The same with 256 notes and a name; the answer comes in time (E1; D9) · e2e.
- [ ] **AK3** Without a full history; write, then change the tempo, add a note to a clip of the user and make a new clip; take back: only the clip is gone, the three changes are still there (E2; D9) · e2e.
- [ ] **AK4** Write, insert a scene above the clip, take back: only the clip is gone, the answer names its new scene (E2; D15) · e2e.
- [ ] **AK5** Write, then change one thing of the clip, take back: refused with "was changed since", nothing changed. Once each for: a note added, a note deleted and another one added (same number), another name, another
      length (E2; D16) · e2e.
- [ ] **AK6** The clip in the copy differs in one thing: a note moved by one pulse, its velocity by one step the MPC can store, its length, mute, probability, ratchet or one of its settings (pan, tuning); start, loop, loop on or off; an automation
      point more, fewer, moved or with another value; a field the tool does not know. Each counts as changed, a point of G1 more or fewer by the number of events in the script; `selected`, the setting shown as selected and the rounding do not (E2; D16, D20, D21) · `npm test` with changed copies, as the script cannot
      make all of these edits.
- [ ] **AK7** Full history; write with a name, Undo once, take back: refused, nothing changed. Then Redo once, take back: only the clip is gone (E1, E2; D16) · e2e.
- [ ] **AK8** A copy of a clip with notes added, one of them on a note of the original, once on a drum track and once on another one: only the copy is gone, the original is still there (E1, E2; D17) · e2e.
- [ ] **AK9** As AK8, but a note is added to the original before taking back. The song was read before the write: only the copy is gone, the added note is still there. Without a copy from before the write: refused with the reason about the original,
      nothing changed (E2; D17) · e2e.
- [ ] **AK10** A write with the same note twice, two overlapping ones and velocities 1, 64 and 127, once each on a drum, keygroup, plugin, MIDI and CV track: only the clip is gone (E1; D16) · e2e.
- [ ] **AK11** Write, delete the clip, take back: "not in its place any more", nothing changed. With another clip of the user put into the slot: "was changed since", and that clip stays (E2; D15) · e2e.
- [ ] **AK12** Write, copy the clip to another scene, take back: only the one in the old place is gone. The same, but a note is added to the one in the old place: refused with "was changed since", both stay (E2; D15) · e2e.
- [ ] **AK13** After a successful taking back a second request says that there is nothing to take back. The same after Undo has brought the clip back: it stays (E1) · e2e.
- [ ] **AK14** After taking back and after a refusal the selection is as before the request (intent, "Must stay") · e2e: read by script.
- [ ] **AK15** The copy cannot be taken, SSH does not answer, the copy cannot be read, or the tool has no note of the last write: refused with "cannot be told" and the cause, no request to delete is sent (E2; D4, D18) · `npm test`.
- [ ] **AK16** Name or number of notes differ when the script is about to delete, though the copy was as written: refused with "was changed since", nothing is deleted (E2; D9) · `npm test` with a simulated MPC, as the real
      one gives no occasion.
- [ ] **AK17** Setting the name fails: the clip keeps the name the MPC gave it, and it can be taken back. If the name cannot be read after the write, taking back is refused with "cannot be told" (E1, E2; D4) ·
      `npm test` with a simulated MPC, as the real one gives no occasion.
- [ ] **AK18** A write fails at a note, with a full history: no clip is left, no Undo is called, and the write before it can still be taken back, through the tool. The same after a refused write (E1, E2; D12, D18) · `npm test` with a simulated
      MPC, as the real one gives no occasion to fail.
- [ ] **AK19** A write into the slot of our last clip says that the last written clip lies there, also with a full history and after a change of the tempo; after a note was added to the clip it no longer does (D13) · e2e.
- [ ] **AK20** Write with one call of the command line, take back with the next: only the clip is gone (E1) · e2e.
- [ ] **AK21** Write the same beat twice without a name into two scenes, delete the second by hand, take back: refused, the first one stays (E2; D15) · e2e.
- [ ] **AK22** Write, delete a scene above the clip that holds no clip on its track, take back; the same with a track before its own deleted: only the clip is gone (E2; D15) · e2e.
- [ ] **AK23** Write, rename the track, take back: only the clip is gone. Renamed and another number of tracks: refused (E2; D15) · `npm test`.
- [ ] **AK24** The same beat twice in scenes 3 and 4, then a scene inserted above both, take back: refused with the scenes, both stay (E2; D15) · e2e.
- [ ] **AK25** A copy as in AK8, then a scene inserted above the original, take back: only the copy is gone (E2; D17) · e2e.
- [ ] **AK26** Write, save the project as a second file by script, load that file, which holds the same clip, take back: refused with the reason about the project, the clip stays (E2; D14) · e2e.
- [ ] **AK27** The answer to a write does not arrive, but the script has carried it out: taking back removes it. If the script has not carried it out, taking back removes the write before (E1; D18) · `npm test` with a simulated MPC, as the
      real one gives no occasion.

## Outcome

_After the build: for each expectation the proof or "not verified", findings, deviations._
