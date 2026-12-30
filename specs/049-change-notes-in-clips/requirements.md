# 049 Change notes in clips

**Area:** both · **Version:** v2 · **Depends on:** [048](../048-write-on-every-track-type/requirements.md) (pads and track types),
[051](../051-clips-by-name/requirements.md) (a clip by name) · **Design:** [design.md](design.md)

## Goal

The user plays something in quickly, and the assistant makes music of it: it changes the notes of that clip directly, and everything else in
the clip stays. Until now it can only write new clips.

## Expectations

The result of [intent.md](intent.md), taken apart: what the user can try and answer with yes or no. The acceptance criteria refer to the
numbers.

- **E1** I name a clip and say what should change, and it is changed without a question. Afterwards I am told briefly what changed.
- **E2** Everything about the notes can change: leave out, add, loudness, length, timing, pitch or pad, ratchet, probability, the settings per
  note, and the length and loop of the clip.
- **E3** What I did not ask to change stays, automation included. Exception: own level and own pan of a note come together, and I am told.
- **E5** My original is on the laptop before anything changes, the last three per clip. If it cannot be kept, nothing changes. "Take that back"
  brings it back; if I have changed the clip myself since, only after I am told and agree. I am told that the Undo button is not a reliable way back.
- **E6** If I changed the clip in the meantime, my work is not overwritten, and I am told. Exception: the moment before the load (D39).
- **E7** It works on every kind of track that holds notes.
- **E8** If the result is not as intended, I am told what is different, and I decide whether it is taken back.

E4 (one Undo on the MPC) is dropped (D37).

## Can it be met?

Source, if not named otherwise: device test in [decisions.md](decisions.md) (MPC Live III, firmware 3.11.0.12, 2026-12-30).

| Expectation | Answer                                                                                                                                       |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| E1          | Yes. No question is a matter of the texts for the assistant (D14).                                                                           |
| E2          | Yes for the notes and for start, end and loop range. Loop on/off: `unknown` (Q3). Which slice a value of Sample Slice stands for: `unknown`. |
| E3          | Yes for notes and for automation made by a script. Automation recorded by hand: `unknown` (Q2).                                              |
| E5          | Yes for the notes and automation, also into an empty slot; there not colour and launch settings (D28).                                       |
| E6          | Yes, with the accepted gap (D39).                                                                                                            |
| E7          | Yes: drum, keygroup, plugin, MIDI and CV tried. CV of type Drum: `unknown` (Q4).                                                             |
| E8          | Yes: the copy after the load shows the whole clip (D23, D40).                                                                                |

## Open questions

Q2 to Q4 need the MPC and are not tried yet. The design holds for every answer ([Open](design.md#open)); it is ready only when they are answered, as the answer can change the intent.

- **Q1 Is one Undo enough when the tool has to set something after the load?** No longer asked: E4 is dropped (D37).
- **Q2 Does automation recorded by hand arrive unchanged?** (E3) `unknown`.
  - _Trial 1, without the user:_ load a clip of a sample project from its own events and compare. They hold thousands of events of pad pressure (131) and of 132
    and 133 that are not marked `invented`, so presumably recorded while playing.
  - _Trial 2:_ record a knob movement into a clip, change one note, compare all automation events of the two copies.
  - _If no:_ a clip with such automation is refused, with the reason, and that goes to the user.
- **Q3 Can the loop of a clip be switched on and off?** (E2) `unknown`. The Lua API has functions for start, end, loop start and loop end of a clip, none for loop
  on/off (`SetLoop` is the loop of the sequence).
  - _Trial:_ look for a way. Also: does a clip with its loop off stay so after a load, and does a new one in an empty slot have it on?
  - _If no:_ switching is left out and refused with the reason, and that goes to the user, as E2 names the loop. If a load switches the loop on, a clip with its
    loop off is refused as well.
- **Q4 Does it work on a CV track of type Drum?** (E7) `unknown`: the type of the CV track tried is not recorded.
  - _Trial:_ load a clip there and compare. _If no:_ refused with the reason, and that goes to the user.
- **Q5 May clips of the Arrange be left out?** (E1, E7) Yes (user, 2026-12-30): named in the intent under "Not included", follow-up in
  [BACKLOG.md](../../BACKLOG.md#change-notes-in-arrange-clips).

## Requirements

Decisions, with reasons: [decisions.md](decisions.md). Changes [ADR 0004](../../docs/adr/0004-write-only-to-new-clips.md) (existing clips are never
modified): [ADR 0014](../../docs/adr/0014-change-clips-the-user-names.md), written with the design, allows changing the notes of a clip the user named, with the original kept first (D1, D14). `write_clip` keeps
its rule: only empty slots.

### Order of a change

```mermaid
flowchart TD
  A[Assistant reads the clip] --> B[Names clip and changes]
  B --> C[Tool takes a fresh copy]
  C --> D{Clip as the assistant read it?}
  D -- no --> X[Nothing changed, reason]
  D -- yes --> E{Changes valid?}
  E -- no --> X
  E -- yes --> F{Original kept on the laptop?}
  F -- no --> X
  F -- yes --> G{Same name and number<br/>of events on the MPC?}
  G -- no --> X
  G -- yes --> H[Load the changed clip]
  H --> I{Fresh copy: as intended?}
  I -- yes --> J[Say what changed]
  I -- no --> K[Say what is different,<br/>leave it as it is]
```

### Which clip (D10, D16)

- One clip per call, named by track and scene. The assistant finds them from the name the user says.
- Refused, with the reason: an empty slot, an unknown track or scene, an audio track, a clip of the Arrange.
- Refused as well: while the MPC plays or records or a dialog is open, and in the read-only mode (as 008/D8, 008/D16).

### Reading before the change (D17)

Reading a clip shows everything that can be changed: per note also ratchet, probability, muted and the settings per note, where they differ from the
usual; start, end and loop; how many notes lie outside the played range; whether there is automation, of the track, the program or a pad. With it comes a mark of the state read, which the
change hands back (D20).

### Which notes, and what happens to them (D8, D9, D18)

| Choose by                                | Change                                 |
| ---------------------------------------- | -------------------------------------- |
| pitch or pad                             | leave out                              |
| range in bars or beats                   | velocity: set, add, scale              |
| place in the bar (e.g. off the beat)     | length: set, scale                     |
| every n-th                               | start: set, shift, move towards a grid |
| by chance, in percent                    | pitch: set, transpose; pad: set        |
| a single note, by start and pitch or pad | ratchet 1 to 8, probability 0 to 100   |
| combinations of these                    | settings per note: set, switch off     |

- Velocity, length, start and settings per note also take chance within a limit the assistant names ("up to 10 louder or quieter").
- Notes can be added, with the same details. Start, end and loop of the clip can be set, and the loop switched on or off (waits for Q3).
- Several changes in one call are applied in the order given, each to the result of the one before. Together they are one change on the MPC.
- Units as in 008/D10 and 048: beats, velocity 1 to 127, pads on drum tracks and CV tracks of type Drum, else note numbers.
- Bars, beats and starts count from the start of the clip's content, not from its start point (as 008 and 019).
- Two notes with the same start and pitch cannot be told apart: a choice by start and pitch takes both, and the answer gives the number (D29).
- Only notes that play are chosen. Muted notes and notes outside the played range stay as they are, unless the call includes them by name.

**Settings per note**, in the values of the MPC's screen:

| Setting                                                                                | Values                                                       |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Tuning coarse, Tuning fine                                                             | -120 to +120                                                 |
| Cutoff, Resonance, Filter Env Amount, Env Attack, Env Decay, Env Release, Sample Layer | 0 to 127                                                     |
| Pan                                                                                    | 50L to 50R                                                   |
| Level                                                                                  | 0 to 100 %                                                   |
| Sample Slice                                                                           | 0 to 127, which slice that is: `unknown`; the answer says so |

**Limits** (D19)

- A value given outright that is not possible is refused, and nothing changes: velocity outside 1 to 127, note outside 0 to 127, a start outside
  the clip, a length of 0, an added note that reaches beyond the end (as 008/D20).
- **The end of the clip** is the end that plays: the loop end with the loop on, the clip end with the loop off
  ([ADR 0003](../../docs/adr/0003-audible-notes-only.md)). For the limits, the state after the call counts.
- The start of the clip must lie before that end, and the loop start before the loop end. Otherwise refused.
- A length set or calculated for a chosen note stops at the end of the clip; the answer says for how many. A note that already reaches beyond it stays
  so if its length is not changed. For notes outside the played range, chosen by name, the end is no limit.
- A value that comes from chance, adding, scaling or shifting stops at the limit. A transposition that leaves 0 to 127 is refused.
- A new clip length or loop is 1 to 64 beats (as 035, until [056](../056-longer-clips/intent.md)). A clip that is longer already keeps its
  length, or gets any length up to the present one.
- No note chosen, or nothing different afterwards: nothing is loaded, no original is kept, and the answer says so.
- A change after which the clip has no notes is refused: deleting a clip is something else.

### What stays (E3)

- Every note not chosen, every value not named, muted notes, notes outside the played range, all automation, the name, start, end and loop of the clip, all
  other clips, and the selection on the MPC (as 008/D13).
- Automation does not move along with notes, and it stays when notes are left out.
- **Level and Pan** are switched on together. A note that gets one of them and had neither gets the other at its neutral value: Pan in the centre, Level 100 %. The
  answer says so.
- **Switched off** (D27): if only one of the two is switched off, it goes to its neutral value and the other keeps its value. The setting of the pad does not come
  back then, and the answer says so. If both are switched off, the pad's settings hold again.
- If a longer clip or loop makes hidden notes audible, the answer says how many.

### Keeping the original (D4, D11, D21, D22, D43, D44)

- Before the load the clip is on the laptop, complete: all events, name, start, end, loop. The tool has read the file back. Otherwise nothing is
  loaded.
- The last three per clip are kept. A clip is meant by song, track and scene, and the song by its folder and name. A state that is kept already is not kept twice, but becomes the
  newest again (D22). States kept while bringing back count apart, so they push out no original (D43).
- The originals can be listed (song, track, scene, clip name, time, number of notes) and one of them brought back, by default the next one back in the open song (D43). An
  original from an earlier version of the song (`Berlin-35`, now `Berlin-36`) can be named.
- A project never saved has no name. Its originals are listed as "unsaved project" with their time, and are brought back only when named, not by default (D21).
- "Take that back" is done with the kept original, not with Undo, also after other work (D25, D37). `take_back_clip` stays for clips the tool has written (008/D15).
- **"Take that back" again goes one step further back** (D43): changed from A to B to C, it brings B, then A, then says that there is nothing older and changes nothing. The next change starts anew: the
  state before it is the next one back.
- Bringing back is a change like any other: the state before is kept first and can be brought back by naming it. The answer names it, and says what the next "take that back" would bring.
- It also works if the slot is empty by now. Then there is no state before to keep, and the tool deletes no clips: this cannot be taken back with the tool, and the answer says so (D45).
- **The clip is not as the tool left it** (changed by the user, or another clip in that place): nothing is loaded. The answer says so, with the name of the clip there and the mark of
  its state. When the user agrees, the call is repeated with that mark (D38).
- If the clip already is as the original, e.g. because the user has pressed Undo, nothing is loaded and the answer says so.
- Every answer after a change or after bringing back says that the Undo button on the MPC is not a reliable way back, and what is: telling the assistant (D37).
- Into an empty slot, colour, launch settings and the values kept per clip (`perClipParameterValues`) do not come back. If the original had other values than a new clip,
  the answer names them (D28).

### Changed in the meantime (D20)

- **Since the assistant read the clip:** the clip in the fresh copy is compared with the mark. Different: refused, the assistant reads again.
- **Between copy and load:** right before the load the script compares the name of the clip and the number of its events with those at the copy. Different: refused. Any other change in
  these about two seconds is not noticed (D39).
- Another song, or another track in that place, since the clip was read: refused.

### After the load (D23, D40)

A fresh copy is compared with what was intended, all of the clip. A setting per note that was set in this call may differ by one step of the MPC (1/127), all
else not at all. If it differs, everything stays as it is; the answer names the difference, the kept original and the mark of the present state, so that "take that back" works at once.

**No copy after the load** (connection gone, playback started): the answer says that the clip was probably changed but not checked, why, and which original is kept. The next "take that back" compares the clip with
what was intended (D44). The same: the original is brought back without a question. Already as the original: nothing is loaded. Anything else: refused as above, but the answer says that the last change was
never checked, not that the user has changed the clip.

### What the user sees

Wording and syntax are for the design.

```text
$ mpc-mate change --track Hats --scene 2 changes.json
Changed: Hats, scene 2, clip "Hats Verse". 9 of 32 notes left out, 23 velocities (58 to 104), 23 starts moved by up to 12 ms. Original kept (14:32).
To take it back, bring the original back; Undo on the MPC is not reliable for this.
Changed: … 4 notes have their own level; their pan is now the centre, even if the pad is panned elsewhere. Original kept (14:32).
Changed: … Loop 4 bars instead of 2. 11 notes behind the old end play now. Original kept (14:32).
Nothing changed: no note fits (pad A05, bar 3).
Not changed: the clip was changed since it was read. Read it again.
Changed, but not as intended: 3 automation events are missing. Nothing was taken back. Original kept (14:32). State now: 91c27f3a.
Probably changed, but not checked: no copy of the project (the MPC is playing). Original kept (14:32).
Not changed: the original could not be kept on the laptop (disk full).
Not changed: the MPC is playing. Stop playback and ask again.
Not changed: Vocals is an audio track, it holds recordings, not notes.

$ mpc-mate originals --track Hats --scene 2
$ mpc-mate restore --track Hats --scene 2
Brought back: Hats, scene 2, as of 14:32 (32 notes). The version before is kept (14:51). Next one back: 14:20.
Brought back: Hats, scene 2, as of 14:32 (32 notes). The slot was empty: to undo this, delete the clip on the MPC.
Not brought back: there is nothing older for Hats, scene 2. Kept: 14:32, 14:51. Name one to bring it back.
Not brought back: the clip "Hats Verse" there is not as it was left at 14:32. State now: 5be0417d. Give it to replace the clip all the same.
```

- MCP: tools of their own for changing, listing and bringing back. Changing and bringing back are marked as writing. Their descriptions say: change without
  asking, afterwards say briefly what changed, delete nothing (D14); ask the user before replacing a clip that is not as the tool left it (D38);
  "take that back" after a change means bringing back the original, not `take_back_clip` and not Undo; pass on that Undo is not reliable (D37).
- The instructions of the server and [usage](../../docs/usage.md) no longer say that clips of the user are never changed.

**Non-goals**

- Comparing the new version with the original in a trial clip (D15, follow-up).
- Deleting clips; audio clips.
- Clips of the Arrange (D16, Q5).
- Changing automation ([050](../050-write-automation/intent.md)).
- Fixed styles such as "swing" or "humanise" in the tool: the assistant puts them together from the changes above (D8).
- Several clips in one call (D10).
- Changing while the MPC plays. Not checked.
- Whether the settings per note are heard (intent). Not checked.
- Other time signatures than 4/4: not refused, but not checked on the device; the comparison after the load holds there too.

## Acceptance criteria

End-to-end test on the MPC (`e2e`), in the test project of 048, compared by copies saved before and after. "All else equal" means: every event and field of the
clip that was not asked for, and all other clips.

Changing:

- [ ] On a drum, keygroup, plugin, MIDI and CV track one call leaves out notes, changes velocity, length and start and adds a note; exactly that is in the copy, all else
      equal (E1, E2, E3, E7; D2, D9) · e2e, once per type.
- [ ] Pitch, pad, ratchet, probability and each setting per note of the table are in the copy with the value given (settings per note within 1/127, D23), and switched off again after a second call (E2; D9) ·
      e2e on the drum and the plugin track.
- [ ] Clip start, clip end, loop start and loop end are as given, longer and shorter, also when the last note ends well before or after the loop end (E2; D9) · e2e.
- [ ] The loop is switched on and off as given (E2; D9) · e2e; waits for Q3.
- [ ] With only a velocity changed, start, end, loop and name are as before, for a loop that is longer than the last note (E3) · e2e.
- [ ] Track, program and pad automation, muted notes and notes behind the end are the same before and after (E3; D18) · e2e with a prepared clip.
- [ ] Automation recorded by hand is the same before and after (E3) · e2e with a recorded clip kept in the test project; waits for Q2.
- [ ] A note that gets only Level has Pan in the centre, one that gets only Pan has Level 100 %, and the answer says so; a note that had both keeps the other value (E3) · e2e.
- [ ] With both on, switching off one puts it to neutral and keeps the other, and the answer says so; switching off both leaves both off (E2, E3; D27) · e2e.
- [ ] A longer loop that makes hidden notes audible is reported with their number (E3; D18) · e2e.
- [ ] The selection on the MPC is as before (E3) · e2e: read by script.
- [ ] Each way to choose and each change of the table gives the expected notes, alone, combined and in the order given; chance stays within its limit and hits about the
      share named (E2; D8, D18) · `npm test`: calculation only, with a fixed chance.
- [ ] Each limit is refused or held as described, and a refusal sends nothing to the MPC (E2; D19) · `npm test`, as it is calculation only: loop on with a clip end before and
      after the loop end, loop off, a start after the end, a note longer than the clip, 128 beats cut to 96; e2e: one refused value, project unchanged.
- [ ] A choice by start and pitch that fits two equal notes changes both and says so (E2; D29) · `npm test`: calculation only.
- [ ] On a CV track of type Drum, pads are chosen and set by its map (E7) · `npm test` with a copy, as in 048; on the device: waits for Q4.
- [ ] Reading a clip shows all that can be changed (E2; D17) · `npm test` with a copy that has all of it, automation of track, program and pad each alone
      included; the reading itself is part of every e2e change.

The original:

- [ ] Right after a change of notes, and right after a change of length and loop, "take that back" brings back events, start, end, loop and name as before (E5; D25, D37) · e2e.
- [ ] The answers after a change and after bringing back say that Undo on the MPC is not reliable, and what to do instead (E5; D37) · `npm test`: texts only.
- [ ] After a change, a further change and a save, the original is brought back and is equal to the first copy, automation and loop included (E5; D4, D21) · e2e.
- [ ] It also comes back into the slot after the clip was deleted (E5; D21) · e2e: the test deletes its own clip.
- [ ] After four different changes three originals are left, the oldest is gone; those of another clip are untouched; an equal state is not kept twice (E5; D11, D22) · `npm test`: files on
      the laptop only, the MPC has no part in it.
- [ ] Changed from A to B, A brought back, changed to C: bringing back without naming one gives A, not B (E5; D22) · `npm test`, for the same reason.
- [ ] Changed from A to B to C, then "take that back" three times without naming one: B, then A, then nothing is loaded and the answer says that there is nothing older. C can be brought back by naming it, and
      "take that back" after that gives A again. Each answer names the state kept and the next one back (E5; D43) · e2e.
- [ ] After three changes and three times "take that back" the first original is in the clip: the states kept on the way have pushed out none (E5; D43) · `npm test`: files on the laptop only.
- [ ] A note added after the change: bringing back is refused, the note is still there; with the mark from the answer it is done, and the state with the note is kept (E5, E6; D38) · e2e.
- [ ] Another clip in that place is refused in the same way, also with the same name; a clip that already is as the original is not loaded again (E5, E6; D38) · `npm test` with a made-up MPC: the
      same comparison as above.
- [ ] Two songs of the same name in different folders do not share originals; one of an unsaved project comes back only when named (E5; D21) · `npm test`: other projects would have to be
      opened on the MPC.
- [ ] Brought back into an empty slot, the answer names a colour or launch setting that is missing, and says that the tool cannot take this back (E5; D28, D45) · `npm test` with a copy: the script cannot set them on the MPC.
- [ ] If the file cannot be written or read back, nothing is loaded (E5; D4) · e2e with a folder that cannot be written to; project unchanged.
- [ ] An original of another version of the song can be listed and brought back (E5; D21) · `npm test`: a second version would have to be saved on the MPC.

Changed in the meantime:

- [ ] A note added after reading: the change is refused, the note is still there (E6; D20) · e2e.
- [ ] Between copy and load: another number of events or another name in the clip, refused; a change of another clip does not stop it (E6; D39) · `npm test` with a made-up MPC, the moment cannot be
      hit on the real one.
- [ ] Another song open, or another track in that place: refused (E6; D20) · `npm test` with a made-up MPC: the test does not open other songs or move tracks.
- [ ] A result that differs from the intention stays, is reported with the difference and the mark, and can be taken back with it; a set value off by up to 1/127 is no difference, an untouched one
      is (E3, E8; D23, D40) · `npm test` with a made-up MPC: the real one does not load wrongly on demand.
- [ ] No copy after the load: the answer says "not checked", with reason and original. "Take that back" then brings the original back without a question if the clip is as intended, loads nothing if it is as the original, and
      is refused if it is neither, without claiming that the user has changed it (E5, E8; D44) · `npm test` with a made-up MPC: the connection cannot be cut at that moment on the real one.

Refusals and texts:

- [ ] Audio track, empty slot, unknown track and scene, a playing MPC: refused with the reason, project unchanged (E1, E7; D16) · e2e.
- [ ] Clip of the Arrange, recording, open dialog, read-only mode: refused with the reason (E1; D16) · `npm test` with a made-up MPC: the test neither records nor leaves a dialog open on the real one.
- [ ] Tool descriptions, server instructions and usage say what is named above, and nowhere that clips of the user are never changed (E1; D14) · `npm test`: texts only.
- [ ] Asked "make these hats livelier", a fresh assistant with the real MCP server and a made-up MPC changes the clip without a question back and says in a few sentences what it changed
      (E1; D8, D14, D24) · conversation, run by the builder. The answer also passes on that Undo on the MPC is not reliable (E5; D37).
- [ ] The conversation goes on: a note is added to the clip in the made-up MPC, then "take that back". The assistant calls `restore_clip`, not `take_back_clip`, says that the clip was changed since and asks; only after
      the yes it calls again with `state`, and the original is back (E5; D38) · conversation, run by the builder.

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
[040](../040-lua-api-probe/requirements.md), open.

### Asking before a change, and switching it off

In a spec of its own for all changes: [062](../062-permissions/requirements.md) (user, 2026-12-29).

**Answers from [040](../040-lua-api-probe/requirements.md#outcome)** (2026-12-29, firmware 3.11.0.12), a recommendation, nothing decided:

- **Changing in place works (Q10):** `DeleteEvent` and `SetNoteVelocity` act on a note made by hand if the string is built from the same
  note, time, velocity, length and ratchet. The tool has these from the copy. Each change is one undo step. Recommended first:
  a changed copy made with `CopyClip` (notes, ratchets, automation stay), which keeps ADR 0004.
- **Risk:** a new note brings two automation points (132, 133), and in one case removed those of a note at the same place without
  undo. Check this before building.
- **Loading a file (Q6):** `project.Load` takes `.mpcpattern` and `.mid` and replaces all events, automation included. Use only
  `.mpcpattern` (one undo step); `.mid` cannot be undone. A script cannot write the file (no `mpc.filesystem.Write`), so the tool
  would copy it over SSH.
