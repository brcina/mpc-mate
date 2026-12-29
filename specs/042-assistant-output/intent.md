# 042 Assistant output: intent

**Kind:** improvement

- [ ] Approved by the user

_Draft (2026-12-26), not yet talked over with the user._

## Job story

When I ask the assistant about the sound and the notes of my song, I want it to read the output as the MPC means it, so I
can trust its musical advice.

## Why

In three places the output leaves something out or can be misread: the key in which a tuned pad sounds, the name of a chord,
and where a transposition comes from. The first one came up in daily use: the assistant had to read the
project file itself.

## Afterwards

The assistant knows in which key a pad with a sample sounds, no longer takes a chord name for a note,
and sees whether a track or the whole sequence is transposed.

## Not included

The drum synth: that is [055](../055-plugin-database/intent.md). Other gaps of the output (scene names, preset categories, automation); they stay follow-ups.

## Challenge

- **Cheaper way?** Only the first point; the other two are small texts in the same place and are cheap to do along with it.
- **If we do nothing?** Advice about key and register of pads stays unreliable, or the user has to look at the MPC.
- **Conflicts with another spec?** Changes 021/D2, which left the tune out with Warp on; its reason, that drum notes have no pitch that matters, is refuted by
  daily use.

## Worth

_Open: to be settled with the user._
