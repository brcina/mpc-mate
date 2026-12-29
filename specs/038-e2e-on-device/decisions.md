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
