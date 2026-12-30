# 029 Read notes from the running app: intent

**Kind:** research

- [ ] Approved by the user

Approved on 2026-12-29 without numbered expectations, which does not hold any more. New since then: E1 to E6 instead of one paragraph.
E1 to E3 and E5 say what was approved, E4 and E6 are new.

## Motivation

I want the assistant to know my song as it is right now, also while it plays, without the MPC saving a copy each time. Today every
look at a changed song blocks the screen for about a second, and while the music plays the assistant cannot look at all.

Two ways are to be tried: looking into the memory of the running MPC from outside, and an add-on by another developer that
promises this for my MPC and its current version, but that nobody has tried on this model.

## Expectations

When this is done, I know:

- **E1** whether the assistant can read the notes of my song live, and in which of the two ways. If not, I know why.
- **E2** whether the notes read live are the same as in a copy saved right after, for a drum track and a plugin track.
- **E3** whether this also works while the music plays, without my hearing or seeing anything of it (what is heard is not verified by the
  test, I listen myself).
- **E4** how long it takes for a whole song, and whether it is quicker than the copy of today.
- **E5** that the MPC is as it was before when the trials are over, and that none of my songs was open meanwhile.
- **E6** whether it is worth building in: what it gains over the copy, what it still does not show (for example muted notes), and what
  has to be done again after an update of the MPC.

## Not included

- Changing notes this way: the assistant gets that without it ([049](../049-change-notes-in-clips/intent.md)).
- Building it into the tool: that is decided with the answer.

## Effort

Medium to large: looking into the memory needs no installation and comes first, but finding the song there is the harder work and may fail.
The add-on is only installed if it is still needed and I have said yes to it; the MPC app restarts when it is installed and when it is removed.
