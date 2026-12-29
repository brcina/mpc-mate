# 053 Learn preset sounds

**Area:** code | device | both · **Version:** v1 | v2 | … · **Depends on:** – · **Design:** –

## Goal

What should work afterwards, and why does it matter?

## Expectations

The result of [intent.md](intent.md), taken apart: what the user can try and answer with yes or no. The acceptance criteria and
the manual test refer to the numbers.

- **E1** …

## Open questions

- …

## Requirements

_Outcome of the grill phase. What and why, no implementation._

Decisions, with reasons: [decisions.md](decisions.md).

**Non-goals**

- …

User-visible behaviour: commands, output examples, messages, configuration.

## Acceptance criteria

- [ ] …

## Outcome

_After the build: findings, deviations._

## Input for the grill phase

Moved from the follow-ups on 2026-12-29, nothing decided:

### Learn how a preset sounds and keep it

Idea (daily use, 2026-12-29): the assistant knows only the name of a preset. It should find out once how the preset sounds and
keep that for every song: held or decaying, release time, sounding octave, bright or dark, a rhythm of its own; per track also
the frequency range and where tracks overlap. Open: can a preset be played and recorded from outside at all (`mpc.exporter`
crashed the app, 006)? Cheaper first step: the user says it once and it is kept ([018](../018-song-notes/requirements.md) is per
song, this would be per preset). Analysis of audio: [010](../010-mixdown-analysis/requirements.md).
