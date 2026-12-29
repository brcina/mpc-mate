# 055 Plugin database: intent

**Kind:** feature

_Draft of the assistant (2026-12-29), waits for the approval of the user._

## Motivation

The assistant does not know the plugins of my MPC. On the drum synth it sees only a note such as "D-2" and does not know that a
hi-hat plays there, and it cannot tell what the knobs of a plugin do or how they are set. I have to explain it, again in every song.

## Result

There is one collection of what we know about the plugins and their presets: which drum lies on which note, what the knobs mean, and what I
have told about a sound. I say something once in the conversation, and the assistant knows it in every song.

## Not included

- Filling the collection by itself: at first it grows by what I say, automatic sources such as [053](../053-learn-preset-sounds/intent.md)
  come later.
- All plugins and all knobs: we begin with the drum synth and the knobs that matter.
- Turning knobs.

## Effort

Medium: the collection itself is small, finding out which value belongs to which knob takes some tries on the MPC.
