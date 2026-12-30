# 0014 The assistant changes the notes of a clip the user names

**Status:** Accepted (2026-12-30, grill phase of spec 049) · **Date:** 2026-12-30 · **Spec:** 049 · **Amends:** [0004](0004-write-only-to-new-clips.md)

## Context

By [ADR 0004](0004-write-only-to-new-clips.md) existing clips are never modified: a script cannot read notes and can change only those it has made. The user wants the assistant to work on what
they have recorded. Since then two things are known: the notes come from the copy of the project (0009), and the MPC loads a file with all events of a clip in one go (049, device test).

## Decision

- The assistant may change the notes, length and loop of a clip that the user has named, without asking first.
- Before that the clip is kept on the computer, complete and read back. If that fails, nothing is changed.
- Nothing is changed if the clip is no longer as the assistant has read it. After the change the result is compared with what was intended; a difference is reported.
- The way back is the kept original, loaded in the same way, not the undo history of the MPC. If the clip was changed since, it is replaced only after the user agrees.
- The clip is changed by loading a file with all its events, not note by note. What the tool does not know in it stays as it is.
- Deleting a clip of the user, clips of the Arrange and audio clips stay excluded. `write_clip` still writes only into empty slots.
- As in 0004: only the official script API, no patching of MPC code or memory.

## Consequences

- Work of the user can be overwritten now. The kept original and the two checks take the place of "never".
- Right before the load, for about two seconds, only another name or another number of events is noticed; any other change of the user is lost (accepted by the user, 2026-12-30).
- The Undo button on the MPC is not a reliable way back: a change is several undo steps. This departs from 0004, by which every write can be undone by hand.
- Every change needs the USB cable and SSH and takes at least two copies, so it takes a few seconds.
- What loading a file does to a clip depends on the firmware. The comparison afterwards notices when that changes.
- The originals lie outside the project: on another computer they are not there.
