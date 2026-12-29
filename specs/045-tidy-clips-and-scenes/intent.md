# 045 Tidy clips and scenes: intent

**Kind:** feature

_Draft of the assistant (2026-12-29), waits for the approval of the user. Comes before 042._

## Job story

When a song has grown and its clips have leftover names and there are duplicate scenes, I want the assistant to tidy up after
asking me, so I can find my parts again without a lot of typing on the MPC.

## Motivation

While I make music, clips and scenes pile up: leftover names, copies, scenes I no longer need. Tidying up on the MPC is laborious
and takes me out of the music, so I leave it, and later I do not find my parts again. The assistant already knows what is
in the clips and could do this work for me.

## Result

- **E1** I say "tidy up", get a list of what is to be renamed, copied, moved and deleted, and one yes is enough.
- **E2** Afterwards the clips have the names from the list, which say what a clip is and where it belongs, e.g. `Drums Chorus`.
- **E3** I name a scene once, and the assistant makes a copy of it with the same name when I ask.
- **E4** Clips I want in another scene lie there, sound the same and are gone from the old place.
- **E5** Scenes I agreed to delete are gone, everything else is untouched.
- **E6** Before it starts there is a safety copy that I can open on the MPC, with everything as it was before.
- **E7** At the end I am told what was done and what was not.

## Not included

- Giving a scene a new name: the MPC does not let us do that, so the names of the clips say where they belong.
- Changing notes, or the names of tracks.
- Tidying up without being asked.

## Challenge

- **Cheaper way?** Doing it by hand on the MPC. Fine for one name, not for a whole song.
- **If we do nothing?** Nothing breaks; the names stay wrong, and talking about parts by name does not work well.
- **Conflicts with something we decided?** Yes: so far the assistant never touches clips of mine. This is the first time that it can
  delete my work, hence the safety copy.

## Worth

_Open: to be settled with the user._
