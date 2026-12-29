# 043 True error reasons: intent

**Kind:** improvement

- [x] Approved by the user (2026-12-29)

## Motivation

When something goes wrong on the MPC, the assistant can name the wrong reason: that a track does not exist although it is there, or only that
saving failed and I should ask again, although the drive is full. I then look for the mistake in the wrong place.

## Result

If something does not work, the assistant tells me the true reason, and I know whether anything in my song was changed.

## Not included

- Making the errors of the MPC itself disappear.
- A list of all tracks in the quick look at the MPC: that is
  [058](../058-all-tracks-at-a-glance/intent.md).

## Effort

Small to medium: changes in the script on the MPC and in the tool, and a short test there. Best before 045, 048 and 049, which write through the same script.
