# 068 Many notes as pattern: intent

**Kind:** improvement

**Merged into [056](../056-longer-clips/intent.md)** (user, 2027-01-01, [056/D9](../056-longer-clips/decisions.md)). Kept as a record.

- [x] Approved by the user (2027-01-01)

## Motivation

A write takes at most 256 notes, as each one is sent over MIDI by itself. That is too few for a long part with drums. And the assistant spends tokens on
every note, also when the bars repeat.

## Expectations

- **E1** The assistant writes a clip with as many notes as I ask for. Only the MPC itself sets a limit, and if I run into it, the assistant tells me.
- **E2** Many notes arrive fast, without me noticing which way the tool takes.
- **E3** For a part that repeats, the assistant gives the repeated bars once and says what differs, instead of every note.

## Not included

- Setting and deleting single notes in a clip that is there: that is [049](../049-change-notes-in-clips/intent.md).
- Longer clips: that is [056](../056-longer-clips/intent.md).

## Effort

Medium: a second way to write, over SSH, and how long the MPC takes to load many notes is not measured.
