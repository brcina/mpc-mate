# 066 Take back full history

**Area:** both · **Version:** v2 · **Depends on:** [048](../048-write-on-every-track-type/requirements.md) (same script) and [056](../056-longer-clips/requirements.md) (merged before, 056/D29) · **Design:** [design.md](design.md)

## Goal

"Take back" removes what was written, write by write, however long the user has been working in the project, and warns before it removes a clip that is seen to be changed.

## Expectations

From [intent.md](intent.md).

- **E1** I can take back what was written, however much was done in the project before: the last write, said once more the one before, and so on.
- **E2** If it can be seen that I have changed the clip since, I am told before it is removed, and I decide whether it goes anyway. My other changes do not stop it; a clip that they have moved (scenes or tracks) or whose track they have renamed is not looked for and stays.

## Cause

Read in `src/mpc/mpcmate.lua`, seen on the MPC in [056, T2](../056-longer-clips/requirements.md#t2-how-many-notes-arrive-in-time-e1-d3).

- The script notes `NumCommands()` before and after a write and goes back with `UndoToIndex(before)`. The MPC keeps 512 steps; from then on both numbers are 512, nothing is undone and the answer is `failed reason=still-there`.
- If the history gets full during the write, `before` is too high as well: only a part of the write is undone.
- The check "nothing happened since" compares the same number. With a full history it sees no other change.
- Without a full history too: Undo by the user and then one other change give the same number again, and the user's change can be taken back with the clip.
- The script keeps one record only, that of the last write.

## Research

- **E1** Yes. `DeleteClip` removes a clip whatever the history holds: done several times at 512 steps ([raw output](device/output.txt)), one undo step (008). The script can keep a list of its writes.
- **E2** Yes, within the limits below. The script can count the events of a clip; pitch, place, length and velocity of the notes stand in a saved project file. The MPC stores them as sent, without rounding (G1).

## Open questions

### For the user

None: Q1 to Q5 are decided (D26 to D30).

### For the MPC

| No.    | Question                                                                                                                                | What depends on it                                                                                | Answer                                                                        |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| **G1** | Does the MPC round length or velocity (or move the place) of a written note? All track types that hold notes                            | what "other notes" means; else an unchanged clip looks changed                                    | No: stored as sent on Drum, drum machine, Plugin, Keygroup, MIDI and CV (D32) |
| **G2** | Does `DeleteClip` remove only the clip, also when it is selected?                                                                       | the way (D9, D24)                                                                                 | Yes, only the clip, also when selected (D32)                                  |
| **G3** | Does one Undo bring the deleted clip back as a whole, also at 512?                                                                      | the answer and the limit that promise it                                                          | Yes, also at 512 (D32)                                                        |
| **G5** | Does a plain save by hand or by script write `CurrentProject`? (By script: no, [007](../007-message-channel-to-script/requirements.md)) | the way of D14: if a save writes it, saving after a change makes the clip stay instead of warning | By hand: no, so D14 stays (D33)                                               |
| **G6** | Does an AutoSave write `CurrentProject`? (AutoSave every 5 minutes, [002](../002-clarify-autosave/requirements.md))                     | D14: if it does, every taking back after it would be refused                                      | Open, checked before the build ([design](design.md#open-on-the-mpc))          |

G4 (where a clip is after an inserted scene) is not needed, as the clip is not looked for (D28). G1, G2, G3 and G5 were checked on 2027-01-02, before the design; G6 came up with the design ([D32](decisions.md#d32-what-the-mpc-does-with-a-deleted-clip-and-a-written-one-g1-to-g3), [D33](decisions.md#d33-a-plain-save-does-not-write-currentproject-g5)). What files on this computer had said about G1 before is in [device/output.txt](device/output.txt) and in the history of this file (2026-12-30): velocity stored as the 32-bit number sent, values tried 90 to 127.

## Device checks

MPC Live III, firmware 3.11.0.12, test project; [raw output](device/output.txt). Tried for the way with Undo (D1 to D7), which D9 has replaced. What still matters:

- A new clip takes 3 undo steps, each note 1, the name 1: a large write alone can fill the 512 steps.
- `NumCommands()` and `CanRedo()` are not reliable right after a step (once 513, then 512 again).

## Requirements

Decisions, with reasons: [decisions.md](decisions.md), those under "In force". Changes 008/D15, D17 and D21.

**Taking back** (D24)

- One request takes back one write as a whole: the newest that has not been taken back. The next request takes the one before. This holds for all writes since the project was loaded, with no limit of time or number (E1).
- The script deletes the clip with `DeleteClip`, without Undo and whatever the history holds (D9).
- Taking back saves nothing and takes no fresh copy of the open project. Only a project file on the MPC that is newer than the write is fetched and compared.
- The selection is put back. Refused while the MPC plays, records or shows a dialog, and in read-only mode.
- It works on every type of track that holds notes (048), for writes with and without a name, for copies, for a write whose answer came too late or not at all if the script carried it out (D18), in a later call of the command line and after a restart of the assistant.

**The clip stays, without a way around it** (D24, D14, D22)

- Another clip name at its place.
- A project was loaded since the write, or this one was saved under a new name.
- No clip at its place (D9). A clip that scenes or tracks have moved, or whose track was renamed, is not looked for (D28).
- With another name or no clip at its place, the user is told and the write is dropped: the next request takes the one before (D27).

**It cannot be told** (D4, D29): the clip stays, the answer names the cause. So without SSH, without the time of the project, or if the script cannot read the name or count the events.

**The user is told first and decides** (E2, D24)

- The clip holds another number of events than right after the write, or a project file saved since the write holds other notes (pitch, place, length, velocity).
- For a copy all its notes are compared: with the notes of the original in the last copy of the project the tool had at the write, plus the added ones (D26).
- Only the notes cannot be compared (D29): the file saved since the write cannot be read, the tool has no note of the write, or it has no notes of the original of a copy.
- The first request removes nothing and says what is seen. A second request that says so explicitly removes the clip anyway: a parameter of `take_back_clip`, an option of `take-back` (names: design). The description of the tool says that the assistant sets it only after the user's yes.
- The yes never overrules a clip that stays without a way around it. It counts only for the write the warning was about (D31).

**Keeping the clip and going on** (D30)

- Where the newest write stays because the user is warned and wants to keep the clip, or because it cannot be told (D29), there is one and the same option, and only there: keep the clip and go on with the write before.
- With it nothing is removed and the write is dropped with its notes: the next request takes the one before. The clip stays on the MPC; if it is not needed, the user deletes it by hand (as in D27).
- It is a parameter of `take_back_clip` and an option of `take-back` (names: design). The description of the tool says that the assistant uses it only if the user says so.
- Without it such a write stays the newest.
- It counts only for the write the answer before was about, and is checked anew: if the clip is as written by now, nothing is removed or dropped, and the answer says that it can be taken back. Another name, no clip or a loaded project: as without the option. Together with the yes to remove it is refused (D31).
- Keeping is final. So the answer that offers it says that the write cannot be taken back afterwards, and, if the cause may be only for a time, that a new try can help and comes first: no SSH, the time of the project, the name, the number of events or the saved file could not be read. Not if the cause stays: no number of events from the write, no note of it, no notes of the original (D30).

**Writes**

- The tool notes each write before it sends it and keeps the notes of all writes that can still be taken back (D18, D24). For a copy it keeps the notes of the original too (D26).
- A write that fails deletes its clip in the same request, without Undo; the writes before it can still be taken back (D12). The same after a refused write (D18).
- A write into a slot with the clip written last says so, if place, name and number of events fit; also with a full history (D13).
- The protocol goes from 5 to 6 (D25, [056/D29](../056-longer-clips/decisions.md)).

**Answers** (wording free, content binding; an answer does not say more than is known, D19)

| Case                          | Content                                                                                                                                                                                                                                                                         |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| taken back                    | track and scene of the removed clip; Undo on the MPC brings it back                                                                                                                                                                                                             |
| seen change                   | nothing removed; track and scene; what is seen (number of events, or notes in the saved project) or why the notes cannot be compared; it can be removed anyway, or kept for good, going on with the write before; a new try can help, if the saved file could not be read (D30) |
| other name, no clip           | nothing removed; track and scene; the reason; delete by hand if it is not needed; the next request takes the write before                                                                                                                                                       |
| project loaded                | nothing removed; since the write a project was opened or this one saved under a new name                                                                                                                                                                                        |
| cannot be told                | nothing removed; the cause; a new try can help, if the cause may be only for a time; it can be kept for good, going on with the write before; delete by hand if it is not needed (D30)                                                                                          |
| kept                          | nothing removed; track and scene; the write cannot be taken back any more; the next request takes the write before (D30)                                                                                                                                                        |
| yes or keep for another write | nothing removed or dropped; the newest write is another one now: track and scene (D31)                                                                                                                                                                                          |
| nothing, MPC state, late      | as today                                                                                                                                                                                                                                                                        |

The description of `take_back_clip` and the instructions for the assistant no longer say "if nothing else happened since". The [Lua reference](../../docs/lua-api/reference.md) gets the limit of 512 steps and the answers to G1 to G5; [usage](../../docs/usage.md), [assistant-interface](../../docs/assistant-interface.md), [architecture](../../docs/architecture.md) and [ADR 0010](../../docs/adr/0010-write-clips-through-the-script.md) are adjusted where they describe the way.

**Limits**

- A note moved or changed after the last save is not seen, as long as the number of events stays (D24).
- Of a saved change only the notes are compared: another length or loop of the clip, mute, probability, settings of a note or values of automation are removed without a warning (D24).
- A clip of the user at the same place with the same name and number of events counts as ours if no saved file shows its notes.
- The Undo of the MPC brings a removed clip back; the user's own older steps lie behind it (D9).
- After the first save of a new project and after "Save As" the clips stay (D14).
- After a restart of the MPC app or a new install of the script there is nothing to take back.
- A clip written from another computer is removed only after the warning and the user's yes (D29).
- Without SSH nothing is taken back; today it works without SSH (D29).
- A copy whose original was changed between the tool's last copy of the project and the write is warned about after a save, though nobody has changed it (D26).
- A dropped write stays dropped, also if the clip gets its name or its place back, or if what could not be told can be told again, e.g. SSH is back (D27, D30).
- After scenes or tracks have moved, the place of a write can hold another clip of ours: with the same name and number of events it is removed, unless a saved file shows other notes (D28).
- After a write that failed, the next Undo of the user brings the unfinished clip back (D12).

**Non-goals**

- A longer Undo memory; picking an older write out of the middle (intent).
- Several clips in one write ([069](../069-several-clips-at-once/requirements.md)).
- Changing the way 045 and 049 take back.

## Acceptance criteria

`e2e` is the end-to-end test on the MPC, in the test project. "Full history": two writes of 256 notes before, `NumCommands()` is 512, checked by the test. **"Only the clip is gone":** a copy directly before taking back and one after it differ in nothing but this clip. **"Nothing removed":** the two are the same. Changes of the user are made by script. A failing test comes before the fix: AK1 fails with the code of today.

- [ ] **AK1** Full history; write 8 notes without a name, take back: only the clip is gone (E1; D9) · e2e.
- [ ] **AK2** Full history; three writes, three requests: each removes only the newest that is left. Two more remove the writes that filled the history; the next one removes nothing, as there is nothing left or a project was loaded since (E1; D24) · e2e.
- [ ] **AK3** Write, change the tempo, add a note to a clip of the user, make a new clip, save; take back: only the clip is gone, the changes are still there, no warning (E2; D24) · e2e.
- [ ] **AK4** Write, add a note to the clip; take back: nothing removed, the warning. The same with a note deleted. With the explicit request: only the clip is gone (E2; D24) · e2e.
- [ ] **AK5** Write, move one note, save, take back: the warning. The same for length and velocity of a note, and pitch (E2; D24) · e2e for one, `npm test` with changed files for each.
- [ ] **AK6** Write, move one note, do not save, take back: only the clip is gone (D24, limit) · e2e.
- [ ] **AK7** Write, save without a change of the clip, take back: only the clip is gone, no warning; once each on a drum, keygroup, plugin, MIDI and CV track, with velocities 1, 64 and 127, equal and overlapping notes (E1; D24, G1) · e2e.
- [ ] **AK8** Taking back calls no save of the open project; without a newer file no project file is fetched (D24) · `npm test`.
- [ ] **AK9** Write, rename the clip, take back, also with the explicit request: nothing removed, the reason. The same with the clip deleted, with another clip in its place and with a scene inserted above it. The next request removes the write before (E1, E2; D24, D27, D28) · e2e.
- [ ] **AK10** Write, load a project that holds an equal clip at that place, take back, also with the explicit request: nothing removed (D14, D22, D24) · e2e, as a second file saved by the test.
- [ ] **AK11** A copy with added notes, once on a drum and once on another track: only the copy is gone, the original is there. An added note moved and saved: the warning; the same for a note taken over from the original. A change of the original after the write gives no warning (E1, E2; D26) · e2e.
- [ ] **AK12** The name cannot be read or the number of events is not known, no SSH, no time of the project: nothing removed, also with the explicit request; the cause is named, no request to delete is sent. The answer says that a new try can help, except if the write left no number of events; with SSH back the same write is taken back (D4, D29, D30) · `npm test` with a simulated MPC.
- [ ] **AK13** Name or number of events change between the look and the deletion: nothing removed (D9) · `npm test` with a simulated MPC.
- [ ] **AK14** A write fails at a note, with a full history: no clip is left, no Undo is called, the writes before can still be taken back. The same after a refused write (D12, D18) · `npm test` with a simulated MPC.
- [ ] **AK15** The answer to a write does not arrive: if the script has carried it out, taking back removes it; else it removes the one before (E1; D18) · `npm test` with a simulated MPC.
- [ ] **AK16** A write into the slot of our last clip says so, with a full history and after a change of the tempo; after a note was added it no longer does (D13) · e2e.
- [ ] **AK17** After each taking back, each refusal and each keeping the selection is as before (intent) · e2e.
- [ ] **AK18** Write with one call of the command line, take back with the next (E1) · e2e.
- [ ] **AK19** The description of `take_back_clip` says that a warned clip is removed only after the user's yes (E2; D24) · `npm test` for the text; whether an assistant keeps to it cannot be tested.
- [ ] **AK20** The newer file cannot be read, no note of the write, no notes of the original of a copy: nothing removed, the warning with the cause; with the explicit request the clip is removed. Only for the unreadable file the answer says that a new try can help (E2; D29, D30) · `npm test` with a simulated MPC.
- [ ] **AK21** Two writes; the newest is warned about or cannot be told: asked to keep it, nothing is removed and the clip stays; the next request takes the one before, and no later one takes the kept write. Without the option it stays the newest. The description of `take_back_clip` says that the option needs the user's word, the answer that offers it says that keeping is final (E1, E2; D30) · warned clip: e2e; cannot be told and the text: `npm test` with a simulated MPC.
- [ ] **AK22** The option to keep, with the clip as written by now: nothing removed or dropped, the next request takes this write. With another name, no clip or a loaded project: as without the option. Together with the yes: refused (D30, D31) · `npm test` with a simulated MPC.
- [ ] **AK23** Two writes, both clips changed; the yes for the newest is carried out but its answer does not arrive, the same request again: the clip before is not removed, the answer names it. The same with the option to keep: the write before is not dropped (E2; D31) · `npm test` with a simulated MPC.

## Outcome

_After the build: for each expectation the proof or "not verified", findings, deviations._
