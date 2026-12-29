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

User, 2026-12-29. The same for 045, 049 and 061, so it is decided once:

- **The tool asks, not only the program around it.** The permission prompt of Claude Code can be switched off (auto mode), so the question before
  changing or deleting something of the user must not depend on it.
- **The user can switch the asking off**, like an auto mode: a yes given in advance. Being asked about everything is annoying at times.
- To settle: how it is switched on (said in the conversation, or a setting) and for how long (this task, this session, always); whether deleting
  still asks. Proposal of the assistant: only the user switches it on, the safety copy and the way back stay in every case, and the
  assistant says afterwards what it has changed.
