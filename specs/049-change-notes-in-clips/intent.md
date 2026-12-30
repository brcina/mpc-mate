# 049 Change notes in clips: intent

**Kind:** feature

- [ ] Approved by the user

## Motivation

I want to play something in quickly, for example eighth notes with Note Repeat, and let the assistant make music of it: leave notes
out, vary how loud and how long they are, loosen the timing. Today it can only write new clips and cannot touch what I
recorded.

## Result

I hand over a clip and say what should change, and the assistant changes it without asking back. It keeps my original first, so that it can come
back, and tells me afterwards what it changed. If I want to compare, I get the new version next to my original and decide which one stays.

## Not included

- Deleting a clip I did not tell it to delete.
- Recordings of sound (audio clips).
- Changing the automation itself: whether it stays in the new version is tested first, and the assistant says so beforehand if something
  would be lost.

## Effort

Medium: working out the changes is little work, but how to remove single notes has to be found out on the MPC. Drum kits need
[048](../048-write-on-every-track-type/intent.md) first.
