# 049 Change notes in clips: intent

**Kind:** feature

- [x] Approved by the user (2026-12-30)

## Motivation

I want to play something in quickly, for example eighth notes with Note Repeat, and let the assistant make music of it: leave notes
out, vary how loud and how long they are, loosen the timing. Today it can only write new clips and cannot touch what I
recorded.

## Expectations

- **E1** I name a clip and say what should change, and the assistant changes it without asking back. Afterwards it says briefly
  what it changed.
- **E2** Everything about the notes can change: leave some out or add some, how loud and how long they are, their timing, pitch or
  pad, ratchet, probability, the settings per note (tuning, filter, pan and so on), and the length and loop of the clip.
- **E3** What I did not ask to change stays as it was, automation included. One exception: a note that gets its own level
  also gets its own pan. If it had none, that is the centre, even if the pad is panned elsewhere, and the assistant says so. The other way round, a note that gets its own pan
  also gets a level of its own, 100 % if it had none.
- **E4** One Undo on the MPC takes the change back.
- **E5** My original is kept on the laptop before anything changes, the last three per clip, and I can have it back later. If it
  cannot be kept, nothing changes.
- **E6** If I have changed the clip while the assistant was working on it, it does not overwrite my work and says so.
- **E7** It works on every kind of track that holds notes.

## Not included

- Hearing the new version next to my original and then choosing.
- Deleting a clip I did not tell it to delete.
- Recordings of sound (audio clips).
- Clips of the Arrange (user, 2026-12-30).
- A promise that the settings per note are heard: that they arrive is checked, how they sound is not.

## Effort

Medium: how a changed clip gets back onto the MPC is tried and works. Drum kits need
[048](../048-write-on-every-track-type/intent.md) first.
