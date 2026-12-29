# 056 Longer clips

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

### Clips longer than 64 beats

Found in the review of 035 (user, 2026-12-25): `write` takes 1 to 64 beats; more is refused with a message, nothing is cut.
No technical reason is known, the limit comes from the old rule of at most 16 bars (008/D11). Proposal: drop it in the
tool (`MAX_BEATS`) and in the script (`well_formed`, 61440 pulses), the limit of 256 notes stays. Then try a clip of 128
beats on the MPC. The length of the sequence as a fixed length was talked about and is not proposed: a clip of 2 bars
shall loop in a sequence of 32; the assistant sees the lengths in the overview and can suggest one.
Daily use (2026-12-29): 16 bars were too short for a lead; wanted is no limit at all. With longer clips the 256 notes per
write may become the next limit; the number is a guess, so measure the time of a write with more notes in the same session.
