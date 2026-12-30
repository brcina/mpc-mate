# 051 Clips by name

**Area:** code · **Version:** v2 · **Depends on:** – · **Design:** –

## Goal

The user and the assistant talk about parts by their names. Scene numbers mean little to the user and go stale as soon as something moves on the
MPC.

## Expectations

The result of [intent.md](intent.md), taken apart: what the user can try and answer with yes or no. The acceptance criteria refer to the
numbers.

- **E1** The assistant sees the names of all my scenes and clips and calls them by these names when it talks to me.
- **E2** I can name a clip or a scene instead of giving a number, and the assistant finds it.
- **E3** Every clip it writes gets a name that says what it is, chosen without asking me. If I give a name, mine counts.
- **E4** If a name fits more than one clip or scene, it asks which one I mean and tells them apart by track and scene.
- **E5** If a clip has moved since the assistant last saw it, it finds it by its name and tells me where it is now, instead of sending me to the
  old place.

## Can it be met?

Found out on the laptop on 2026-12-30, from the code and the sample projects. Nothing was tried on the MPC for this spec.

| Expectation | Answer                                                                                                                                                       |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1          | Yes: the copy holds the names of scenes and clips, also of clips without notes (Berlin-35, scene 5, `Lead 2`). Clips on audio tracks: `unknown` (Q1).        |
| E2          | Yes: a scene can be asked for by name today, a clip cannot yet.                                                                                              |
| E3          | Yes: `SetClipName` works (008, 040). That the names are telling is a matter of the texts for the assistant.                                                  |
| E4          | Yes. It happens in real songs: Berlin-32 has seven clips named `Chorus` in two scenes, Berlin-35 two scenes named `1`.                                       |
| E5          | Yes, from a new copy. Gap: a copy younger than 30 s is used again, so a move by the user within that time is missed (D11). Not while the MPC plays (007/D6). |

## Open questions

- **Q1 Does the copy show clips on audio tracks, with their names?** (E1) `unknown`: no sample project has one. Needs the MPC, answered before the design
  is finished.
  - _Trial:_ in the test project, an audio track with a named clip; save a copy, look in the clip matrix.
  - _Yes, if_ the scene holds an entry for that track with the name.
  - _If no:_ the overview says for such a track that its clips are not shown, and that goes to the user, as E1 says all.

## Requirements

Decisions, with reasons: [decisions.md](decisions.md). Changes 007/D5, 008/D14, 012/D5 and 012/D13.

```mermaid
flowchart TD
  A[User names a clip] --> B[Tool looks in the copy]
  B --> C{How many have this name?}
  C -- one --> D[Notes, with track and scene of now]
  C -- several --> E[Places only]
  E --> F[Assistant asks which one]
  C -- none --> G[Says so, offers similar names]
```

### All names in the overview (D4, D5)

- Every scene with a clip or with a name of its own is listed with number and name, and below it every clip with track and name. Nothing is
  filtered, default names and names equal to the track included.
- A clip in which no note plays is listed and marked. Why (empty, muted, outside the played range) is not said there.
- The other scenes take one line. What the overview says about scenes today (longest clip, same notes) stays.
- What counts as song content does not change: only notes that play ([ADR 0003](../../docs/adr/0003-audible-notes-only.md)).

### Asking for a clip or a scene by name (D6, D7)

- `get_material` and `material` take the name of a clip instead of a scene. Track and scene can be added to narrow it down; bars and pads work as today.
- Upper and lower case and spaces at the ends do not matter; an umlaut is the same however it is stored.

| The name fits            | Answer                                                                                              |
| ------------------------ | --------------------------------------------------------------------------------------------------- |
| one clip                 | its notes, as today for one track of a scene, with track, scene number and scene name               |
| one clip, no note plays  | track and scene, and that no note plays                                                             |
| several clips            | no notes; each with track, scene, length and number of notes, and which of them have the same notes |
| none                     | not found; clips whose name contains the text, and a scene of that name if there is one             |
| several scenes (`scene`) | no notes; each with number and its clips                                                            |

### Names of written clips (D8, D9)

- `write_clip` and `write` without a name are refused before anything is sent, for a new clip and for a copy. The limits of a name stay (1 to 64
  characters, no control characters).
- If the MPC refuses the name, the clip stays and the answer says so (as 008/D14).
- The assistant chooses the name and mentions it when it reports. It does not ask about it.

### Places that have changed (D10, D11)

- Before the assistant names a place it knows from earlier, or uses it for a write or a copy, it looks the clip or scene up again by name. If the
  place is another one, it says so.
- If the name is no longer found, it says that, and does not present the old place as true.
- After `write_clip` or `take_back_clip` the next reading takes a new copy.
- While the MPC plays there is no copy: the assistant says that it cannot check the place now.

### What the assistant is told

In the tool descriptions, which are always sent (follow-up of 2026-11-29), in general words, not drawn from one project:

- Talk about scenes and clips by name; add track and scene where the name alone does not tell them apart.
- A name can be a default or a leftover of a copy. If name and notes do not fit, the notes are right.
- Several fit: ask, never choose. If the user has already said which ("the bass in the chorus"), there is nothing to ask.
- The rules for names (D9) and for places (D10).

### What the user sees

Wording and syntax are for the design.

```text
$ mpc-mate overview
Material (clip matrix, shared by all sequences, not part of the song until recorded):
  scene 3 "Chorus" · 3 clips · longest clip 12 bars
     Bass "Bass Chorus octaves" · Lead "Lead 3" · Pad "Pad" (no note plays)
  scene 4 "Chorus 2" · 1 clip · longest clip 12 bars
     Bass "Bass Chorus octaves"
  scenes 1, 2, 5 to 16: empty

$ mpc-mate material --clip "lead 3"
## Clip "Lead 3" · Lead, scene 3 "Chorus" · …

$ mpc-mate material --clip "bass chorus octaves"
2 clips are named "Bass Chorus octaves":
  Bass, scene 3 "Chorus" · 12 bars, 40 notes
  Bass, scene 4 "Chorus 2" · 12 bars, 40 notes, same notes as in scene 3

$ mpc-mate material --clip "octaves"
No clip is named "octaves". Similar: "Bass Chorus octaves" (Bass, scenes 3 and 4)

$ mpc-mate write --track Bass --scene 5 --beats 16 notes.json
Not written: the clip needs a name.
```

**Non-goals**

- Renaming clips that are there, and scenes: [045](../045-tidy-clips-and-scenes/intent.md). The MPC lets no script name a scene.
- Names made up from the content of old clips; finding out why a clip lay in another scene (intent).
- Arrange clips by name (D5).
- Refusing a name that exists already (D9).
- A target scene given by name in `write_clip`: the assistant finds the number in the overview.
- Checking in the script that the clip to copy is still the one meant (D12).
- Finding clips by name while the MPC plays ([047](../047-reading-undisturbed/requirements.md)).
- Whether the assistant may write without asking first: decided (008/D1). The old sentence in the description of `write_clip` goes when it is
  rewritten here, unless an earlier spec has done it.

## Acceptance criteria

`e2e`: end-to-end test on the MPC, in the test project, with clips of its own. A script cannot name scenes, so scene names are checked with the sample
projects. "Conversation": a fresh assistant with the real MCP server and a made-up MPC, run by the builder (as 048/D16).

Names in the overview:

- [ ] The overview shows every clip of the clip matrix with track and name, and every scene with a clip with number and name; compared with the names in the
      file (E1; D4) · `npm test` with Berlin-32, Berlin-34 and Berlin-35; e2e with written clips.
- [ ] A clip without notes and one whose notes are all muted are listed and marked, also when they are the only ones in their scene; an empty scene with a name of
      its own is listed, the others are summed up (E1; D4) · `npm test`.
- [ ] A clip on an audio track is listed with its name (E1; D4) · e2e with a prepared clip; waits for Q1.

Asking by name:

- [ ] A clip is found by its name, in other upper and lower case and with an umlaut, and the answer has its notes, track and scene (E2; D6) · `npm test`; e2e: write
      a clip with an umlaut in the name, read it by name.
- [ ] A part of a name returns no notes but the names that contain it; the name of a scene given as a clip says that it is a scene (E2; D6) · `npm test`.
- [ ] `Chorus` in Berlin-32 returns all seven clips with track and scene and no notes; with a track that has only one of them its notes, with one that has two
      both places (E2, E4; D7) · `npm test`.
- [ ] Two scenes with the same name return both with number and clips; a figure means the number, although another scene is named so (Berlin-35, `1`) (E2, E4;
      D7) · `npm test`.

Written clips:

- [ ] Without a name nothing is sent to the MPC, for a new clip and for a copy (E3; D8) · `npm test`; e2e: refused, project unchanged.
- [ ] A new clip and a copy carry exactly the name given (E3; D8) · e2e: read from the copy.
- [ ] Asked for a bass in the chorus, the assistant writes a clip whose name holds part and scene and is not there yet, and does not ask about the name; with a name
      from the user it is that one (E3; D1, D9) · conversation.

Moved clips:

- [ ] A clip is written and read by name, then a scene is inserted above it: more than 30 s later the same name gives the new scene (E5; D10) · e2e, the inserted
      scene is removed again.
- [ ] Right after a write the clip is found by its name, right after a take back no more (E5; D11) · e2e.
- [ ] A clip that has moved between two questions: the assistant names the new place and says that it has moved. If it is gone, it says so and does not name the
      old place as true (E5; D10) · conversation.

Talking:

- [ ] Asked what is in the song, the assistant uses the names of scenes and clips (E1) · conversation.
- [ ] Asked for a name that two clips have, it asks which one and names track and scene of both; asked for "the bass in the chorus" it does not ask (E4; D2) ·
      conversation, once with clips and once with scenes.
- [ ] The tool descriptions hold the rules of "What the assistant is told" (E1, E3, E4, E5) · `npm test`.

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
