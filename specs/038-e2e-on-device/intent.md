# 038 End-to-end tests on the device: intent

**Kind:** feature

- [x] Approved by the user (2026-12-29, again after D5 and D12)

## Motivation

After every change I try a lot by hand on the MPC, and what worked before is not tried again. I want to rely on it that the old things still
work, without repeating everything myself.

## Result

One command checks on the real MPC, from start to end without me, whether writing, refusing and taking back still work, and tells me what is
broken. By hand I only try what the test cannot check: what has to be heard, seen or judged, or needs my hand on the MPC.

## Not included

- Running while I work on a song: the MPC is switched on, connected and free for the test. If a song is open, the test first saves a safety
  copy of it in a folder of its own, also with changes I have not saved. Without that copy it does not start, so nothing of my music is lost.
- Judging sound, looks and the answers of the assistant: that stays with me.
- The MPC software for the computer: only the real device is tested.

## Effort

Medium to large: the checks themselves are simple, but opening the test project without me has not been tried yet.
