# 045 Tidy clips and scenes: intent

**Kind:** feature

- [ ] Approved by the user

_Comes before 042._

## Motivation

While I make music, clips and scenes pile up: leftover names, copies, scenes I no longer need. Tidying up on the MPC is laborious
and takes me out of the music, so I leave it, and later I do not find my parts again. The assistant already knows what is
in the clips and should have the tools to do this work for me.

## Expectations

- **E1** When I say "tidy up", the assistant names the clips that I have not named myself, without asking back. A clip says what it is and
  where it belongs: the bass in the scene Chorus is called `Bass Chorus`. Names I chose stay, unless I say otherwise.
- **E2** It takes the part from the name of the scene, or from what I tell it. If it has neither, it leaves those clips and tells me.
- **E3** When I ask, it renames any clip.
- **E4** When I ask, it moves or copies a clip into another scene. The clip sounds the same there, and nothing is overwritten.
- **E5** When I ask, it copies a scene, name included.
- **E6** When I ask, it gives a scene or a track the colour I want.
- **E7** It deletes only what I told it to delete. What else could go it only names.
- **E8** Before it changes anything there is a safety copy that I can open on the MPC, with everything as it was before.
- **E9** Afterwards it tells me briefly what it changed and what it did not.

## Not included

- A new name for a scene: the MPC does not let us do that, so the names of the clips say where they belong.
- A colour for a single clip: the MPC does not let us do that either.
- Changing notes, or the names of tracks.
- Tidying up without being asked.

## Effort

Medium: renaming, colouring and deleting is little work, moving clips and the safety copy need care and a test on the MPC.
