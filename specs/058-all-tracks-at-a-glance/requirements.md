# 058 All tracks at a glance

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

Moved from [043](../043-true-error-reasons/requirements.md) (2026-12-29), nothing decided.

### The current state names only started clips, not all tracks

Found in the manual test of 035 (2026-12-20): `mpc-mate state` and the "in front of you" line name the selected track and
the clips that are started, so a track without a started clip (here `Lead`) does not appear, and the assistant cannot
tell from it which tracks exist. The track names came only from a refused `write` ("Tracks: …"). To talk over with the
user: should `state` also list the tracks (name and type, from `normalTracks`; the script knows both), and how long may
the line get with 8 to 64 tracks. Touches 009/D4 and the state line of 035.
