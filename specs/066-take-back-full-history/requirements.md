# 066 Take back full history

**Area:** both · **Version:** v2 · **Depends on:** [048](../048-write-on-every-track-type/requirements.md), [056](../056-longer-clips/requirements.md) (same script, D8) · **Design:** [design.md](design.md)

## Goal

"Take back" works for the last write, however long the user has been working in the project.

## Expectations

From [intent.md](intent.md).

- **E1** I can take back the last write, however much was done in the project before.
- **E2** If something else was changed since that write, nothing is taken back and I am told, as today. My own work is never removed or undone with it.

## Cause

Read in `src/mpc/mpcmate.lua`, seen on the MPC in [056, T2](../056-longer-clips/requirements.md#t2-how-many-notes-arrive-in-time-e1-d3).

- The script notes `NumCommands()` before and after a write and goes back with `UndoToIndex(before)`. The MPC keeps 512 steps; from
  then on both numbers are 512, nothing is undone and the answer is `failed reason=still-there`.
- If the history gets full during the write, `before` is too high as well: only a part of the write is undone.
- The check "nothing happened since" compares the same number. With a full history it sees no other change.
- **It has a gap without a full history too:** Undo by the user and then one other change give the same number again. If the notes are
  also as many as before (the last note undone, another one added), the user's note would be taken back with the clip. By the code; the number was seen on the MPC.

## Research

On the MPC, 2026-12-30 ([Device checks](#device-checks)).

- **E1** Yes. The steps of a write can be counted, and undoing that many removes exactly the clip, also with a full history. The largest
  write has 260 steps, about half of the history, so it always fits.
- **E2** Yes, for everything that makes an undo step, if the MPC keeps a space at the end of a name (D6, open: [Q1](design.md#device-questions)). What makes none cannot be seen, as today; it is not undone either, as Undo does not know it.

## Open questions

Whether the MPC keeps a space at the end of a name decides whether the way of D6 works: [design, Q1](design.md#device-questions). Not tried, and not needed for the design: how many steps a call makes that raises an error (no call did; such steps are not counted, D1, D5), and changes made by hand on the MPC (all were made by script; that changes by hand make steps too is known from
[040](../040-lua-api-probe/requirements.md), Q4).

## Device checks

MPC Live III, firmware 3.11.0.12, test project, trial script; [raw output](device/output.txt).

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

Decisions, with reasons: [decisions.md](decisions.md). Changes 008/D15 and, for the way back, 008/D17.

- The last write can be taken back whatever the number of undo steps before it, also if the history got full during the write (D1).
- Exactly the steps of the write are undone. The rest of the project, the user's clips included, is as before the write (D1).
- Refused, with the reason "the history changed since the write …", and the MPC is afterwards as it was, if since the write
  - something was changed that makes an undo step, also if it was undone again, all of it or a part (D2, D6);
  - Undo was pressed and not redone, also if something else was changed after it (D2, D3). After Undo and Redo the clip is as written, and it is taken back;
  - Redo was pressed once more than Undo, so that nothing is left to redo (D2, consequence);
  - the clip was removed or is not as written (D3).
- Nothing of the user is undone for it. Only after several changes of which the last was undone, that one step is redone and undone again for a moment (D6).
- A write that fails after it has begun to change something ends the taking back of the one before: "history changed", as today (D7).
- If it cannot be told whether something was changed, or the steps of the write are not known for certain, it is refused too, with a reason of its own (D1, D4).
- Equal and overlapping notes and a write without a name are taken back like any other write (D1, D2).
- A name the clip already has is not set again; the answer is the same as for a name that was set (D3).
- As today: one request; refused after a restart of the app and while the MPC plays, records or shows a dialog; the selection is put back.
- A second request after a successful one says that there is nothing to take back.
- A write that fails leaves no clip and undoes no step of the user, also with a full history (D5).
- A write into the slot of our last clip says that it is ours only if it can still be taken back (008/D21), also with a full history.
- The commands and the parameters stay. Three answers change, the others stay:
  - taken back: "Taken back: the clip written last is gone, everything else is as before the write. Redo on the MPC brings it back." (With a full history the history
    is not as before: its oldest steps are gone.)
  - history changed: "(Undo, Redo or another change)" instead of "(Undo or another change)";
  - new, for D4: "Not taken back: it cannot be told whether something else was changed since the write. Delete the clip by hand."
- The [Lua reference](../../docs/lua-api/reference.md) gets the limit of 512 steps and T6 to T8,
  [usage](../../docs/usage.md) and [ADR 0010](../../docs/adr/0010-write-clips-through-the-script.md) are adjusted where they describe the way.

**Non-goals**

- A longer Undo history, and taking back more than the last write (intent).
- Taking back after a restart of the app, or although something was changed; for that the user deletes the clip.
- Seeing changes that make no undo step (colour of a track, [045](../045-tidy-clips-and-scenes/requirements.md)).
- Changing the way 045 and 049 take back; they do not use the history.

## Acceptance criteria

`e2e` is the end-to-end test on the MPC, in the test project, compared by a saved copy. "Full history": two writes of 256 notes before, then `NumCommands()` is 512; the
test checks this number first. **"As before":** directly before the write the test changes the tempo to a value of its own and saves a copy; after taking back, the whole copy is the
same as that one, tempo included. So one step too many shows, and one too few as well. A failing test comes before the fix (bug): AK1 and AK4 fail with the code of today.

- [ ] **AK1** Full history, a clip of the user in another scene; write 8 notes **without a name**, take back: the slot is empty, the project is as before (E1, E2; D1, D2) · e2e.
- [ ] **AK2** The same with a write of 256 notes, with the name set: as AK1, and the answer comes in time (E1; D1) · e2e.
- [ ] **AK3** The history gets full during the write (fewer than 512 steps before, 512 after): as AK1 (E1; D1) · e2e, the number is read before and after.
- [ ] **AK4** Full history; write, change the tempo, take back: refused with the reason "history changed"; the clip and the new tempo are still there (E2; D2) · e2e.
- [ ] **AK5** As AK4, with a scene inserted instead of the tempo: the copy after the refusal is the same as the one before it, colours included (E2; D2) · e2e.
- [ ] **AK6** Without a full history; write without a name, Undo once, add another note, take back: refused, the added note is still there (E2; D2) · e2e. Today it is
      taken back.
- [ ] **AK7** Write, Undo once, take back: refused, nothing changed; once with a name and once without (E2; D3) · e2e.
- [ ] **AK8** Without a full history: write, take back; the slot is empty, the project is as before, a second request says there is nothing to take back (E1) · e2e.
- [ ] **AK9** A copy of a clip with notes added, full history: taking back removes the copy, the project is as before; one of the added notes lies on a note of the original (E1, E2; D1) · e2e.
- [ ] **AK10** After taking back and after a refusal the selection is as before the request (E1, E2) · e2e: read by script.
- [ ] **AK11** The script cannot read `CanRedo()` or the name, or the step of D2 was not left (`CanRedo()` false, or name or number of notes changed): the write is reported as done, all its notes are there, taking back is refused with the reason of D4 (E2; D4) · `npm test` with a simulated
      MPC, as the real one gives no occasion.
- [ ] **AK12** A write that fails at a note, with a full history: no clip is left and the user's last step is still there (E2; D5) · `npm test` with a simulated MPC whose history ends at
      512, as the real one gives no occasion.
- [ ] **AK13** A write into the slot of our last clip says it is ours; after another change it no longer does; both with a full history (E2; D2) · e2e.
- [ ] **AK14** Full history; write, Undo once, Redo once, take back: the slot is empty, the project is as before (E1; D2) · e2e.
- [ ] **AK15** Write, Redo once, take back: refused with the reason "history changed", nothing changed (E2; D2) · e2e.
- [ ] **AK16** Full history; a write with the same note twice and two overlapping ones: as AK1 (E1, E2; D1) · e2e.
- [ ] **AK17** Full history; a write whose name is the default name of the clip: taking back works as in AK1; written again and Undo pressed once, it is refused and the tempo set before the
      write is still there (E2; D3) · e2e.
- [ ] **AK18** Setting the name fails: the write is reported as done with the name failed, taking back is refused with the reason of D4 (E2; D1, D4) · `npm test` with a simulated MPC, as the
      real one gives no occasion.
- [ ] **AK19** Write, change the tempo twice, Undo once, take back: refused with the reason "history changed"; the first tempo change is still there, the second can still be redone; once with a full history and
      once without (E2; D6) · e2e.
- [ ] **AK20** A write, a change of the user, a second write that fails and is undone, take back: refused with the reason "history changed", the change is still there (E2; D7) · `npm test` with a simulated
      MPC, as the real one gives no occasion.

## Outcome

_After the build: for each expectation the proof or "not verified", findings, deviations._
