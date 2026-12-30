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
