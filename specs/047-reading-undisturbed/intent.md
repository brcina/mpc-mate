# 047 Reading undisturbed: intent

**Kind:** improvement

_Draft of the assistant (2026-12-29). Depends on [029](../029-read-notes-from-app/intent.md), which is looked at first (user,
2026-12-29); its answer may change this page, so the approval waits for it._

## Motivation

When the assistant looks at my song, a window appears on the MPC for a moment and I cannot use it meanwhile. This happens again
and again, also when I changed nothing. While the song plays the assistant cannot look at it at all, so I have to stop the
music and ask again.

## Result

The assistant interrupts me only when I changed something since it last looked, and never while the music plays. If it then
works with an older state, it says so and how old it is, and after a new look it knows which clips have changed.

## Not included

- Never interrupting at all: after a change the MPC still has to save once. Reading the song without saving is a research of its
  own ([029](../029-read-notes-from-app/requirements.md)).
- The newest notes while the music plays: the assistant gets them once the music has stopped.

## Effort

Medium: comparing the clips is little work, but whether the MPC tells reliably that something changed has to be tested first.
