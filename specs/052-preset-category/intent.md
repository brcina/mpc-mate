# 052 Preset category: intent

**Kind:** improvement

- [x] Approved by the user (2026-12-29)

## Motivation

The assistant knows only the name of a sound, and a name like "Dim Dog" does not tell whether it is a bass, a pad or a lead. On the
MPC I see the category next to it, the assistant does not and has to ask me.

## Result

The assistant sees the category of each sound in my song, the same one the MPC shows. Some sounds have no category on
the MPC. For those the assistant says "category unknown" and does not guess one from the name.

My own presets are listed under "User" on the MPC, which does not tell the sound. For those the assistant says "User" and adds which category
the name suggests, marked as a guess ("User, by its name probably a bass").

## Not included

- How a preset really sounds: that is [053](../053-learn-preset-sounds/intent.md).
- What I tell about a sound myself, also a category where the MPC has none: that is [055](../055-plugin-database/intent.md).

## Effort

Small to medium: the name of the preset is in the project already, the category is in the names of the preset files on the MPC.
