# 066 Take back full history: decisions

One entry per decision, numbered D1, D2, … and never renumbered: other files refer to them (`NNN/D1`). Short: what was
decided, what else was possible, why this one. Newest at the bottom. By the assistant, 2026-12-30, after trials on the
MPC ([requirements.md](requirements.md#device-checks)), except D9: by the user.

**In force:** D4 (as changed by D9), D8 to D13. D1 to D3 and D5 to D7 belong to the way with Undo and are replaced.

## D1 Taking back undoes the steps of the write, counted by the script

_Replaced by D9: the clip is deleted, no steps are counted._

- **Decided:** the script knows how many undo steps its write made and undoes exactly these. The position in the history no longer
  matters (changes 008/D15).
- **Instead of:** `DeleteClip`; or `Reset()` of the history before each write.
- **Because:** with a full history the position before and after a write is the same number, 512, but the number of steps is still
  known. `DeleteClip` would make a further step, and the user's next Undo would bring our clip back; 045/D4 deletes because it takes back
  something else, older clips and scenes. `Reset()` would throw away the user's Undo.
- **What is counted:** only calls whose number of steps was seen on the MPC (T1, T7) and that came back without an error. If a call after the notes fails
  (setting the name), its steps are not known: the write stays valid, but is not taken back (D4). Counting one too many would undo a step of the user.

## D2 A step waiting for Redo shows whether something was changed

_Replaced by D9: nothing is read from the undo history. Before that changed by D6: that something can be redone is not enough, it has to be the step of the script._

- **Decided:** after a write the script makes one more step that changes nothing (the name the clip has, also the one the MPC gave it) and undoes it. As long as
  the MPC can redo, no new step was made since. If it cannot, taking back is refused.
- **Instead of:** comparing the number of steps, as today; or going back, looking whether the clip is gone, and going forward again if it is not.
- **Because:** the number stands still at 512, and also without a full history it is the same after "Undo and one other change". Going
  back and forward touches the user's steps, and the MPC does not restore everything: after an inserted scene its colour was another one. The waiting step
  is removed by the MPC itself with every new step, and nothing of the user is touched.
- **Consequence:** one more of the 512 steps is used. After a write, Redo on the MPC is available and changes nothing; whoever
  presses it is refused when taking back, and has to delete the clip by hand. Other code that reads `CanRedo()` finds it true after a write.

## D3 The clip has to be as written

_Replaced by D9 and D10: the whole clip is compared, not only name and number of notes._

- **Decided:** as today the number of notes has to be the same as after the write, and the name too. A name the clip already has (the default name, or that of the
  original of a copy) is not set again and not counted; the answer says that it is set.
- **Instead of:** relying on D2 alone.
- **Because:** after a plain Undo by the user the MPC can still redo. Then the last step of the write is missing, which is its name or its last note.
  Setting an equal name makes a step that changes nothing (T8): an Undo of it could not be seen, and taking back would go one step too far.

## D4 In doubt nothing is taken back

_Holds, changed by D9: "in doubt" now means that the clip cannot be compared (no copy, no record of what was written, name not readable). The part about the step of D2 is gone._

- **Decided:** if the steps of the write are not known (D1), the history or the name cannot be read, or the step of D2 could not be left, the script refuses with a
  reason of its own: it cannot be told whether something was changed. The write itself stays valid.
- **How it is told that the step was left:** after its Undo the MPC can redo, and name and number of notes are as before it. If one of them is not, the Undo took a
  step of the write; the script redoes it.
- **Instead of:** trying it all the same.
- **Because:** E2 goes first (intent).

## D5 A write that fails is undone by its own steps too

_Replaced by D12._

- **Decided:** the way back after a failed write uses the count of D1, without the call that failed; if the clip is still there, it is deleted, as today (008/D17).
  So it undoes at most one step too few, never one of the user.
- **Instead of:** leaving it as it is, with the position in the history.
- **Because:** the position is as unreliable there: with a full history it does not tell where the write began, and right after a step the number was once one too high (513).

## D6 The step waiting for Redo has to be recognisable

_Replaced by D9: no mark is needed._

- **Decided:** the step of D2 sets the name with a space at its end instead of the same name. Before taking back, and only if all else fits (D3), the script redoes the next step,
  reads the name and undoes it again. Only the name with the space means that nothing happened since. Changes D2.
- **Instead of:** relying on `CanRedo()` (D2); adding the number of steps.
- **Because:** D2 has a gap, found in the design (by the raw output: after a change and its Undo, `CanRedo()` is true). After two changes and one Undo something can be redone, and the clip is as
  written. Taking back would have undone the first change, which is the user's. That is against E2. The number of steps shows it only while the history is not full.
- **Consequence:** in exactly that case one step that the user has undone is redone and undone again for a moment, before the refusal. The state is the one before, and the step still waits for
  Redo. Whoever presses Redo directly after a write gets a space at the end of the clip's name. One change that was undone again is refused as well: its new step has removed ours.
- **Not checked yet:** whether the MPC keeps the space ([design, Q1](design.md#device-questions)).

## D7 After a failed write the one before it is not taken back any more

_Replaced by D12: the write before a failed one can still be taken back._

- **Decided:** as soon as a write starts to change something, the write before it counts as "history changed", also if the new one fails and is undone. The answer is as today.
- **Instead of:** keeping its record.
- **Because:** the undone steps of the failed write remove the mark of the one before, so it can no longer be told whether the user changed something between the two.

## D8 Built after 048 and 056

_Changed by D9: 049 does not use the undo history any more (049/D42), so neither waits for the other. Both change `mpcmate.lua`, so they are not built at the same time._

- **Decided:** 048, then 056, then 066; 049 follows.
- **Instead of:** 066 before 056, as it is a bug and 049 waits for it.
- **Because:** 056 is Ready, 066 waits for a device question. 056 raises the protocol number; a branch with the old one does not reach the script on the MPC afterwards.

## D9 Take back by deleting the clip, without Undo

Decided by the user, 2026-12-30, with the new E2. Proposed from code and earlier device checks; nothing new was tried on the MPC. Replaces D1 to D3 and D5 to D7, and 008/D15.

- **Decided:** the tool takes a fresh copy and compares the clip with what was written. If it is the same, the script deletes it with `DeleteClip`; right before that it checks name and
  number of notes once more. In doubt the clip stays (D4).
- **Instead of:** undoing counted steps with a mark in the history (D1, D6); deleting after a look at name and number of notes only (no copy, but a note the user moved or made louder would not be seen);
  Undo, and deleting only with a full history (two ways for one task).
- **Because:** deleting can only hit our own clip. A wrong count or mark in D1 undoes a step of the user. A full history does not matter, and 045/D4 (user) takes back the same way.
- **Price:** the next Undo of the user brings our clip back, and their own older steps lie behind the deletion and all steps of the write (up to 260). Taking back needs SSH and one more copy: about
  1 to 2 s with a short window on the MPC, longer for large songs. Writing costs nothing more.
- **Limit:** an edit in the moment between copy and deletion that keeps name and number of notes is not seen; Undo brings it back.

## D10 What "changed" means

- **Decided:** the clip counts as changed if anything the copy shows of it differs from what was written: name, length, loop, notes with place, length and velocity, automation. What the MPC adds or
  rounds by itself while writing is no change (G1). A clip made as a copy is compared with its original as it is now plus the added notes; if the original was changed or removed since, the clip stays, with a
  reason of its own.
- **Instead of:** for a copy, noting the state of the original when writing: that needs a copy and SSH before or after each write, which 048 rules out ("no fresh copy before a write, no SSH for a write").
- **Because:** any of these can be work of the user. A clip changed and set back to exactly what was written is as written.
- **Consequence:** a change of the original stops the taking back of its copy, though E2 says that other changes do not. The limit was part of the proposal the user agreed to (D9). It errs on the safe
  side: a clip too many.

## D11 The clip is looked for where it is now

- **Decided:** other changes can move the clip: an inserted or deleted scene, a moved track. So it is looked for on its track, found by the name of the track and, if that name is gone, by its old place. The clip
  at the old place counts first. If the one there is not as written, or none is there, exactly one other clip of the track that is as written is taken. If there are several, nothing is deleted. The answer
  names the scene.
- **Instead of:** only the old place: after an inserted scene the taking back would be refused, against E2.
- **Because:** E2 says that other changes do not stop it.
- **Consequence:** a clip that the user has moved to another scene without changing it is taken back too. If the user has made copies of it, only the one at the old place goes; the others stay.

## D12 A write that fails deletes its clip

- **Decided:** if a write fails after the clip was made, the script deletes the clip in the same request. No copy, no Undo. The record of the write before stays, so that one can still be taken back.
  Changes 008/D17 and replaces D5 and D7.
- **Instead of:** going back in the history first.
- **Because:** the slot was empty before the write, the script has checked that itself; so what lies there is ours. Nothing of another clip is touched.

## D13 "It is ours" in a refused write is a hint

- **Decided:** a write into an occupied slot says that the clip there is the last one written if place, name and number of notes fit. It does not promise that it can be taken back. Changes 008/D21.
- **Instead of:** comparing the whole clip there too.
- **Because:** the hint is there so that a repeated command after a lost answer is understood. It deletes nothing, and a whole comparison needs a copy.
