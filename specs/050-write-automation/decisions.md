# 050 Write automation: decisions

## Challenge

- **Why now?** A must for the user, not a follow-up (user, 2026-12-29).
- **Cheaper way?** Start with a few movements that are used most (volume, filter), then more. Which ones is asked in the grill phase.
- **If we do nothing?** The user records or draws every movement by hand.
- **Main risk:** the numbers and names of the parameters are unknown: the overview only counts automation events today (follow-up
  "Automation"). They have to be known for writing, and then help for reading as well. Q11 in
  [040](../040-lua-api-probe/requirements.md).
- **Conflicts with something we decided?** Writing into a clip of the user touches
  [ADR 0004](../../docs/adr/0004-write-only-to-new-clips.md), as in [049](../049-change-notes-in-clips/decisions.md); same answer for both.
- **Plugin values can be read from the project file** (2026-12-29, [055](../055-plugin-database/requirements.md)): numbers without names. It helps
  to find out which number is which knob, and the assistant can see where a knob stands before it writes a movement. Whether the numbers for
  automation follow the same order is open.
