# 051 Clips by name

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

### Written clip found in another scene

Daily use, 2026-12-29: `write_clip` reported scene 5 for a clip; later it lay in scene 3 with all its notes, scenes 4 and 5 were no
longer there, scene 6 was unchanged. Cause unknown. The script checks after `CreateClip` that the slot holds a clip and is
selected, so a move on the device is more likely than a wrong write; not proven. Do: when it happens again, read right
after the write and compare. The assistant should read again before it names a scene it wrote to earlier.

### Show all scene and clip names in the overview

Show all scene and clip names in `overview`, nothing filtered: the user refers to parts by name, and the
assistant sees name and notes side by side and can judge a misleading name better than a rule in the code.
The note that names may be defaults or copy leftovers goes into the `get_overview` tool description (always
sent, unlike the server `instructions`); wording still open, it must be general, not drawn from one project.
Changes the names decision in 012; touches 004. (Device test of #2, 2026-11-29)
Update 2026-12-29 (daily use): scene numbers in a conversation help little and go stale when clips move. Wanted besides: a clip
can be asked for by its name (`get_material` requires a scene), and every written clip gets a telling name (`name` in
`write_clip` is optional today).
