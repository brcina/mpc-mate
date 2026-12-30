# 066 Take back full history

**Area:** both · **Version:** v2 · **Depends on:** – · **Design:** –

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
- **E2** Yes, for everything that makes an undo step. What makes none cannot be seen, as today; it is not undone either, as Undo does not know it.

## Open questions

None. Not tried, and not needed for the design: changes made by hand on the MPC (all were made by script; that changes by hand make steps too is known from
[040](../040-lua-api-probe/requirements.md), Q4).

## Device checks

MPC Live III, firmware 3.11.0.12, test project, trial script; [raw output](device/output.txt).

| No. | Question                                                             | Answer                                                                                                                                                                                                                                    |
| --- | -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T1  | How many steps has a write?                                          | A new clip: 3 (clip, end, loop end), also if the length is already the default. Each note 1, the name 1. A copy: 1, name 1                                                                                                                |
| T2  | Does undoing that many remove exactly the clip, with a full history? | **Yes,** for 3 and 256 notes. 260 steps take about 0.25 s                                                                                                                                                                                 |
| T3  | Can one go back, look, and go forward again if it was wrong?         | **No.** Same project file after tempo, note, velocity, automation and scene colour, but after an inserted scene a colour was different                                                                                                    |
| T4  | Does a step waiting for Redo show other changes?                     | **Yes,** with a full history and without: still there if nothing was done; gone after tempo, new clip, scene colour, inserted scene, and after Undo with a tempo change. Without a full history also after a note and an automation point |
| T5  | Is the user's Undo seen, though the MPC can still redo then?         | **Yes,** by the name: "Lead 1" instead of ours; after Undo and Redo it is ours again                                                                                                                                                      |
| T6  | Is `NumCommands()` reliable right after a step?                      | **Not always.** Once 513, at the next request 512 again. `CanRedo()` likewise: right after a tempo change still true, at the next request false                                                                                           |

- Setting the volume of a track by script made no step and was not seen. By hand it makes one (040).
- After taking back, the project file was the same as before the write (compared once, without a full history). After all trials, those with a full history included, it
  differed from the safety copy only in the selected track.
- A write of 256 notes took 1.4 and 1.5 s with a full history, once 2.2 s. The guess in 056 that a full history doubles the time does not hold in general.
- The test project is as before, except for the selected track (`Lead`), and its history. It is not saved. Script and copies are removed.

## Requirements

Decisions, with reasons: [decisions.md](decisions.md). Changes 008/D15 and, for the way back, 008/D17.

- The last write can be taken back whatever the number of undo steps before it, also if the history got full during the write (D1).
- Exactly the steps of the write are undone. The rest of the project, the user's clips included, is as before the write (D1).
- Refused, with the reason of today ("the history changed since the write …"), and nothing on the MPC is changed or undone, not even for a moment, if since the write
  - something was changed that makes an undo step (D2);
  - Undo was pressed, also if something else was changed after it (D2, D3);
  - Redo was pressed and nothing is left to redo (D2, consequence);
  - the clip was removed or is not as written (D3).
- If it cannot be told whether something was changed, it is refused too (D4).
- As today: one request; refused after a restart of the app and while the MPC plays, records or shows a dialog; the selection is put back.
- A second request after a successful one says that there is nothing to take back.
- A write that fails leaves no clip and undoes no step of the user, also with a full history (D5).
- A write into the slot of our last clip says that it is ours only if it can still be taken back (008/D21), also with a full history.
- The commands, the parameters and the wording of the answers stay. The [Lua reference](../../docs/lua-api/reference.md) gets the limit of 512 steps and T6,
  [usage](../../docs/usage.md) and [ADR 0010](../../docs/adr/0010-write-clips-through-the-script.md) are adjusted where they describe the way.

**Non-goals**

- A longer Undo history, and taking back more than the last write (intent).
- Taking back after a restart of the app, or although something was changed; for that the user deletes the clip.
- Seeing changes that make no undo step (colour of a track, [045](../045-tidy-clips-and-scenes/requirements.md)).
- Changing the way 045 and 049 take back; they do not use the history.

## Acceptance criteria

`e2e` is the end-to-end test on the MPC, in the test project, compared by a saved copy. "Full history": two writes of 256 notes before, then `NumCommands()` is 512; the
test checks this number first. A failing test comes before the fix (bug): AK1 and AK4 fail with the code of today.

- [ ] **AK1** Full history, a clip of the user in another scene; write 8 notes, take back: the slot is empty, all other clips are as before (E1; D1) · e2e.
- [ ] **AK2** The same with a write of 256 notes, with the name set: as AK1, and the answer comes in time (E1; D1) · e2e.
- [ ] **AK3** The history gets full during the write (fewer than 512 steps before, 512 after): as AK1 (E1; D1) · e2e, the number is read before and after.
- [ ] **AK4** Full history; write, change the tempo, take back: refused with the reason "history changed"; the clip and the new tempo are still there (E2; D2) · e2e.
- [ ] **AK5** As AK4, with a scene inserted instead of the tempo: the copy after the refusal is the same as the one before it, colours included (E2; D2) · e2e.
- [ ] **AK6** Without a full history; write without a name, Undo once, add another note, take back: refused, the added note is still there (E2; D2) · e2e. Today it is
      taken back.
- [ ] **AK7** Write, Undo once, take back: refused, nothing changed; once with a name and once without (E2; D3) · e2e.
- [ ] **AK8** Without a full history: write, take back; the slot is empty, a second request says there is nothing to take back (E1) · e2e.
- [ ] **AK9** A copy of a clip with notes added, full history: taking back removes the copy, the original is as before (E1; D1) · e2e.
- [ ] **AK10** After taking back and after a refusal the selection is as before the request (E1, E2) · e2e: read by script.
- [ ] **AK11** The script cannot read `CanRedo()`, or it is false right after the write: the write is reported as done, taking back is refused (E2; D4) · `npm test` with a simulated
      MPC, as the real one gives no occasion.
- [ ] **AK12** A write that fails at a note, with a full history: no clip is left and the user's last step is still there (E2; D5) · `npm test` with a simulated MPC whose history ends at
      512, as the real one gives no occasion.
- [ ] **AK13** A write into the slot of our last clip says it is ours; after another change it no longer does; both with a full history (E2; D2) · e2e.

## Outcome

_After the build: for each expectation the proof or "not verified", findings, deviations._
