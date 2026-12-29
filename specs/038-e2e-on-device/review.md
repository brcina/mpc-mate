# 038 End-to-end tests on the device: AI review

What a second AI found in the code. The kinds are explained in "Findings of the AI review" in `CONTRIBUTING.md`.

| Date       | Model | Reviewed  | Important | Small | Dropped | Missed |
| ---------- | ----- | --------- | --------- | ----- | ------- | ------ |
| 2026-12-29 | Opus  | the build | 3         | 7     | 0       | 0      |
| 2026-12-29 | Opus  | the fixes | 2         | 3     | 0       | 0      |

## Important

### 1. The new safety copy could be deleted at once

- **How to see it:** three safety copies exist, then the clock of the MPC is set back (tried in a folder on the computer), then a run starts.
- **What happens:** the new copy counts as the oldest and is deleted; the report names it all the same, and the test project is loaded.
- **What should happen:** the copy just made always stays.
- **What it leads to:** unsaved changes of the open song are lost.
- **Proof:** a test that failed before; now part of `038/D9: after the clock of the MPC was set back the last three copies stay`
- **Settled:** the new copy is never deleted, like the one that is open.

### 2. Ctrl+C could cut off the cleaning up

- **How to see it:** press Ctrl+C in the terminal while the run talks to the MPC over SSH.
- **What happens:** the SSH call ends as well. A sound group is reported as failed, or the script of the test stays loaded.
- **What should happen:** the current step ends normally, then the test cleans up.
- **What it leads to:** a script that can open projects stays on the MPC, and a failure is reported that is none.
- **Proof:** `038/D11: Ctrl+C in the terminal does not reach the running ssh call`
- **Settled:** SSH calls of the test run apart from the terminal, so Ctrl+C reaches only the test itself.

### 3. The project file of a failed group did not show the failure

- **How to see it:** the script writes on a drum kit although it should refuse; open the file the report names.
- **What happens:** the file is from before the failure, without the wrong clip. If writing fails at once, there is no file.
- **What should happen:** the file shows the project as it was when the group failed.
- **What it leads to:** whoever looks for the bug is misled.
- **Proof:** `038/D8: Refuse broken: it fails and says why, the others run`, `038/D8: a group that fails before it has saved anything leaves its project file too`
- **Settled:** the project is saved once more after a failure.

### 4. Fixes: after the clock was set back, the newest copy was deleted one run later

- **How to see it:** as in 1, then a second run.
- **What happens:** the copy of the first run counts as the oldest and is deleted, older ones stay.
- **What should happen:** the last three copies stay.
- **What it leads to:** unsaved work is gone after one more run instead of three.
- **Proof:** `038/D9: after the clock of the MPC was set back the last three copies stay`
- **Settled:** the order comes from the clock of the computer, noted in the mark of each copy.

### 5. Fixes: a copy the user had saved again could be deleted

- **How to see it:** make a copy, set the clock of the MPC back, save the copy again, then make more copies.
- **What happens:** the saved copy looks older than its mark, counts as one of the three and is deleted.
- **What should happen:** it belongs to the user and stays (D13).
- **What it leads to:** work done in the copy is lost. The build had this as well; the first review did not see it.
- **Proof:** `038/D13: a copy saved again after the clock of the MPC was set back is not deleted`
- **Settled:** the mark holds the time of the file; any other time means that the user has saved it.

## Small

- Eight stops could be removed without a test failing (another project open, restart, recording, AutoSave and others). Each has a test now.
- Copies of songs with umlauts were not counted under BusyBox with the plain locale, so more than three would have stayed. Fixed.
- A dialog left by the last group ended with exit code 1 instead of 2. Fixed.
- The report said "Tested" and "still on the MPC" also when nothing had been installed, and did not say how to get back after an early end. Fixed.
- The second reload did not compare the identifier of the script. Fixed.
- Closing the terminal or `kill` ended the test without cleaning up. Fixed, without a test of its own.
- If a run stops after the safety copy, the MPC may no longer warn about unsaved changes of the song, and the report does not say so. Not
  tried by hand; it concerns every copy of `mpc-mate` ([FOLLOW-UPS](../../FOLLOW-UPS.md#a-copy-takes-away-the-warning-about-unsaved-changes)).
- Fixes: no project file was kept if the project could not be saved after a failure. The last one fetched is kept again, and the report says so.
- Fixes: the report claimed that the script was on the MPC when copying it had failed. It says "perhaps" now.
- Fixes: one new check in a test proved nothing. Taken out.

## Dropped

None.

## Missed
