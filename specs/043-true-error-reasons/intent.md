# 043 True error reasons: intent

**Kind:** improvement

- [x] Approved by the user (2026-12-29)

## Motivation

When something goes wrong while the assistant writes into my song, it can name the wrong reason, for example that a track does not exist
although it is there. I then look for the mistake in the wrong place.

## Result

If something does not work, the assistant tells me the true reason, and I know whether anything in my song was changed.

## Not included

- Making the errors of the MPC itself disappear.
- A list of all tracks in the quick look at the MPC: that is
  [058](../058-all-tracks-at-a-glance/intent.md).

## Effort

Small: a change in the script on the MPC and a short test there. Best before 045, 048 and 049, which write through the same script.
