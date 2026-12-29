# 062 Permissions: intent

**Kind:** feature

- [x] Approved by the user (2026-12-29)

## Motivation

Soon the assistant will not only write new clips, but also rename, replace, delete and change settings in my song. I do not want it to do that
unasked, but being asked about every little thing is annoying and takes me out of the music.

## Result

I decide what the assistant may do without asking, what it has to ask for and what it must never do. That stays so in later sessions, and I
can set it differently for each song.

## Not included

- The assistant giving itself more rights: only I can do that.
- Doing without the safety copy and the way back: they stay, also when nothing is asked.
- The permissions of Claude Code itself: they stay as they are.

## Effort

Medium: the rules are simple, but every action that changes something has to go through them, and the assistant must not be able to get around
them.
