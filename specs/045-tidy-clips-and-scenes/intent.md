# 045 Tidy clips and scenes: intent

**Kind:** feature

_Draft of the assistant (2026-12-29); the user wants it before 042, the rest is not yet confirmed._

## Job story

When a song has grown and its clips have leftover names and there are duplicate scenes, I want the assistant to tidy up after
asking me, so I can find my parts again without a lot of typing on the MPC.

## Why

Renaming and deleting one by one is laborious on the MPC. The assistant already knows what is in the clips and can propose good
names, but today I have to enter each of them myself.

## Afterwards

The assistant proposes a list of names and of scenes to delete. After my yes it makes a safety copy
of the project, renames, copies and moves clips and scenes, deletes what is no longer needed and says what was done.

## Not included

- Names of scenes, as long as no safe way is known (see the open questions).
- Changing notes, names of tracks.
- Finding names without being asked ([013](../013-content-based-naming/requirements.md)).

## Challenge

- **Cheaper way?** Typing the names on the MPC, or on the laptop with the Remote Screen Viewer of Akai. Fine for one name, not
  for a whole song.
- **If we do nothing?** Nothing breaks; names stay wrong, and talking about parts by name does not work well.
- **Conflicts with another spec?** Yes: [ADR 0004](../../docs/adr/0004-write-only-to-new-clips.md) says that clips of the user are
  never changed. Needs a new ADR. Deleting a scene is the first command that can destroy work of the user.

## Worth

_Open: to be settled with the user. Guess: small, as the script has the parts already; the care goes into deleting._
