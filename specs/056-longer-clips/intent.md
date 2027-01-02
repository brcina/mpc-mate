# 056 Longer clips with many notes: intent

**Kind:** improvement

- [x] Approved by the user (2027-01-02)

_E2 to E4 changed and E5 dropped on 2027-01-02 ([D24, D30](decisions.md))._

## Motivation

The assistant can write a clip of at most 16 bars and 256 notes. That is far too short for a lead that takes its time, with pauses between the phrases, and
too few notes for a long part with drums. A long clip that cannot be filled as I like is only half the function.

## Expectations

- **E1** The assistant writes a clip as long as I ask for.
- **E2** Only the MPC itself limits the length. The number of notes in one write has a limit that I set myself, 256 unless I raise it. If I run into either, the assistant tells me.
- **E3** Up to my limit, the assistant writes a clip with as many notes as I ask for: all of them, or none.
- **E4** A write with many notes takes a while, and the MPC cannot be used meanwhile. The assistant waits until it is done and does not report it as failed.

## Not included

- Making clips longer that are already there.
- Other time signatures than 4/4.
- Setting and deleting single notes in a clip that is there: that is [049](../049-change-notes-in-clips/intent.md).
- Several clips at once: that is 069.
- Giving repeated bars once: a line in [BACKLOG.md](../../BACKLOG.md).
- A second way to write notes, as a file over SSH.
- Taking back a write that has pushed itself out of the undo history of the MPC: that is [066](../066-take-back-full-history/intent.md).

## Effort

Small: long clips are built. To do: the setting, a request in parts, the time the tool waits.
