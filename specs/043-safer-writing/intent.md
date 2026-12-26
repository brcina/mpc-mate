# 043 Safer writing: intent

**Kind:** improvement

_Draft of the assistant (2026-12-26), not yet challenged with the user._

## Job story

When I let the assistant write into my project, I want it to know the tracks and to be told the real reason when something
fails, so I need not guess what went wrong.

## Why

An error of the MPC can look like a track that does not exist, the current state names only tracks with a started clip, and
clips end at 64 beats without a technical reason.

## Afterwards

A refused write names the true reason, the assistant sees which tracks exist, and longer clips can be written.

## Not included

Changing notes that are already there, writing into sequences (034), and a new way to take a clip back.

## Challenge

- **Cheaper way?** The three could be done one by one; each needs a new script on the MPC and a device test, so one session for all is less work.
- **If we do nothing?** Nothing wrong is written; only the messages mislead, and long clips are refused.
- **Conflicts with another spec?** Touches 008/D11 (length of a clip), 009/D4 and the state line of 035. The device session can be shared with 040.

## Worth

_Open: to be settled with the user._
