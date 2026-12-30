# 066 Take back full history: decisions

One entry per decision, numbered D1, D2, … and never renumbered: other files refer to them (`NNN/D1`). Short: what was
decided, what else was possible, why this one. Newest at the bottom. All by the assistant, 2026-12-30, after trials on the
MPC ([requirements.md](requirements.md#device-checks)).

## D1 Taking back undoes the steps of the write, counted by the script

- **Decided:** the script knows how many undo steps its write made and undoes exactly these. The position in the history no longer
  matters (changes 008/D15).
- **Instead of:** `DeleteClip`; or `Reset()` of the history before each write.
- **Because:** with a full history the position before and after a write is the same number, 512, but the number of steps is still
  known. `DeleteClip` would make a further step, and the user's next Undo would bring our clip back; 045/D4 deletes because it takes back
  something else, older clips and scenes. `Reset()` would throw away the user's Undo.
- **What is counted:** only calls whose number of steps was seen on the MPC (T1, T7) and that came back without an error. If a call after the notes fails
  (setting the name), its steps are not known: the write stays valid, but is not taken back (D4). Counting one too many would undo a step of the user.

## D2 A step waiting for Redo shows whether something was changed

_Changed by D6: that something can be redone is not enough, it has to be the step of the script._

- **Decided:** after a write the script makes one more step that changes nothing (the name the clip has, also the one the MPC gave it) and undoes it. As long as
  the MPC can redo, no new step was made since. If it cannot, taking back is refused.
- **Instead of:** comparing the number of steps, as today; or going back, looking whether the clip is gone, and going forward again if it is not.
- **Because:** the number stands still at 512, and also without a full history it is the same after "Undo and one other change". Going
  back and forward touches the user's steps, and the MPC does not restore everything: after an inserted scene its colour was another one. The waiting step
  is removed by the MPC itself with every new step, and nothing of the user is touched.
- **Consequence:** one more of the 512 steps is used. After a write, Redo on the MPC is available and changes nothing; whoever
  presses it is refused when taking back, and has to delete the clip by hand. Other code that reads `CanRedo()` finds it true after a write.

## D3 The clip has to be as written

- **Decided:** as today the number of notes has to be the same as after the write, and the name too. A name the clip already has (the default name, or that of the
  original of a copy) is not set again and not counted; the answer says that it is set.
- **Instead of:** relying on D2 alone.
- **Because:** after a plain Undo by the user the MPC can still redo. Then the last step of the write is missing, which is its name or its last note.
  Setting an equal name makes a step that changes nothing (T8): an Undo of it could not be seen, and taking back would go one step too far.

## D4 In doubt nothing is taken back

- **Decided:** if the steps of the write are not known (D1), the history or the name cannot be read, or the step of D2 could not be left, the script refuses with a
  reason of its own: it cannot be told whether something was changed. The write itself stays valid.
- **How it is told that the step was left:** after its Undo the MPC can redo, and name and number of notes are as before it. If one of them is not, the Undo took a
  step of the write; the script redoes it.
- **Instead of:** trying it all the same.
- **Because:** E2 goes first (intent).

## D5 A write that fails is undone by its own steps too

- **Decided:** the way back after a failed write uses the count of D1, without the call that failed; if the clip is still there, it is deleted, as today (008/D17).
  So it undoes at most one step too few, never one of the user.
- **Instead of:** leaving it as it is, with the position in the history.
- **Because:** the position is as unreliable there: with a full history it does not tell where the write began, and right after a step the number was once one too high (513).

## D6 The step waiting for Redo has to be recognisable

- **Decided:** the step of D2 sets the name with a space at its end instead of the same name. Before taking back, and only if all else fits (D3), the script redoes the next step,
  reads the name and undoes it again. Only the name with the space means that nothing happened since. Changes D2.
- **Instead of:** relying on `CanRedo()` (D2); adding the number of steps.
- **Because:** D2 has a gap, found in the design (by the raw output: after a change and its Undo, `CanRedo()` is true). After two changes and one Undo something can be redone, and the clip is as
  written. Taking back would have undone the first change, which is the user's. That is against E2. The number of steps shows it only while the history is not full.
- **Consequence:** in exactly that case one step that the user has undone is redone and undone again for a moment, before the refusal. The state is the one before, and the step still waits for
  Redo. Whoever presses Redo directly after a write gets a space at the end of the clip's name. One change that was undone again is refused as well: its new step has removed ours.
- **Not checked yet:** whether the MPC keeps the space ([design, Q1](design.md#device-questions)).

## D7 After a failed write the one before it is not taken back any more

- **Decided:** as soon as a write starts to change something, the write before it counts as "history changed", also if the new one fails and is undone. The answer is as today.
- **Instead of:** keeping its record.
- **Because:** the undone steps of the failed write remove the mark of the one before, so it can no longer be told whether the user changed something between the two.

## D8 Built after 048 and 056

- **Decided:** 048, then 056, then 066; 049 follows.
- **Instead of:** 066 before 056, as it is a bug and 049 waits for it.
- **Because:** 056 is Ready, 066 waits for a device question. 056 raises the protocol number; a branch with the old one does not reach the script on the MPC afterwards.

## D9 Proposal: take back by deleting the clip, without Undo (not decided, waits for the user)

Checked on the user's request (2026-12-30), from code and earlier device checks, nothing new tried on the MPC. Until the user decides, D1 to D8, requirements and design stay as they are.

- **Proposed:** the tool takes a fresh copy, compares the clip with what was written (track, scene, name, length, notes, automation), and the script deletes it with `DeleteClip` if it is
  the same. Right before that the script checks name and number of notes once more. A failed write is deleted the same way, without a copy: the slot was empty before. Would replace D1, D2, D3 and D5 to
  D7; D4 stays in spirit: in doubt the clip stays.
- **Instead of:** D1 with the mark of D6; deleting after a look at name and number of notes only (no copy, but a note the user moved or made louder would not be seen); Undo, and deleting
  only with a full history (two ways for one task).
- **Because:** deleting can only hit our own clip. A wrong count or mark in D1 undoes a step of the user, the very thing E2 forbids. A full history does not matter, no mark is needed, and 045/D4 (user) takes back
  the same way.
- **Price:** the next Undo of the user brings our clip back, and their own older steps lie behind all steps of the write (up to 260) and the deletion. Taking back needs SSH and one more copy: about 1 to 2 s with a short window on the
  MPC, longer for large songs. Writing costs nothing more.
- **Needs the user:** E2 says that any other change stops the taking back. A copy shows only whether _the clip_ was changed. Proposed E2: "If the clip itself was changed since, it stays and I am told. My
  other changes stay and do not stop it."
- **Limits:** a clip made as a copy is compared with its original as it is now plus the added notes; if the original was changed since, it stays. An edit in the moment between copy and deletion that keeps name and
  number of notes is not seen; Undo brings it back.
