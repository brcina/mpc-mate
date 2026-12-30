# 049 Change notes in clips

**Area:** both · **Version:** v2 · **Depends on:** [048](../048-write-on-every-track-type/requirements.md) (pads and track types),
[065](../065-e2e-screenshot/requirements.md) (the end-to-end test uses the Undo button) · **Design:** –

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
- **E4** One Undo on the MPC takes the change back.
- **E5** My original is on the laptop before anything changes, the last three per clip, and I can have it back. If it cannot be kept, nothing
  changes.
- **E6** If I changed the clip in the meantime, my work is not overwritten, and I am told.
- **E7** It works on every kind of track that holds notes.

## Can it be met?

Source, if not named otherwise: device test in [decisions.md](decisions.md) (MPC Live III, firmware 3.11.0.12, 2026-12-30).

| Expectation | Answer                                                                                                |
| ----------- | ----------------------------------------------------------------------------------------------------- |
| E1          | Yes. No question is a matter of the texts for the assistant (D14).                                    |
| E2          | Yes, all of it arrives. Which slice a value of Sample Slice stands for: `unknown`.                    |
| E3          | Yes for notes and for automation made by a script. Automation recorded by hand: `unknown` (Q2).       |
| E4          | Yes for the load alone, loop included. If start, end or loop have to be set after it: `unknown` (Q1). |
| E5          | Yes: the original loaded from a file arrives whole, also into an empty slot.                          |
| E6          | Yes, with one known gap (D20).                                                                        |
| E7          | Yes: drum, keygroup, plugin, MIDI and CV tried.                                                       |

## Open questions

Both need the MPC and are not tried yet. They are answered before the design is finished, as the answer can change the way or the intent.

- **Q1 Is one Undo enough when the tool sets start, end or loop after the load?** (E4) `unknown`. Loading sets the loop length to the end of the last
  note, rounded up to a bar, so it often has to be put right.
  - _Trial:_ a clip whose loop is longer than its last note; load, set end and loop end, press Undo once, save a copy.
  - _Yes, if_ events, start, end and loop are those from before. _No, if_ only the last setting is taken back.
  - _If no:_ look for a way in which the load is the last step or needs no setting afterwards. If there is none, E4 cannot be met as approved, and
    that goes to the user.
- **Q2 Does automation recorded by hand arrive unchanged?** (E3) `unknown`.
  - _Trial:_ record a knob movement into a clip, change one note, compare all automation events of the two copies.
  - _If no:_ a clip with such automation is refused, with the reason, and that goes to the user.

## Requirements

Decisions, with reasons: [decisions.md](decisions.md). Changes [ADR 0004](../../docs/adr/0004-write-only-to-new-clips.md) (existing clips are never
modified): a new ADR, written with the design, allows changing the notes of a clip the user named, with the original kept first (D1, D14). `write_clip` keeps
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
  F -- yes --> G{Still unchanged on the MPC?}
  G -- no --> X
  G -- yes --> H[Load the changed clip]
  H --> I[Fresh copy, compare]
  I --> J[Say what changed]
```

### Which clip (D10, D16)

- One clip per call, named by track and scene. The assistant finds them from the name the user says.
- Refused, with the reason: an empty slot, an unknown track or scene, an audio track, a clip of the Arrange.
- Refused as well: while the MPC plays or records or a dialog is open, and in the read-only mode (as 008/D8, 008/D16).

### Reading before the change (D17)

Reading a clip shows everything that can be changed: per note also ratchet, probability, muted and the settings per note, where they differ from the
usual; start, end and loop; how many notes lie outside the played range; whether there is automation. With it comes a mark of the state read, which the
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
- Notes can be added, with the same details. Start, end and loop of the clip can be set, and the loop switched on or off.
- Several changes in one call are applied in the order given, each to the result of the one before. Together they are one change on the MPC.
- Units as in 008/D10 and 048: beats, velocity 1 to 127, pads on drum tracks and CV tracks of type Drum, else note numbers.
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
  the clip, a length of 0.
- A value that comes from chance, adding, scaling or shifting stops at the limit. A transposition that leaves 0 to 127 is refused.
- A new clip length or loop is 1 to 64 beats (as 035, until [056](../056-longer-clips/intent.md)). A clip that is longer already can be changed and keeps its length.
- No note chosen, or nothing different afterwards: nothing is loaded, no original is kept, and the answer says so.
- A change after which the clip has no notes is refused: deleting a clip is something else.

### What stays (E3)

- Every note not chosen, every value not named, muted notes, notes outside the played range, all automation, the name, start, end and loop of the clip, all
  other clips, and the selection on the MPC (as 008/D13).
- Automation does not move along with notes, and it stays when notes are left out.
- **Level and Pan** are switched on together. A note that gets one of them and had neither gets the other at its neutral value: Pan in the centre, Level 100 %. The
  answer says so.
- If a longer clip or loop makes hidden notes audible, the answer says how many.

### Keeping the original (D4, D11, D21, D22)

- Before the load the clip is on the laptop, complete: all events, name, start, end, loop. The tool has read the file back. Otherwise nothing is
  loaded.
- The last three per clip are kept. A clip is meant by song, track and scene. A state that is kept already is not kept twice.
- The originals can be listed (song, track, scene, clip name, time, number of notes) and one of them brought back, by default the newest of the open song. An
  original from an earlier version of the song (`Berlin-35`, now `Berlin-36`) can be named.
- Bringing back is a change like any other: the state before is kept first, the checks of E6 hold, one Undo takes it back. It also works if the slot is empty by now.
- "Take that back" is done with the kept original, also after other work. `take_back_clip` stays for clips the tool has written (008/D15).

### Changed in the meantime (D20)

- **Since the assistant read the clip:** the clip in the fresh copy is compared with the mark. Different: refused, the assistant reads again.
- **Between copy and load:** the script checks right before the load. If something was changed, the tool takes one more copy; if the clip is still the same,
  it goes on, otherwise it refuses.
- Another song, or another track in that place: refused.

### After the load (D23)

A fresh copy is compared with what was intended, all of the clip. If it differs, the tool goes back to the state before the load, provided nothing else has
happened since, and says so. Otherwise it leaves everything, names the difference and the kept original.

### What the user sees

Wording and syntax are for the design.

```text
$ mpc-mate change --track Hats --scene 2 changes.json
Changed: Hats, scene 2, clip "Hats Verse". 9 of 32 notes left out, 23 velocities (58 to 104), 23 starts moved by up to 12 ms. Original kept (14:32).
Changed: … 4 notes have their own level; their pan is now the centre, even if the pad is panned elsewhere. Original kept (14:32).
Changed: … Loop 4 bars instead of 2. 11 notes behind the old end play now. Original kept (14:32).
Nothing changed: no note fits (pad A05, bar 3).
Not changed: the clip was changed since it was read. Read it again.
Not changed: the original could not be kept on the laptop (disk full).
Not changed: the MPC is playing. Stop playback and ask again.
Not changed: Vocals is an audio track, it holds recordings, not notes.

$ mpc-mate originals --track Hats --scene 2
$ mpc-mate restore --track Hats --scene 2
Brought back: Hats, scene 2, as of 14:32 (32 notes). The version before is kept (14:51).
```

- MCP: tools of their own for changing, listing and bringing back. Changing and bringing back are marked as writing. Their descriptions say: change without
  asking, afterwards say briefly what changed, delete nothing (D14).
- The instructions of the server and [usage](../../docs/usage.md) no longer say that clips of the user are never changed.

**Non-goals**

- Comparing the new version with the original in a trial clip (D15, follow-up).
- Deleting clips; audio clips; clips of the Arrange (D16).
- Changing automation ([050](../050-write-automation/intent.md)).
- Fixed styles such as "swing" or "humanise" in the tool: the assistant puts them together from the changes above (D8).
- Several clips in one call (D10).
- Changing while the MPC plays. Not checked.
- Whether the settings per note are heard (intent). Not checked.
- Other time signatures than 4/4: not refused, but not checked on the device; the comparison after the load holds there too.

## Acceptance criteria

End-to-end test on the MPC (`e2e`), in the test project of 048, compared by copies saved before and after. "All else equal" means: every event and field of the
clip that was not asked for, and all other clips. Every criterion with Undo taps the Undo button on the screen (065) once.

Changing:

- [ ] On a drum, keygroup, plugin, MIDI and CV track one call leaves out notes, changes velocity, length and start and adds a note; exactly that is in the copy, all else
      equal (E1, E2, E3, E7; D2, D9) · e2e, once per type.
- [ ] Pitch, pad, ratchet, probability and each setting per note of the table are in the copy with the value given, and switched off again after a second call (E2; D9) ·
      e2e on the drum and the plugin track.
- [ ] Clip end, loop start, loop end and loop on/off are as given, longer and shorter, also when the last note ends well before or after the loop end (E2; D9) · e2e.
- [ ] With only a velocity changed, start, end, loop and name are as before, for a loop that is longer than the last note (E3) · e2e.
- [ ] Track, program and pad automation, muted notes and notes behind the end are the same before and after (E3; D18) · e2e with a prepared clip.
- [ ] Automation recorded by hand is the same before and after (E3) · e2e with a recorded clip kept in the test project; waits for Q2.
- [ ] A note that gets only Level has Pan in the centre, one that gets only Pan has Level 100 %, and the answer says so; a note that had both keeps the other value (E3) · e2e.
- [ ] A longer loop that makes hidden notes audible is reported with their number (E3; D18) · e2e.
- [ ] The selection on the MPC is as before (E3) · e2e: read by script.
- [ ] Each way to choose and each change of the table gives the expected notes, alone, combined and in the order given; chance stays within its limit and hits about the
      share named (E2; D8, D18) · `npm test`: calculation only, with a fixed chance.
- [ ] Each limit is refused or held as described, and a refusal sends nothing to the MPC (E2; D19) · `npm test`; e2e: one refused value, project unchanged.
- [ ] Reading a clip shows all that can be changed (E2; D17) · `npm test` with a copy that has all of it.

Undo:

- [ ] After one Undo events, start, end, loop and name are as before: after changed notes, after a changed length, and after bringing back an original (E4; D2) · e2e;
      waits for Q1.

The original:

- [ ] After a change, a further change and a save, the original is brought back and is equal to the first copy, automation and loop included (E5; D4, D21) · e2e.
- [ ] It also comes back into the slot after the clip was deleted (E5; D21) · e2e: the test deletes its own clip.
- [ ] After four different changes three originals are left, the oldest is gone; those of another clip are untouched; an equal state is not kept twice (E5; D11, D22) · `npm test`.
- [ ] If the file cannot be written or read back, nothing is loaded (E5; D4) · e2e with a folder that cannot be written to; project unchanged.
- [ ] An original of another version of the song can be listed and brought back (E5; D21) · `npm test`.

Changed in the meantime:

- [ ] A note added after reading: the change is refused, the note is still there (E6; D20) · e2e.
- [ ] A change between copy and load: the clip itself, refused; another clip, goes on after one more copy (E6; D20) · `npm test` with a made-up MPC, the moment cannot be hit on the real one.
- [ ] Another song open, or another track in that place: refused (E6; D20) · `npm test` with a made-up MPC.
- [ ] A result that differs from the intention is taken back and reported; if something else happened since, nothing is taken back (E3, E6; D23) · `npm test` with a made-up MPC.

Refusals and texts:

- [ ] Audio track, empty slot, unknown track and scene, a playing MPC: refused with the reason, project unchanged (E1, E7; D16) · e2e.
- [ ] Clip of the Arrange, recording, open dialog, read-only mode: refused with the reason (E1; D16) · `npm test`.
- [ ] Tool descriptions, server instructions and usage say what is named above, and nowhere that clips of the user are never changed (E1; D14) · `npm test`.
- [ ] Asked "make these hats livelier", a fresh assistant with the real MCP server and a made-up MPC changes the clip without a question back and says in a few sentences what it changed
      (E1; D8, D14, D24) · conversation, run by the builder.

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
