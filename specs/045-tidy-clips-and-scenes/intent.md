# 045 Tidy clips and scenes: intent

**Kind:** feature

- [ ] Approved by the user

_Comes before 042._

## Motivation

While I make music, clips and scenes pile up: leftover names, copies, scenes I no longer need. Tidying up on the MPC is laborious
and takes me out of the music, so I leave it, and later I do not find my parts again. The assistant already knows what is
in the clips and should have the tools to do this work for me.

## Expectations

The assistant has what it needs to tidy up. How it tidies up, I tell it.

- **E1** It renames clips and tracks.
- **E2** It moves or copies a clip into another scene. The clip sounds the same there.
- **E3** It copies a scene, name included.
- **E4** It gives a scene or a track a colour.
- **E5** It deletes clips and scenes, only those I told it to delete. _(Not verified by the test: the tool cannot know what I said.)_
- **E6** Before anything is changed there is a safety copy that I can open on the MPC, with everything as it was before.
- **E7** Nothing is overwritten, and if something no longer lies where the assistant thought, it stops there.
- **E8** Afterwards I am told what was changed and what was not.

## Not included

- A new name for a scene: the MPC does not let us do that, so the names of the clips say where they belong.
- A colour for a single clip: the MPC does not let us do that either.
- Changing notes.
- Tidying up without being asked.

## Effort

Medium: renaming, colouring and deleting is little work, moving clips and the safety copy need care and a test on the MPC.
