# 049 Change notes in clips: intent

**Kind:** feature

- [ ] Approved by the user (approved 2026-12-30; E2 changed 2026-12-31)

## Motivation

I want to play something in quickly, for example eighth notes with Note Repeat, and let the assistant make music of it: leave notes
out, vary how loud and how long they are, loosen the timing. Today it can only write new clips and cannot touch what I
recorded.

## Expectations

- **E1** I name a clip and say what should change, and the assistant changes it without asking back. Afterwards it says briefly
  what it changed.
- **E2** Everything about the notes can change: leave some out or add some, how loud and how long they are, their timing, pitch or
  pad, ratchet, probability, the settings per note (tuning, filter, pan and so on), and the length of the clip and the range of its loop. Whether the loop is on or off cannot be changed.
- **E3** What I did not ask to change stays as it was, automation included. One exception: a note that gets its own level
  also gets its own pan. If it had none, that is the centre, even if the pad is panned elsewhere, and the assistant says so. The other way round, a note that gets its own pan
  also gets a level of its own, 100 % if it had none.
- **E5** My original is kept on the laptop before anything changes, the last three per clip. If it cannot be kept, nothing
  changes. When I say "take that back", the assistant brings the original back, right away or later. If I have changed the
  clip myself since then, it tells me first and replaces it only when I say so. After a change it reminds me that the Undo
  button on the MPC is not a reliable way back.
- **E6** If I have changed the clip while the assistant was working on it, it does not overwrite my work and says so. One
  exception: in the last two seconds or so before the new version is loaded, it only notices if the number of notes or the
  name of the clip is different. Anything else I change in that moment is lost.
- **E7** It works on every kind of track that holds notes.
- **E8** If the clip is not as intended after the change, the assistant says what is different. It does not take the change back
  by itself; I decide.

E4 (one Undo on the MPC takes the change back) was dropped by the user on 2026-12-30; the other numbers stay.

## Not included

- Hearing the new version next to my original and then choosing.
- Deleting a clip I did not tell it to delete.
- Recordings of sound (audio clips).
- Clips of the Arrange (user, 2026-12-30).
- A promise that the settings per note are heard: that they arrive is checked, how they sound is not.

## Effort

Medium: how a changed clip gets back onto the MPC is tried and works. Drum kits need
[048](../048-write-on-every-track-type/intent.md) first.
