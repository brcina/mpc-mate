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

## D2 A step waiting for Redo shows whether something was changed

- **Decided:** after a write the script makes one more step that changes nothing (the same name again) and undoes it. As long as
  the MPC can redo, no new step was made since. If it cannot, taking back is refused.
- **Instead of:** comparing the number of steps, as today; or going back, looking whether the clip is gone, and going forward again if it is not.
- **Because:** the number stands still at 512, and also without a full history it is the same after "Undo and one other change". Going
  back and forward touches the user's steps, and the MPC does not restore everything: after an inserted scene its colour was another one. The waiting step
  is removed by the MPC itself with every new step, and nothing of the user is touched.
- **Consequence:** one more of the 512 steps is used. After a write, Redo on the MPC is available and changes nothing; whoever
  presses it is refused when taking back, and has to delete the clip by hand. Other code that reads `CanRedo()` finds it true after a write.

## D3 The clip has to be as written

- **Decided:** as today the number of notes has to be the same; the name too, if the write set one.
- **Instead of:** relying on D2 alone.
- **Because:** after a plain Undo by the user the MPC can still redo. Then the last step of the write is missing, which is its name or its last note.

## D4 In doubt nothing is taken back

- **Decided:** if the script cannot read the history, or could not leave the step of D2, it refuses with the reason. The write itself stays valid.
- **Instead of:** trying it all the same.
- **Because:** E2 goes first (intent).

## D5 A write that fails is undone by its own steps too

- **Decided:** the way back after a failed write uses the count of D1; if the clip is still there, it is deleted, as today (008/D17).
- **Instead of:** leaving it as it is, with the position in the history.
- **Because:** the position is as unreliable there: with a full history it does not tell where the write began, and right after a step the number was once one too high (513).
