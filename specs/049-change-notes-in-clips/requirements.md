# 049 Change notes in clips

**Area:** both · **Version:** v2 · **Depends on:** [048](../048-write-on-every-track-type/requirements.md) (pads, track types), [051](../051-clips-by-name/requirements.md) (clip by name) · **Design:** –

## Goal

The user plays something in quickly, and the assistant makes music of it: it changes the notes of that clip, and everything else stays. The expectations are
E1 to E8 in [intent.md](intent.md), the reasons in [decisions.md](decisions.md).

## Research

Source: device test in [decisions.md](decisions.md#device-test).

- **E1, E3, E5, E6, E8** Yes; E3 with automation recorded by hand: see Q2. E6 with the gap of D39.
- **E2** Yes for notes, start, end and loop range. Loop on/off: **no** (Q3). Which slice a value of Sample Slice stands for: `unknown`.
- **E7** Yes for drum, keygroup, plugin, MIDI, CV, CV of type Drum included.

## Open questions

- **Q2 Does automation recorded by hand arrive unchanged?** (E3) Partly tried: recorded events of two sample clips are identical after a load. Open: record a knob movement (needs the user), change a note, compare. If no: such a clip is refused, and the user decides.
- **Q3 Can the loop of a clip be switched on and off?** (E2) No, not by script or file. A clip with its loop off stays so after a load; in an empty slot it comes back with the loop on. **For the user:** may switching be left out (proposed: yes, refused with the reason)? E2 of the intent names it only as part of "length and loop".
- **Q4 CV of type Drum** (E7): yes, answered.

## Requirements

```mermaid
flowchart TD
  A[Read the clip] --> B[Name clip and changes] --> C[Fresh copy]
  C --> D{As read, changes valid,<br/>original kept?}
  D -- no --> X[Nothing changed, reason]
  D -- yes --> E{Same name and number<br/>of events on the MPC?}
  E -- no --> X
  E -- yes --> F[Load] --> G{Fresh copy as intended?}
  G -- yes --> H[Say what changed]
  G -- no --> I[Say what differs, leave it]
```

**Which clip** (D10, D16): one per call, by track and scene. Refused with the reason: empty slot, unknown track or scene, audio track, Arrange, while the MPC plays or records, open dialog, read-only mode.

**Reading** (D17): per note also ratchet, probability, muted and settings per note where not usual; start, end, loop; number of notes outside the played range; whether there is automation of
track, program or pad. With it a mark of the state read, which the change hands back.

**Choosing and changing** (D8, D9, D18)

| Choose by (also combined)      | Change                                                           |
| ------------------------------ | ---------------------------------------------------------------- |
| pitch or pad; range; bar place | leave out; add notes with the same details                       |
| every n-th; chance in percent  | velocity, length: set, scale (velocity also add); ratchet 1 to 8 |
| one note by start and pitch    | start: set, shift, towards a grid; pitch: set, transpose; pad    |
|                                | probability 0 to 100; settings per note: set, switch off         |

- Velocity, length, start and settings also take chance within a named limit. Start, end and loop range of the clip can be set; loop on/off not (Q3).
- Several changes apply in the order given. Units as 008/D10 and 048; positions count from the start of the content. Two equal notes are both taken, the answer gives the number (D29).
- Muted notes and notes outside the played range are chosen only when named.
- Settings per note, values as on the screen: Tuning coarse and fine -120 to +120; Cutoff, Resonance, Filter Env Amount, Env Attack, Decay, Release, Sample Layer 0 to 127; Pan 50L to 50R;
  Level 0 to 100 %; Sample Slice 0 to 127.

**Limits** (D19)

- Refused: velocity outside 1 to 127, note outside 0 to 127, start outside the clip, length 0, added note beyond the end, transposition leaving 0 to 127, loop or clip start not before the end, a change
  that leaves no notes. A refusal changes nothing.
- "End" is the end that plays (loop end with loop on, else clip end), in the state after the call.
- Calculated values stop at the limit, lengths at the end (the answer says for how many). Notes already reaching beyond stay.
- Clip and loop length 1 to 64 beats; a longer clip keeps its length or gets any shorter one.
- Nothing chosen or nothing different: no load, no original, the answer says so.

**What stays** (E3): every note and value not named, all automation (it does not move with notes), name, start, end, loop, other clips, the selection on the MPC.
A note getting only Level or only Pan gets the other one neutral (centre, 100 %); switching off one of two puts it to neutral (D27). The answer says both, and also how many hidden notes a longer
clip or loop makes audible.

**Originals** (D4, D11, D21, D22, D38, D43 to D45)

- Kept and read back before the load: all events, name, start, end, loop. Else nothing is loaded. Three per clip; states kept while bringing back count apart.
- They can be listed (song, track, scene, clip name, time, notes) and brought back, by default the next one back in the open song; earlier song versions and unsaved projects only by naming.
- Bringing back keeps the state before first, names it and says what the next "take that back" would bring; with nothing older, nothing changes. Also into an empty slot, where the loop is on; the answer says so if it was off (D28, D45).
- Clip not as the tool left it: nothing is loaded, the answer gives the mark; with that mark, after the user agrees, it is replaced. Clip already as the original: nothing is loaded.
- Every answer after a change or bringing back says that Undo on the MPC is not a reliable way back, and that telling the assistant is (D37). `take_back_clip` stays for written clips (008/D15).

**Meanwhile and after** (D20, D23, D39, D40, D44)

- Refused: clip differs from the mark, other song or track in that place, or right before the load another clip name or number of events.
- Result not as intended: it stays; the answer names difference, kept original and present mark.
- No copy after the load: "probably changed, not checked", with reason and original. The next "take that back" runs without a question if the clip is as intended, else it asks without claiming a change by the user.

**What the user sees:** commands `change`, `originals`, `restore` and MCP tools of their own, those that change marked as writing. Tool descriptions, server instructions and
[usage](../../docs/usage.md) say: change without asking, report briefly, delete nothing, ask before replacing a changed clip, "take that back" means the original; and no longer that clips of the user are never changed.

**Non-goals:** comparing in a trial clip (D15); deleting clips; audio clips; Arrange; automation ([050](../050-write-automation/intent.md)); fixed styles such as "swing" in the tool; several clips per call;
changing while playing; whether settings per note are heard; time signatures other than 4/4 are not refused and not checked.

## Acceptance criteria

`e2e`: on the MPC in the test project of 048, copies before and after. "All else equal": every other event, field and clip. `npm test` names why the MPC cannot check it.

- [ ] **AK1** Drum, keygroup, plugin, MIDI, CV: one call leaves out, changes velocity, length, start and adds; all else equal (E1, E2, E3, E7; D2, D9) · e2e, once per type.
- [ ] **AK2** Pitch, pad, ratchet, probability and every setting per note arrive (within 1/127) and are switched off again (E2; D9) · e2e, drum and plugin.
- [ ] **AK3** Clip start, end, loop start, loop end as given, longer and shorter, last note before and after the loop end (E2; D41) · e2e.
- [ ] **AK4** Switching the loop is refused with the reason; a clip with its loop off keeps it off after a change (E2; D9) · e2e.
- [ ] **AK5** Only velocity changed: start, end, loop, name as before, with a loop longer than the last note (E3; D41) · e2e.
- [ ] **AK6** Automation of track, program, pad, muted and hidden notes and the selection are as before (E3; D18) · e2e, prepared clip.
- [ ] **AK7** Automation recorded by hand is as before (E3) · e2e, recorded clip in the test project; waits for Q2.
- [ ] **AK8** Only Level gets Pan centre, only Pan gets Level 100 %, both kept if present; switching off one or both as above; the answer says so (E3; D27) · e2e.
- [ ] **AK9** Hidden notes made audible are reported with their number (E3; D18) · e2e.
- [ ] **AK10** Every choice and change, alone, combined, in order; chance within limit and near its share (E2; D8, D18) · `npm test`: calculation only, fixed chance.
- [ ] **AK11** Every limit refuses or stops as above, a refusal sends nothing (E2; D19) · `npm test`: calculation; e2e: one refused value.
- [ ] **AK12** Two equal notes are both changed and counted (E2; D29) · `npm test`: calculation.
- [ ] **AK13** CV of type Drum: pads chosen and set by its map (E7) · `npm test` with a copy; on the device: the CV track of AK1.
- [ ] **AK14** Reading shows all of the above, each kind of automation alone (E2; D17) · `npm test` with a copy that has all of it.
- [ ] **AK15** "Take that back" after notes, and after length and loop, brings events, start, end, loop, name (E5; D25) · e2e.
- [ ] **AK16** After two changes and a save the first original comes back, equal to the first copy; also into the deleted slot (E5; D4, D21) · e2e, the test deletes its own clip.
- [ ] **AK17** A to B to C, "take that back" three times: B, A, nothing older; C by naming, then back gives A; each answer names kept and next state (E5; D43) · e2e.
- [ ] **AK18** Three originals are left, other clips untouched, equal states once; A to B, back, to C, back gives A; bringing back pushes out none (E5; D11, D22, D43) · `npm test`: files on the laptop only.
- [ ] **AK19** A note added after the change: refused, note still there; with the mark done, that state kept (E5, E6; D38) · e2e.
- [ ] **AK20** Another clip there, same name too, is refused; a clip already as the original is not loaded (E5, E6; D38) · `npm test`, made-up MPC: same comparison as AK19.
- [ ] **AK21** Same song name in two folders shares nothing; unsaved project and earlier song version only by naming (E5; D21) · `npm test`: needs other projects on the MPC.
- [ ] **AK22** Into an empty slot: missing colour or launch setting and a loop that was off are named, and that it cannot be taken back (E5; D28, D45) · `npm test` with a copy: a script cannot set them.
- [ ] **AK23** Original cannot be written or read back: nothing is loaded (E5; D4) · e2e with a folder that cannot be written to.
- [ ] **AK24** A note added after reading: refused, note still there (E6; D20) · e2e.
- [ ] **AK25** Other number of events or name between copy and load, other song or track: refused; another clip changed: not (E6; D20, D39) · `npm test`, made-up MPC: the moment cannot be hit.
- [ ] **AK26** Wrong result stays, is reported with difference and mark, can be taken back; a set value off by 1/127 is none (E8; D23, D40) · `npm test`, made-up MPC: the real one does not load wrongly on demand.
- [ ] **AK27** No copy after the load: "not checked"; "take that back" behaves as above in all three cases (E5, E8; D44) · `npm test`, made-up MPC: the connection cannot be cut at that moment.
- [ ] **AK28** Audio track, empty slot, unknown track and scene, playing MPC: refused, project unchanged (E1, E7; D16) · e2e.
- [ ] **AK29** Arrange, recording, dialog, read-only mode: refused (E1; D16) · `npm test`, made-up MPC: the test neither records nor leaves a dialog open.
- [ ] **AK30** Descriptions, instructions, usage and answers say what is named above, Undo hint included (E1, E5; D14, D37) · `npm test`: texts.
- [ ] **AK31** "Make these hats livelier": changed without a question, a few sentences, Undo hint (E1; D8, D14, D24) · conversation with the real MCP server and a made-up MPC, run by the builder.
- [ ] **AK32** Then a note is added and "take that back": the assistant uses restore, says the clip was changed, asks, and replaces only after the yes (E5; D38) · conversation, as AK31.

## Outcome

_After the build._
