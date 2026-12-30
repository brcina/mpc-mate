# 049 Change notes in clips: intent

**Kind:** feature

- [ ] Approved by the user

## Motivation

I want to play something in quickly, for example eighth notes with Note Repeat, and let the assistant make music of it: leave notes
out, vary how loud and how long they are, loosen the timing. Today it can only write new clips and cannot touch what I
recorded.

## Expectations

- **E1** I name a clip and say what should change, and the assistant changes it without asking back. Afterwards it says briefly
  what it changed.
- **E2** Everything about the notes can change: leave some out or add some, how loud and how long they are, their timing, pitch or
  pad, ratchet, probability, the settings per note (tuning, filter, pan and so on), and the length and loop of the clip.
- **E3** What I did not ask to change stays as it was, automation included. One exception: setting only the level of a note puts
  its pan to the centre, and the assistant says so.
- **E4** One Undo on the MPC takes the change back.
- **E5** My original is kept on the laptop before anything changes, the last three per clip, and I can have it back later. If it
  cannot be kept, nothing changes.
- **E6** If I want to compare, I get the new version next to my original and decide which one stays. The trial clip goes away
  when I take the new version, but not if I have changed it myself.
- **E7** If I have changed the clip while the assistant was working on it, it does not overwrite my work and says so.
- **E8** It works on every kind of track that holds notes.

## Not included

- Deleting a clip I did not tell it to delete.
- Recordings of sound (audio clips).
- A promise that the settings per note are heard: that they arrive is checked, how they sound is not.

## Effort

Medium: how a changed clip gets back onto the MPC is tried and works. Drum kits need
[048](../048-write-on-every-track-type/intent.md) first.
