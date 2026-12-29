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
  [ADR 0004](../../docs/adr/0004-write-only-to-new-clips.md) (existing clips are never modified) and needs a new ADR: only after a yes of the
  user, with a safety copy as in 045.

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
- **D5 First a trial clip in a free scene, then the decision.** When the user takes the new version, it goes into the place of the original and
  the tool deletes the trial clip, but only one it made itself and that is unchanged since; otherwise it asks. — _because_ nothing piles up.
- **D6 Changing the clip directly, without a trial clip, only when the user says so.** — _because_ the detour is a nuisance for a small change.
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
- **D13 Until 062 is there, the assistant always asks before it writes** (user, 2026-12-30): it says what it will change in which clip and waits
  for the yes, for the trial clip, for replacing and for a direct change (D6). [062](../062-permissions/intent.md) loosens this later. — _because_ asking
  every time is the strict case and needs no settings, so 049 can be built first. Known gap: as in 008/D16 the tool is marked as writing and its
  description demands the question, but nothing in the tool enforces it.

**Device test, to do** (in `mpc-mate-test`, only when the MPC is free):

- Does automation in a `.mpcpattern` arrive in the clip (track, program and pad automation), and do ratchets, modifiers and probability? The
  file loaded in 040 held four notes only. Load a clip again from its own events and compare the saved projects.
- What sets the length of the clip: the length in the file (as 040 says) or the end of the last note, rounded up to a bar (SDK)? The file of 040 fits
  both. Use one with an empty last bar, and set clip and loop end again afterwards.
- Modifiers: does a changed value (cutoff, pan, tuning) arrive, on drum and on plugin tracks, and which value means what on the screen?
- Clip length and loop: longer and shorter; do notes behind the end stay?

**For the design:** the tool must notice when the clip has changed between reading and loading, and then not load.
