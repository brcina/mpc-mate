# 050 Write automation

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

### Automation

Automation, moved from the Follow-ups (2026-12-11): the overview only counts automation events (`parameter`
numbers unknown). Which parameters are automated, and does it change how a pad sounds? (Spec 017, 2026-12-06)
Writing it is [050](../050-write-automation/) (2026-12-29); the names of the knobs would come from
[055](../055-plugin-database/).

### SDK: show MIDI automation

SDK: show MIDI automation (ids 0 to 127 are CC numbers, 128 pitch bend, 129 channel pressure, 130 program change,
131 poly aftertouch) instead of only counting it; the other ids stay unknown.
