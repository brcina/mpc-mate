# 048 Write on every track type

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

### Write clips on every track type

`write_clip` refuses everything but plugin tracks (008/D12), because nothing else was tried on the device. Wanted (daily use,
2026-12-29): no limit by track type, drum kits first. For drum kits the notes are known (`padNoteMap` in the copy), so the
assistant could name pads (`A01`) instead of note numbers. Needs a device check per type (drum, keygroup, MIDI); an audio
track has no notes and stays refused. Also open: the drum plugins, refused as drum machines today. Needs a spec.
