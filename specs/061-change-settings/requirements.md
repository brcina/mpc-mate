# 061 Change settings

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

### Write settings from the assistant

Write settings from the assistant (track transposition `SetTrackTransposition`, audio tuning); split off from 008 (user, 2026-12-20), not tried on the device. Needs a spec of its own.
Knobs of plugins: their values can be read from the project file ([055](../055-plugin-database/), 2026-12-29).

### Asking before a change, and switching it off

In a spec of its own for all changes: [062](../062-permissions/requirements.md) (user, 2026-12-29).
