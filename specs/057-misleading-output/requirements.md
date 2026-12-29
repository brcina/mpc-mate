# 057 Misleading output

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

Moved from [042](../042-key-of-tuned-pads/requirements.md) (2026-12-29), nothing decided.

### Chord name looks like a note

The chord name after a chord looks like a note: `[C#2 G#2] C#5` means a power chord on C#, but C#5 is also a
note name, so an assistant can read it as a third note. Mark it, e.g. `[C#2 G#2] (chord C#5)`. Changes the note
format of 012. (Device test of #3, 2026-11-30)

### Transpose split in the track header

Transpose split: the track header shows only the sum (`transpose +24`); with a sequence transpose the assistant
took it for a change on every track. Show `transpose +24 (track +12, sequence +12)`? (Manual test 015,
2026-12-11)

Moved from the follow-ups on 2026-12-29, nothing decided:

### Assistant takes the estimate as the song's key

The assistant takes the estimate D# minor as the song's key and calls a scene with an unread tag by the scale
in its name (024 conversation tests, before and after). Ideas: an overview line for an unread scene tag, and a
stronger "Chromatic: one of seven scales" wording. (2026-12-11)

### Key tag with a flat root names notes in sharps

A key tag with a flat root names the scale's notes in sharps (024/D7):
`key Eb Major (sequence name: D# F G G# A# C D)`. Spell the notes as the root is written, or add `= D#`. (AI
review of 024, 2026-12-11)
