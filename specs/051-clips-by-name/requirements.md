# 051 Clips by name

**Area:** code · **Version:** v2 · **Depends on:** [048](../048-write-on-every-track-type/requirements.md), [065](../065-e2e-screenshot/requirements.md) (end-to-end test) · **Design:** [design.md](design.md)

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

Found out on the laptop on 2026-12-30, from the code and the sample projects. What was tried on the MPC the same day: [device checks](#device-checks).

| Expectation | Answer                                                                                                                                                                                                                                                                                 |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1          | Yes: the copy holds the names of scenes and clips, also of clips without notes (Berlin-35, scene 5, `Lead 2`). Clips on audio tracks: yes (Q1, seen by the user).                                                                                                                      |
| E2          | Yes: a scene can be asked for by name today, a clip cannot yet.                                                                                                                                                                                                                        |
| E3          | Yes: `SetClipName` works (008, 040). That the names are telling is a matter of the texts for the assistant.                                                                                                                                                                            |
| E4          | Yes. It happens in real songs: Berlin-32 has seven clips named `Chorus` in two scenes. Two scenes with the same name in words: no sample has them.                                                                                                                                     |
| E5          | Yes: the script reads which slots hold a clip and their names, without a copy (`HasClip`, `GetClipName`, used for the selected clip today). For the whole matrix and for scene names: yes, the parts of a long answer sent apart (T1, T2). If the name exists more than once, see D14. |

## Open questions

- **Q1 Does the copy show clips on audio tracks, with their names?** (E1) yes, see the answer at the end. No sample project has one.
  - _Trial:_ in the test project, an audio track with a named clip; save a copy, look in the clip matrix.
  - _Yes, if_ the scene holds an entry for that track with the name.
  - _If no:_ the script may still give place and name (T1). If it does not either, the overview says for such a track that its clips are not shown, and that
    goes to the user, as E1 says all.
    Partly answered on 2026-12-30: a clip made with `CreateClip` on an audio track is in the copy, with name and place (T1). A clip with a recording was not tried (045/T2).
    **Answered: yes,** the user has seen it (2026-12-30); no further trial.
- **Q2 Is it all right that a move the user makes is noticed up to 30 s late?** (E5) Answered by the user on 2026-12-30: only if the API has nothing
  faster. It has: the script reads the places directly (D15).

## Device checks

**T1 and T2 run on 2026-12-30** (results below each), in the test project, with a trial script on the local branch `research/045-colours-clip-names`; afterwards the project was
loaded again without saving and its copy was the same as before. Q1 is the same trial as [045/T2](../045-tidy-clips-and-scenes/requirements.md#device-checks). Raw output is in
[`device/`](device/).

### T1 How long does reading all clip names take, and how long is the answer? (E5, D15)

- _Trial:_ `HasClip` for every track and scene, `GetClipName` where there is a clip, sent as one answer over USB MIDI. Ten times each: the test project as it
  is; a full matrix (clips copied into every slot of 16 tracks and 16 scenes, names of 64 characters); the full matrix while the MPC plays.
  One audio track with a named clip is among them.
- _Noted:_ time inside the script, time from request to answer, bytes and parts, names compared with a saved copy.
- _Good, if_ all names and places equal those in the copy, the script takes at most 100 ms and the answer is there within 1 s. Both limits are
  estimates. For comparison: 256 slots of `ClipIsPlaying` took 9 to 13 ms (009); an answer holds at most 127 parts of 4000 bytes.
- _If no:_ each look-up takes a new copy (D15), and while the MPC plays no places are given: that criterion goes.

**Result (2026-12-30, MPC Live III, firmware 3.11.0.12): yes, if the parts of the answer are sent apart.** ([times](device/times.txt), [log](device/output.txt))

| Project                                                                                 | Inside the script | Request to last part     | Answer                |
| --------------------------------------------------------------------------------------- | ----------------- | ------------------------ | --------------------- |
| as it is (no clip in a scene)                                                           | under 1 ms        | 27 to 50 ms              | 0 bytes               |
| 17 tracks (one audio) × 16 scenes, 272 clips, names of 64 characters, parts 20 ms apart | 7 ms to read      | 144 to 151 ms (10 times) | 20 630 bytes, 6 parts |
| the same while the MPC plays                                                            | 7 ms to read      | 125 to 170 ms (10 times) | the same              |

- All 272 names and places equal those in the saved copy, the audio track included.
- **Parts sent one right after the other are lost:** the laptop got 4069 bytes, the first part and the start of the second, 10 times out of 10, with no overrun on its side.
  Over the timer of the script: parts 1, 5 or 10 ms apart still lost some, 20 ms (10 of 10 complete) and 40 ms (3 of 3) none. Smaller parts were not tried.
- The script has no `os`: times inside it are from the timestamps of the journal.
- The criterion for asking while the MPC plays stays.

### T2 Can the script read the scene names? (E2, E5, D15)

- _Known:_ `sceneProperties[i].Name` of the script's own window gives the name, or the number if there is none (040). `clipMatrix` has no call for it. The window
  shows only some of the rows.
- _Trial:_ in a project with named scenes, also below the window: `SetFollowsTUI(false)`, then move the window down step by step (`BankDown`) and read all
  names. Time as in T1. Before and after: selection, the part of the matrix the screen shows, a picture of the screen.
- _Good, if_ all names equal those in the copy and nothing changes on the screen.
- _If no:_ a look-up by scene name, and the overview, take a new copy (D15).

**Result (2026-12-30): yes.** In a matrix of 16 scenes, scene 2 named `Verse` and scene 12, below the window, `Bridge` (both typed on the screen): all 16 names equal those in the
copy. `SetFollowsTUI(false)`, `SetRows(8)`, `MoveToRow` window by window, then `MoveTo` back and `SetFollowsTUI(true)`: 1.3 to 4 ms (10 times), all in one call, the names are
there right after the move. The screen is the same before and after ([before](device/t2-screen-before.png), [after](device/t2-screen-after.png)). `CanMoveDown` stays `true`
past the end of the matrix: the loop ends at `mpc.clipMatrix.GetRows()`.

## Requirements

Decisions, with reasons: [decisions.md](decisions.md). Changes 007/D5, 007/D6 (for places), 008/D14, 012/D5 and 012/D13.

```mermaid
flowchart TD
  A[User names a clip] --> P[Script says where every clip lies now]
  P --> S{Copy younger than 30 s<br/>with the same places and names?}
  S -- yes --> B[Tool looks in the copy]
  S -- no, or no places --> N[New copy] --> B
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
- A clip on an audio track is marked as a recording, not as one in which no note plays (D13; the copy shows it, Q1).
- A name of its own is one that is not only a figure. The other scenes take one line. What the overview says about scenes today (longest clip, same notes) stays.
- What counts as song content does not change: only notes that play ([ADR 0003](../../docs/adr/0003-audible-notes-only.md)).

### Asking for a clip or a scene by name (D6, D7)

- `get_material` and `material` take the name of a clip instead of a scene. Track and scene can be added to narrow it down; bars and pads work as today.
- Upper and lower case and spaces at the ends do not matter; an umlaut is the same however it is stored (one character or letter and dots).
- If a scene is given to narrow down and its name fits several scenes, the clip is looked for in all of them; the table then counts the clips found.
- Whatever the overview lists can be asked for: a scene is "not found" only if the MPC has none with this number or name.

| The name fits            | Answer                                                                                              |
| ------------------------ | --------------------------------------------------------------------------------------------------- |
| one clip                 | its notes, as today for one track of a scene, with track, scene number and scene name               |
| one clip, no note plays  | track and scene, and that no note plays                                                             |
| one clip, a recording    | track and scene, and that it holds a recording, not notes                                           |
| several clips            | no notes; each with track, scene, length and number of notes, and which of them have the same notes |
| none                     | not found; clips whose name contains the text, and a scene of that name if there is one             |
| several scenes (`scene`) | no notes; each with number and its clips                                                            |
| a scene, no note plays   | number and name, its clips with their marks, or that it holds no clip                               |

### Names of written clips (D8, D9)

- `write_clip` and `write` without a name are refused before anything is sent, for a new clip and for a copy. The limits of a name stay (1 to 64
  characters, no control characters).
- If the MPC refuses the name, the clip stays and the answer says so (as 008/D14).
- The assistant chooses the name and mentions it when it reports. It does not ask about it.
- The name says part, then scene, with a word on what is special if needed. If the scene has only a default name, the word on what is special
  takes its place: `Bass octaves`, not `Bass 5`.

### Places that have changed (D10, D11, D15)

- Before the overview or an answer about a clip or scene uses a copy again, the tool asks the script for the present places: every clip with track, scene
  and name, and the names of the scenes. If anything differs from the copy, it takes a new one. So a move by the user shows at once.
- If the script cannot say it (no answer, unreadable, too many slots, no scene names), the tool takes a new copy instead of using one again.
- The copy stays the source of the notes. Notes the user changes without touching a place or a name, or two clips of the same name that swapped places, can still be up to 30 s old; the answer says from
  when the copy is, as today.
- Before the assistant names a place it knows from earlier, or uses it for a write or a copy, it looks the clip or scene up again by name. If the
  place is another one, it says so.
- If the name is no longer found, it says that, and does not present the old place as true.
- If the name fits several, the assistant does not take the clip at the old place for the one it meant. It compares length, number of notes and
  the clips beside it with what it saw before; if that does not settle it, it asks (E4). The same for a scene without a name of its own: it is
  found by its clips (D14).
- After every command of the tool that changes the project, or may have changed it because its outcome is unknown, the next reading takes a new
  copy, whoever reads (command line or assistant). After a refusal nothing has changed and the copy stays (D11).
- While the MPC plays there is no new copy. A clip asked for by name then gives its places from the script, without notes, and the reason. If the script
  cannot say them either, the assistant says that it cannot check the place now.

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
- Notes of a clip while the MPC plays ([047](../047-reading-undisturbed/requirements.md)).
- Whether the assistant may write without asking first: decided (008/D1). The old sentence in the description of `write_clip` goes when it is
  rewritten here, unless an earlier spec has done it.

## Acceptance criteria

`e2e`: end-to-end test on the MPC, in the test project, with clips of its own. A script cannot name scenes, so scene names are checked with the sample
projects. "Conversation": a fresh assistant with the real MCP server and a made-up MPC, run by the builder (as 048/D16).

Names in the overview:

- [ ] **AK1** The overview shows every clip of the clip matrix with track and name, and every scene with a clip with number and name; compared with the names in the
      file (E1; D4) · `npm test` with Berlin-32, Berlin-34 and Berlin-35; e2e with written clips.
- [ ] **AK2** A clip without notes and one whose notes are all muted are listed and marked, also when they are the only ones in their scene; an empty scene with a name of
      its own is listed, the others are summed up (E1; D4) · `npm test`.
- [ ] **AK3** Asked for by number or name, a scene with only such clips and an empty scene are found: the answer names the clips with their marks, or says that there is
      none. A number the MPC does not have is not found (E1, E2; D4) · `npm test`.
- [ ] **AK4** A clip on an audio track is listed with its name and marked as a recording; asked for by name, the answer says so and gives its place (E1, E2; D4, D13) ·
      e2e with a prepared clip.

Asking by name:

- [ ] **AK5** A clip is found by its name, in other upper and lower case, with spaces at the ends and with an umlaut stored either way (in the file and in the question),
      and the answer has its notes, track and scene (E2; D6) · `npm test`; e2e: write a clip with an umlaut in the name, read it by name.
- [ ] **AK6** A part of a name returns no notes but the names that contain it; the name of a scene given as a clip says that it is a scene (E2; D6) · `npm test`.
- [ ] **AK7** `Chorus` in Berlin-32 returns all seven clips with track and scene and no notes; with a track that has only one of them its notes, with one that has two
      both places (E2, E4; D7) · `npm test`.
- [ ] **AK8** Two scenes with the same name return both with number and clips; a clip name together with that scene name is looked for in both (E2, E4; D7) · `npm test` with
      Berlin-32, its scene `Verse` renamed `Chorus` in the test.
- [ ] **AK9** A figure means the number, although another scene is named so: `1` in Berlin-32 is scene 1 "Chorus", not scene 5 "1" (E2; D7) · `npm test`.

Written clips:

- [ ] **AK10** Without a name nothing is sent to the MPC, for a new clip and for a copy (E3; D8) · `npm test`; e2e: refused, project unchanged.
- [ ] **AK11** A new clip and a copy carry exactly the name given (E3; D8) · e2e: read from the copy.
- [ ] **AK12** Asked for a bass in the chorus, the assistant writes a clip whose name holds part and scene and is not there yet, and does not ask about the name; with a name
      from the user it is that one (E3; D1, D9) · conversation.

Moved clips:

- [ ] **AK13** A clip is written and read by name, then a scene is inserted above it: the same name gives the new scene at once. The second reading comes less than 30 s
      after the first, and the test fails if not (E5; D10, D15) · e2e, the inserted scene is removed again.
- [ ] **AK14** If places and names are the same, the young copy is used again. If a clip has moved, is new, gone or renamed, or a scene is renamed, a new one is taken; also
      if the script gives no places (E5; D15) · `npm test`.
- [ ] **AK15** While the MPC plays, a clip asked for by name gives its track and scene, no notes and the reason (E5; D15) · `npm test`; e2e with playback started by the
      test.
- [ ] **AK16** The project is read, then a clip is written: found by its name at once. Taken back: not found any more at once. Each reading comes less than 30 s after the
      one before, and the test fails if not, as it would prove nothing (E5; D11, D15) · e2e.
- [ ] **AK17** After a write, and after one without an answer, the next reading takes a new copy although places and names are the same; after a refused one it does not
      (E5; D11) · `npm test`.
- [ ] **AK18** A clip that has moved between two questions: the assistant names the new place and says that it has moved. If it is gone, it says so and does not name the
      old place as true (E5; D10) · conversation.
- [ ] **AK19** Two clips have the name, and after a scene is inserted another one lies at the old place: the assistant tells them apart by their notes, or asks if the notes
      are the same; it does not take the one at the old place (E4, E5; D14) · conversation.

Talking:

- [ ] **AK20** Asked what is in the song, the assistant uses the names of scenes and clips (E1) · conversation.
- [ ] **AK21** Asked for a name that two clips have, it asks which one and names track and scene of both; asked for "the bass in the chorus" it does not ask (E4; D2) ·
      conversation, once with clips and once with scenes.
- [ ] **AK22** The tool descriptions hold the rules of "What the assistant is told" (E1, E3, E4, E5) · `npm test`.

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
