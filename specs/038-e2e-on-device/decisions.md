# 038 Decisions

## Challenge

Talked through on 2026-12-29. What the user said is marked; the rest is the assessment of the assistant.

- **Why?** The end-to-end tests are to replace the manual test for the most part and be repeatable (user).
- **What do we gain?** Mainly that old functions are checked again after a change. 035 rebuilt the writing of 008, but its manual test does
  not try taking back again.
- **What does it not replace?** The judgement of the user. Notable findings of the manual tests came from it: the overview did not name all
  tracks (008), started clips were told by number (009). A script would have passed both.
- **Without the user?** Yes, the test runs entirely without the user (user, 2026-12-29). So opening the test project belongs to the first step.
  How is open: Auto Load, `mpc.project.Load` or Remote Screen.
- **Which manual tests fit?** 008, 035, 037 and 041 for the most part. 026 needs restarts and was already run by the assistant alone. 009 hardly:
  most of it is tapping on the device.
- **What does a run cost?** The proposal is a script without AI; the assistant reads only the failures.
- **Who checks, when the AI writes code and test?** Proposal: the expectations are in the spec before the build, the saved project file is
  checked and not the answer of the script, and every test has to fail once against code broken on purpose. A wrong understanding of the spec
  is not caught by this.
- **If we do nothing?** The next specs that write into projects (045, 048, 049, 050) are each tried by hand, and older functions are not.
- **Risk:** opening a project can close the one that is open, and unsaved changes are lost. The test has to notice that before it starts.

## D1 The script opens the test project itself

- **Decided:** `mpc.project.Load`, only after the check that the open song is saved and unchanged (from the device tests of 2026-12-29).
- **Instead of:** Auto Load, which changes the startup setting of the user, or tapping through Remote Screen.
- **Because:** it works in 4 seconds without a dialog and without a restart.
- **Consequence:** the MPC drops unsaved changes without a question, so the check before it must never be skipped.

## D2 The test does not open the earlier song again

- **Decided:** the test project stays open at the end; the user opens the song again (user, 2026-12-29).
- **Instead of:** opening it again at the end of the test (proposal of the assistant).

## D3 The test project is a file in the repo, copied to the MPC for every run

- **Decided:** the user makes the project once on the MPC (`mpc-mate-test`), it is committed, and every run copies it fresh (user,
  2026-12-29). Four tracks without clips: `Lead` and `Lead 2` (plugin with a sound), `DrmSynth` (DrumSynth), `Drums` (drum track, empty kit).
  It lies in `test/fixtures/mpc-mate-test.xpj`, saved with firmware 3.11.0.12.
- **Instead of:** a project that stays on the MPC and is cleaned up after each run.
- **Because:** every run starts the same, also after one that broke off, and nothing has to be cleaned up.
- **Consequence:** no samples in it, as the repo is public; the file is checked for private content before it is committed.
