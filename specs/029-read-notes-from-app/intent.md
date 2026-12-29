# 029 Read notes from the running app: intent

**Kind:** research

_Draft of the assistant (2026-12-29), waits for the approval of the user. To be answered before
[047](../047-reading-undisturbed/intent.md)._

## Motivation

I want the assistant to know my song as it is right now, also while it plays, without the MPC saving a copy each time. There is
now an add-on by another developer that promises this for my MPC and its current version, but nobody has tried it on this model.

## Result

We know whether the assistant can read the notes of my song live and correctly, without disturbing me or the MPC. The question is
answered when the notes read live are the same as in a saved copy, also while the music plays, or when we know why it does
not work.

## Not included

- Changing notes this way: tempting, but a step of its own after reading works.
- Building it into the tool: that is decided with the answer.
- My real songs: only a throwaway project is open during the test, as the app could crash.

## Effort

Small to medium: one session on the MPC. The add-on is installed for it and removed afterwards; the MPC app restarts both times.
