# 065 The end-to-end test sees, touches and hears the MPC: intent

**Kind:** improvement

- [x] Approved by the user (2026-12-30)

## Motivation

The end-to-end test should replace testing by hand. Today it cannot see what the MPC shows, cannot operate it with a finger
and cannot hear it, so for all of that I would still have to look, tap and listen myself.

## Expectations

- **E1** The test can see the screen of the MPC, and what should be shown there is checked from pictures.
- **E2** The test can tap, drag and type on the MPC, and does so only while its own test project is open.
- **E3** The test can record what the MPC plays and tell whether there is sound, how loud it is, and when it starts and ends.
- **E4** When a check fails, I get a picture of what the MPC showed at that moment. If the app of the MPC crashed, there is no
  picture; I get the error report instead, and the test names what I have to switch on again.
- **E5** If the test cannot see, operate or hear the MPC, it does not start and tells me why.
- **E7** The test can read and use what the script interface of the MPC offers, without a new script for each check, and
  changes only its test project.
- **E8** One check goes through the whole script interface without changing anything: every function exists, those that
  have been proven safe to read are called without an error, and differences to the last run are named.

## Not included

- Telling which pitch was played: that comes later, when a check needs it.
- Judging whether something sounds or looks good: that stays with me.
- A look at the screen on request outside the test ("have a look at my MPC").

While the test plays something, it can be heard in the room.

## Effort

Large: seeing and tapping have been tried once on my MPC, recording sound has not, and each function is tried once before
the check may call it.
