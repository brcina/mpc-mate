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
[040](../040-lua-api-probe/requirements.md), parked.

### Asking before a change, and switching it off

User, 2026-12-29. The same for 045, 049 and 061, so it is decided once:

- **The tool asks, not only the program around it.** The permission prompt of Claude Code can be switched off (auto mode), so the question before
  changing or deleting something of the user must not depend on it.
- **The user can switch the asking off**, like an auto mode: a yes given in advance. Being asked about everything is annoying at times.
- To settle: how it is switched on (said in the conversation, or a setting) and for how long (this task, this session, always); whether deleting
  still asks. Proposal of the assistant: only the user switches it on, the safety copy and the way back stay in every case, and the
  assistant says afterwards what it has changed.
