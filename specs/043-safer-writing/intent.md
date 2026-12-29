# 043 Safer writing: intent

**Kind:** improvement

- [ ] Approved by the user

_Draft (2026-12-26), not yet talked over with the user._

## Job story

When I let the assistant write into my project, I want it to know the tracks and to be told the real reason when something
fails, so I need not guess what went wrong.

## Why

An error of the MPC can look like a track that does not exist, and the current state names only tracks with a started clip.

## Afterwards

A refused write names the true reason, and the assistant sees which tracks exist.

## Not included

Longer clips ([056](../056-longer-clips/intent.md)), changing notes that are already there, writing into sequences (034), and a new way to take a clip back.

## Challenge

- **Cheaper way?** The two could be done one by one; each needs a new script on the MPC and a device test, so one session for both is less work.
- **If we do nothing?** Nothing wrong is written; only the messages mislead.
- **Conflicts with another spec?** Touches 009/D4 and the state line of 035. The device session can be shared with 040.

## Worth

_Open: to be settled with the user._
