# 049 Change notes in clips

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

### Change notes in an existing clip

Wanted (daily use, 2026-12-29): delete or change single notes in a clip of the user after asking, with undo; and hand over a
part recorded with Note Repeat to have it humanised (velocity, length, timing, notes left out). The API cannot return the
notes that are there, so a script cannot delete one of them directly (see [034](../034-write-sequences/requirements.md)). Two ways:

1. **Small step:** the tool reads the clip from the copy and writes the changed version into an empty slot. Possible for the
   assistant today on plugin tracks, but note by note; a tool that takes only the changes would save much. Keeps ADR 0004.
2. **In place:** delete the clip and make it again in the same slot. Loses what the script cannot write (e.g. automation), and
   changes [ADR 0004](../../docs/adr/0004-write-only-to-new-clips.md).

Drum kits need "Write clips on every track type" first.

Update 2026-12-29: a third way, the Clip Bridge deletes and replaces single notes as one undo step, by its documentation; not tried on
the Live III, and it runs inside the app ([029](../029-read-notes-from-app/requirements.md)).

### Write a part as a file instead of note by note

Write a part as a file instead of note by note: `LoadTrack` and `LoadSequence` of the Lua API load `.xtk` and `.sxq`
files, and the app also knows `.mid` and `.mpcpattern`. Could take one undo step, or change notes that are already
there. Nothing tried. Look at it when 007 and 008 run, as an improvement. (User, 2026-12-12)
Update 2026-12-20 (SDK): `.mpcpattern` is documented (JSON, notes with probability, ratchet, modifiers, CC, pitch bend,
960 pulses per quarter, loading replaces all events of the current clip in one undo step), and 3.11 adds
`mpc.filesystem.Write`, so the script could write the file itself. Open: does `project.Load` take it.

### SDK: does project.Load take .mpcpattern or .mid

SDK: the Lua `project.Load` takes a file path; whether it takes a `.mpcpattern`, `.mid` or `.xtk` like the file
browser does is not documented (see "Write a part as a file"). Device check: Q6 of
[040](../040-lua-api-probe/requirements.md), open.

### Asking before a change, and switching it off

In a spec of its own for all changes: [062](../062-permissions/requirements.md) (user, 2026-12-29).

**Answers from [040](../040-lua-api-probe/requirements.md#outcome)** (2026-12-29, firmware 3.11.0.12), a recommendation, nothing decided:

- **Changing in place works (Q10):** `DeleteEvent` and `SetNoteVelocity` act on a note made by hand if the string is built from the same
  note, time, velocity, length and ratchet. The tool has these from the copy. Each change is one undo step. Recommended first:
  a changed copy made with `CopyClip` (notes, ratchets, automation stay), which keeps ADR 0004.
- **Risk:** a new note brings two automation points (132, 133), and in one case removed those of a note at the same place without
  undo. Check this before building.
- **Loading a file (Q6):** `project.Load` takes `.mpcpattern` and `.mid` and replaces all events, automation included. Use only
  `.mpcpattern` (one undo step); `.mid` cannot be undone. A script cannot write the file (no `mpc.filesystem.Write`), so the tool
  would copy it over SSH.
