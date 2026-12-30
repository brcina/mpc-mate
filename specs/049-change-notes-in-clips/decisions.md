# 049 Change notes in clips: decisions

## Challenge

- **Cheaper way?** The assistant can read a clip and write a thinned-out version note by note already, on plugin tracks. It is slow, and the
  new clip has no automation.
- **If we do nothing?** The user deletes and changes notes by hand on the MPC (daily use, 2026-12-29).
- **What happens to the original?** It stays, or is replaced if the user wants that (user, 2026-12-29).
- **Can a copy be edited, so that the automation stays?** (user, 2026-12-29) `CopyClip` copies notes, length and loop; automation was not
  checked. Notes of the copy cannot be changed directly: the functions that change or delete want the string of the event,
  and the API gives it only for notes it has just made. Possible way, not tried: Q10 in
  [040](../040-lua-api-probe/requirements.md).
- **Conflicts with something we decided?** Replacing the original changes
  [ADR 0004](../../docs/adr/0004-write-only-to-new-clips.md) (existing clips are never modified) and needs a new ADR: without a question, but
  with the original kept first (D4, D14).

## Grill phase (user, 2026-12-29)

- **D1 Replacing the original stays in this spec**, not in one of its own. — _because_ the user wants to be able to change the clip itself.
  Consequence: a new ADR changes ADR 0004. The build does not wait for [062](../062-permissions/requirements.md) (D13).
- **D2 The changed clip is loaded as a `.mpcpattern`, not written note by note.** The tool reads the clip from a fresh copy, changes the notes
  and loads all events at once. — _because_ it is one undo step, and velocity, length and timing are all in the file.
- **D3 The file goes to the MPC over SSH, the command to load it over SysEx**, as today. — _because_ a script cannot write files, and reading
  the clip needs SSH anyway.
- **D4 The original is kept as a file on the laptop before it is replaced**, so that it can come back when Undo no longer helps. Instead of: a
  clip in a free scene, which clutters the song. So the safety copy of 045 is not needed here. **Only if** automation in the file arrives (device
  test); otherwise the original is kept with `CopyClip` in a free scene.
- **D5 (only when the user wants to compare: D14) First a trial clip in a free scene, then the decision.** When the user takes the new version, it goes into the place of the original and
  the tool deletes the trial clip, but only one it made itself and that is unchanged since; otherwise it stays, and the answer says so. — _because_ nothing piles up.
- **D6 (replaced by D14) Changing the clip directly, without a trial clip, only when the user says so.** — _because_ the detour is a nuisance for a small change.
- **D7 The end-to-end test on the device gets groups for this spec** ([038](../038-e2e-on-device/requirements.md), D12 there): changed clip in a free
  scene, replacing, one Undo, bringing the original back from the laptop, refusal when the clip has changed in between; with automation, ratchet and
  modifiers. The manual test keeps only hearing and judging.
- **D8 The assistant decides musically, the tool calculates.** The assistant names which notes (sound, place, every second one, …) and what
  happens to them, also with chance within a limit; the tool applies it and reports what it changed. Single notes can be changed as
  well. Instead of: new values for every note from the assistant (slow, sounds even), or fixed styles in the tool (always the same).
- **D9 Everything about the notes of a clip can be changed:** leave out, velocity, length, timing, add notes, pitch or pad, ratchet, probability,
  the modifiers per note, and the length and loop of the clip. The assistant had proposed to leave modifiers and clip length for later. — _because_
  the file holds all of it anyway, the length has to be set after loading in any case, and [056](../056-longer-clips/intent.md) leaves out making
  existing clips longer. What does not work in the device test stays out, with the reason.
- **D10 One clip per call.** Several clips are several calls, for the user still one request. — _because_ each clip has its own undo, and an error
  in the second leaves the first one finished.
- **D11 The last three originals per clip are kept on the laptop** (number: assistant; the user found 20 per song too many). — _because_ three is
  the number of 045/D6; counted per song, one request for four clips would already push out the first original.
- **D12 Name and tracks** (assistant, not objected to): the trial clip is called like the original with an addition (`Bass v2`), a replaced clip
  keeps its name; every type of track that holds notes, as in [048](../048-write-on-every-track-type/decisions.md), audio stays out.
- **D13 (replaced by D14) Until 062 is there, the assistant always asks before it writes** (user, 2026-12-30): it says what it will change in which clip and waits
  for the yes, for the trial clip, for replacing and for a direct change (D6). [062](../062-permissions/intent.md) loosens this later. — _because_ asking
  every time is the strict case and needs no settings, so 049 can be built first. Known gap: as in 008/D16 the tool is marked as writing and its
  description demands the question, but nothing in the tool enforces it.
- **D14 The assistant changes the clip directly and does not ask first** (user, 2026-12-30). The original is kept before (D4); if that fails, nothing
  is changed. Afterwards the assistant says briefly what it changed. A trial clip (D5) is made only when the user wants to compare. A clip of
  the user is deleted only when the user says so. Replaces D6 and D13. — _because_ the user does not want to be asked, and a change is
  heard at once.
- **D15 No comparing with a trial clip in this spec** (user, 2026-12-30): goes to the follow-ups. Drops D5, the trial clip of D12 and D14, and
  the trial clip in the checks of D7. — _because_ it is not part of changing a clip, and one Undo and the kept original bring the old version back.

## Requirements (assistant, 2026-12-30)

- **D16 Only clips of a scene, named by track and scene; a clip of the Arrange is refused.** — _because_ loading was tried only into the clip matrix, and `write_clip` names its
  target the same way (008/D4). The user would notice this one, so it went to them (Q5: left out, user, 2026-12-30).
- **D17 Reading shows everything that can be changed.** — _because_ the assistant can only judge what it sees; otherwise it would flatten a ratchet or a setting it does not
  know of. Automation means every kind: today's reading counts type 1 only and would miss program automation (type 2, seen in Berlin-32).
- **D18 Only notes that play are chosen, unless the call says otherwise.** Muted and hidden notes stay. — _because_ the user speaks of what they hear
  ([ADR 0003](../../docs/adr/0003-audible-notes-only.md)), and E3 protects the rest. If a new length makes hidden notes audible, the answer says so.
- **D19 A value given outright is refused if impossible, a calculated one stops at the limit.** — _because_ a wrong number is a mistake to be seen, while "10 louder" for a whole clip should not
  fail at one note of 120. Transposing is refused, as stopping at the limit would make wrong notes. The length stays at 64 beats at most, as nothing longer was tried
  ([056](../056-longer-clips/intent.md)); a clip that is longer already may be cut to any length below its own. "Inside the clip" is measured by the end that plays
  (ADR 0003), as the clip end does not count while the loop is on. An added note beyond the end is refused (008/D20), but a length for chosen notes stops there: "all to one beat" should
  not fail at the last eighth.
- **D20 (the check before the load: replaced by D39) Two checks for changes in the meantime:** against the state the assistant read, and right before the load. Instead of the second alone: the user may have played on while the assistant was
  thinking. A change elsewhere in the song does not stop it, or E1 would fail for no reason. Known gap, as in 008/D15: one Undo and exactly one new change between copy and load can look
  as if nothing had happened. The kept original does not have that change.
- **D21 An original belongs to song, track and scene, and can be brought back into a later version of the song.** — _because_ the user saves versions under new names (Berlin-34, Berlin-35), and "later"
  in E5 would end with the next one. A clip that was moved is found in the list under its old place. The song is meant with its folder, as two can have the same name. A project never saved has no name, so its originals
  come back only when named. Known gap: all unsaved projects count as one song, so two of them share the three places per clip.
- **D22 A state that is kept already is not kept twice, but becomes the newest again.** — _because_ change, Undo, change again would push out the older originals with three equal ones. Without the new
  place in the order, A to B, back to A, then to C would bring back B.
- **D23 (taking back a wrong result: replaced by D40) After the load the result is read back and compared.** Instead of trusting the load as `write_clip` does (035): here the user's own notes are at stake, and Pan showed that a file can lose
  something without a word. Price: one more copy per change. A setting per note
  just set may differ by 1/127, as the MPC stores it in such steps (Level 50 % becomes 64/127); otherwise the tool would take back correct changes.
- **D24 No manual test** (changes D7): what D7 left to it, hearing and judging, is not promised by the intent. That the assistant does not ask and reports briefly is checked in a conversation, as 048/D16.
- **D25 "Take that back" uses the kept original, not the undo history.** — _because_ it also works after other changes and takes none of the user's work along (as 045/D4).

From the requirements review (2026-12-30):

- **D26 (replaced by D38) Bringing back checks the name of the clip in that place, not an earlier reading.** — _because_ there is no reading to compare with, and a clip changed since is just what is to be
  replaced; it is kept first. After a scene was inserted, deleted or moved, another clip lies there. Known gap: clips often have the name of their track, then the name does not show it; the answer
  says that the clip is not as the tool left it, and it is kept.
- **D27 Switching off only Pan or only Level puts it to neutral.** — _because_ both share one switch (device test), so one alone cannot be off. Instead of switching off both, which would lose a
  value the user did not name (E3).
- **D28 What does not come back into an empty slot is named.** — _because_ a `.mpcpattern` holds events only, and the Lua API has no function for colour and launch settings of a clip. In an existing clip
  these are not touched.
- **D29 Two notes with the same start and pitch are changed together.** — _because_ nothing in the choice tells them apart, and they sound as one. Berlin-35 has four such pairs in its scenes.

## Design (assistant, 2026-12-30)

- **D30 The tool changes the raw events of the project file and passes on what it does not know.** Instead of building the file from its own note model. — _because_ the model holds only what
  the tool reads; whatever is missing there would be lost without a word (E3).
- **D31 (replaced by D41) After the load only what would be wrong is set, and if no event changes nothing is loaded.** Instead of setting end and loop end every time (device test). — _because_ each setting is an undo
  step of its own (066, T1), so most changes keep their one step.
- **D32 The originals lie in the data folder of the user, one file each, and are thinned out only after a change that has arrived.** Instead of the cache, which may be emptied at any time. — _because_ they
  can be the only copy of what was played, and a refused change should not push one out.
- **D33 (replaced by D40) The undo steps of a load are undone as 066 does it, not by loading the original again.** Changes nothing for "take that back" (D25). — _because_ it only happens when a load has not arrived as
  intended; a second load could go wrong in the same way and would add steps for the user.
- **D34 (replaced by D39) With a full undo history the script leaves a step waiting for Redo at the copy.** Only then. — _because_ the number of steps stands still at 512. Always doing it would hide an Undo of
  the user, which is seen without it. Widens the known gap of D20: with a full history, an Undo or Redo alone, within the about two seconds between copy and load, can go unnoticed.
- **D35 No new tool for reading: `get_material` shows more when it is asked for one clip.** — _because_ the assistant already reads clips there, and a second way to read would leave open which one
  gives the mark.
- **D36 `change_clip` requires the mark, the command line does not.** — _because_ between reading and changing the assistant thinks and the user goes on playing (D20); who types a command
  has given no reading to compare with.

## Without the undo history (2026-12-30)

- **D37 E4 is dropped: taking back means telling the assistant, which loads the kept original (D25)** (user, 2026-12-30). — _because_ the way with Undo was too much of a hack for the user:
  the loop often has to be set after the load, each setting is an undo step of its own (066, T1), and one Undo would take back only that. Settles Q1 without a trial, and the choice between
  "Undo as often as I am told" and refusing such clips. The answer says that the Undo button is not a reliable way back.
- **D38 Before bringing back, a fresh copy is compared with the state the tool left.** If it is different, nothing is loaded; the answer says so and gives the mark of the present state, and
  after the user's yes the call is repeated with that mark. Replaces D26. — _because_ later changes of the user must not simply be overwritten (user, 2026-12-30). It is the same mark as for a
  change (D20), and it also catches another clip in that place, even one with the same name. Into an empty slot nothing can be overwritten, so there is no question.
- **D39 Between copy and load the script compares only the name of the clip and the number of its events.** Different: refused at once, without one more copy. Replaces the second check of
  D20, and D34. — _because_ it needs no undo history, and a change elsewhere in the song does not show in it. Gap accepted by the user (2026-12-30): in these about two seconds a change that leaves
  both the same, e.g. a velocity, is overwritten and is not in the kept original either.
- **D40 A result that is not as intended stays, and the answer names the difference and the kept original.** "Take that back" then works as always, with the mark from that answer. Replaces D33 and
  the taking back of D23. Instead of loading the original again by itself: — _because_ without the history the tool cannot tell a wrong load from something the user played right after it, and would remove
  that (E6). A load that went wrong could also go wrong a second time in the same way.
- **D41 After every load start, end and loop are set, also when only the range changes.** Replaces D31. — _because_ saving undo steps was the only reason to work out which value the MPC would get
  wrong. One way for every change, and nothing in the tool depends on how the MPC chooses the loop.
- **D42 The gap found by 066 does not exist here any more.** It was that a step waiting for Redo does not prove whose step it is (066/D6). — _because_ nothing here reads or uses the undo history. So 049
  does not wait for 066.

From the second requirements review (2026-12-30, comment 18 on the card):

- **D43 "Take that back" again goes one step further back; forward only by naming a state.** Until now the newest state was the default, and that was the one just taken back: B, C, B, C, and A never. Now an
  original that was brought back, and everything newer, counts as taken back and is skipped. Bringing back a state that was already taken back counts as a change, so "take that back" undoes that too. — _because_ since
  E4 is gone this is the only way back, and whoever says it twice wants to go further, as with every Undo. Going to and fro would only be explained by the answer, and the assistant would need the list for the most
  common wish. Of the originals and of the states taken back three each are kept, not three together: otherwise each step back would push out the oldest original, just the one that is to come. So never fewer than the last
  three of E5, at the price of up to three more files per clip.
- **D44 If there is no copy after the load, the intended state is noted as "not checked", and the next bringing back compares with that.** Instead of noting nothing: — _because_ then every "take that back" would
  be refused as if the user had changed the clip, although only the connection was gone. If the clip is as intended, nobody has changed it and no question is needed (E5). If it is not, the tool cannot tell a
  wrong load from a change of the user (D40), says just that, and asks.
- **D45 Bringing back into an empty slot cannot be taken back with the tool, and the answer says so.** — _because_ there is no state before, and deleting clips is not part of this spec.

## Device test

**Answered by the device test** (MPC Live III, firmware 3.11.0.12, `mpc-mate-test`, 2026-12-30). Files loaded with
`mpc.project.Load` from a trial script (tag `archive/049-change-notes-in-clips`), compared with a fresh copy, screen read over
Remote Screen.

- **A clip loaded from its own events arrives whole**, in the form the project file stores them: track, program and pad
  automation, ratchet, probability, mute and the modifiers. Into an existing clip and into an empty slot; drum, keygroup,
  plugin, MIDI and CV tracks. So D2 works and the condition of D4 is met: the original can be kept as a file. The automation
  tried was made by script, not recorded by hand.
- **Modifier values** of index 2 to 15 are stored in steps of 1/127; tuning (0, 1) keeps them. A copy loaded again is unchanged.
- **Pan and Level share one on/off switch.** In a loaded file the flag of Level (6) decides for both: Pan alone is lost
  without a word, Level alone switches Pan on. A Pan set on the screen is saved with both on, Level at 100%. So the file
  must have both on: the one that was not wanted at its neutral value (Level 1.0, Pan 0.5), as the MPC does itself. A Level
  alone therefore always comes with Pan in the centre.
- **Screen values** (event list, drum track; loading also tried on a plugin track, the screen not):

  | Modifier (index)                                                                                         | 0    | 0.25 | 0.5 | 0.75 | 1    |
  | -------------------------------------------------------------------------------------------------------- | ---- | ---- | --- | ---- | ---- |
  | Tuning coarse (0), fine (1)                                                                              | -120 | -60  | 0   | +60  | +120 |
  | Cutoff (2), Resonance (3), Filter Env Amount (4), Env Attack, Decay, Release (7 to 9), Sample Layer (14) | 0    | 32   | 64  | 96   | 127  |
  | Pan (5)                                                                                                  | 50L  | 25L  | C   | 25R  | 50R  |
  | Level (6)                                                                                                | 0%   | 25%  | 50% | 75%  | 100% |

  Sample Slice (15) arrives; its value on the screen was not read. The project setting `modifierPlaybackProperties` says
  tuning is relative, the others absolute.

- **Length:** `length` in the file is ignored. Loading sets the **loop length** to the end of the last note, rounded up to a
  bar (4/4 tried), longer or shorter, and keeps the loop start. Start and end of an existing clip stay. A new clip in an empty
  slot gets the default end (here 2 bars), also when the loop is longer. So the tool sets end and loop end after every load.
- **`SetClipLoopEnd(x)` sets the loop length:** with a loop start of 1 bar, x = 4 bars gave a loop end at bar 5.
  `SetClipLoopStart` moves the loop and keeps its length; `SetClipStart` leaves the loop alone.
- **Notes behind the end stay** in the clip, when it is shortened and after loading.
- **One Undo** takes a load back, loop included. The name of an existing clip stays, a new one is called like the file.

**Not checked:** whether the modifiers are heard, on drum or plugin tracks; loading while the MPC plays; other time
signatures; automation recorded by hand.

**For the design:**

- The tool must notice when the clip has changed between reading and loading, and then not load.
- It needs a fresh copy before changing and after loading: a kept copy (`copyMaxAgeSeconds`) can be older than the last load.
