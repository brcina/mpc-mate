# 066 Take back full history: decisions

One entry per decision, numbered D1, D2, … and never renumbered: other files refer to them (`NNN/D1`). Short: what was
decided, what else was possible, why this one. Newest at the bottom. By the assistant, 2026-12-30, after trials on the
MPC ([requirements.md](requirements.md#device-checks)), except D9: by the user.

**In force:** D4 (as changed by D9 and D29), D8 (as changed by D25), D9 (as changed by D24), D12, D13, D14 (as completed by D20 to D22 and changed by D24),
D18 (as changed by D24, D26 and D29), D19 (as changed by D24), D20 to D23 (D23 as changed by D25), D24 to D31 and D34 to D36
(order and number of D25 as changed by 056/D29), D32, D33; D34 replaces the clock of D22. D1 to D3 and D5 to D7 belong to the way with Undo and are
replaced; D10, D11 and D15 to D17 are replaced by D24.

## D1 Taking back undoes the steps of the write, counted by the script

_Replaced by D9: the clip is deleted, no steps are counted._

- **Decided:** the script knows how many undo steps its write made and undoes exactly these. The position in the history no longer
  matters (changes 008/D15).
- **Instead of:** `DeleteClip`; or `Reset()` of the history before each write.
- **Because:** with a full history the position before and after a write is the same number, 512, but the number of steps is still
  known. `DeleteClip` would make a further step, and the user's next Undo would bring our clip back; 045/D4 deletes because it takes back
  something else, older clips and scenes. `Reset()` would throw away the user's Undo.
- **What is counted:** only calls whose number of steps was seen on the MPC (T1, T7) and that came back without an error. If a call after the notes fails
  (setting the name), its steps are not known: the write stays valid, but is not taken back (D4). Counting one too many would undo a step of the user.

## D2 A step waiting for Redo shows whether something was changed

_Replaced by D9: nothing is read from the undo history. Before that changed by D6: that something can be redone is not enough, it has to be the step of the script._

- **Decided:** after a write the script makes one more step that changes nothing (the name the clip has, also the one the MPC gave it) and undoes it. As long as
  the MPC can redo, no new step was made since. If it cannot, taking back is refused.
- **Instead of:** comparing the number of steps, as today; or going back, looking whether the clip is gone, and going forward again if it is not.
- **Because:** the number stands still at 512, and also without a full history it is the same after "Undo and one other change". Going
  back and forward touches the user's steps, and the MPC does not restore everything: after an inserted scene its colour was another one. The waiting step
  is removed by the MPC itself with every new step, and nothing of the user is touched.
- **Consequence:** one more of the 512 steps is used. After a write, Redo on the MPC is available and changes nothing; whoever
  presses it is refused when taking back, and has to delete the clip by hand. Other code that reads `CanRedo()` finds it true after a write.

## D3 The clip has to be as written

_Replaced by D9 and D10: the whole clip is compared, not only name and number of notes._

- **Decided:** as today the number of notes has to be the same as after the write, and the name too. A name the clip already has (the default name, or that of the
  original of a copy) is not set again and not counted; the answer says that it is set.
- **Instead of:** relying on D2 alone.
- **Because:** after a plain Undo by the user the MPC can still redo. Then the last step of the write is missing, which is its name or its last note.
  Setting an equal name makes a step that changes nothing (T8): an Undo of it could not be seen, and taking back would go one step too far.

## D4 In doubt nothing is taken back

_Holds, changed by D9: "in doubt" now means that the clip cannot be compared (no copy, no record of what was written, name not readable). The part about the step of D2 is gone._

- **Decided:** if the steps of the write are not known (D1), the history or the name cannot be read, or the step of D2 could not be left, the script refuses with a
  reason of its own: it cannot be told whether something was changed. The write itself stays valid.
- **How it is told that the step was left:** after its Undo the MPC can redo, and name and number of notes are as before it. If one of them is not, the Undo took a
  step of the write; the script redoes it.
- **Instead of:** trying it all the same.
- **Because:** E2 goes first (intent).

## D5 A write that fails is undone by its own steps too

_Replaced by D12._

- **Decided:** the way back after a failed write uses the count of D1, without the call that failed; if the clip is still there, it is deleted, as today (008/D17).
  So it undoes at most one step too few, never one of the user.
- **Instead of:** leaving it as it is, with the position in the history.
- **Because:** the position is as unreliable there: with a full history it does not tell where the write began, and right after a step the number was once one too high (513).

## D6 The step waiting for Redo has to be recognisable

_Replaced by D9: no mark is needed._

- **Decided:** the step of D2 sets the name with a space at its end instead of the same name. Before taking back, and only if all else fits (D3), the script redoes the next step,
  reads the name and undoes it again. Only the name with the space means that nothing happened since. Changes D2.
- **Instead of:** relying on `CanRedo()` (D2); adding the number of steps.
- **Because:** D2 has a gap, found in the design (by the raw output: after a change and its Undo, `CanRedo()` is true). After two changes and one Undo something can be redone, and the clip is as
  written. Taking back would have undone the first change, which is the user's. That is against E2. The number of steps shows it only while the history is not full.
- **Consequence:** in exactly that case one step that the user has undone is redone and undone again for a moment, before the refusal. The state is the one before, and the step still waits for
  Redo. Whoever presses Redo directly after a write gets a space at the end of the clip's name. One change that was undone again is refused as well: its new step has removed ours.
- **Not checked yet:** whether the MPC keeps the space (Q1 of the former design; no longer needed).

## D7 After a failed write the one before it is not taken back any more

_Replaced by D12: the write before a failed one can still be taken back._

- **Decided:** as soon as a write starts to change something, the write before it counts as "history changed", also if the new one fails and is undone. The answer is as today.
- **Instead of:** keeping its record.
- **Because:** the undone steps of the failed write remove the mark of the one before, so it can no longer be told whether the user changed something between the two.

## D8 Built after 048 and 056

_Changed by D25: 066 is built before 056._

_Changed by D9: 049 does not use the undo history any more (049/D42), so neither waits for the other. Both change `mpcmate.lua`, so they are not built at the same time._

- **Decided:** 048, then 056, then 066; 049 follows.
- **Instead of:** 066 before 056, as it is a bug and 049 waits for it.
- **Because:** 056 is Ready, 066 waits for a device question. 056 raises the protocol number; a branch with the old one does not reach the script on the MPC afterwards.

## D9 Take back by deleting the clip, without Undo

Decided by the user, 2026-12-30, with the new E2. Proposed from code and earlier device checks; nothing new was tried on the MPC. Replaces D1 to D3 and D5 to D7, and 008/D15.

- **Decided:** the tool takes a fresh copy and compares the clip with what was written. If it is the same, the script deletes it with `DeleteClip`; right before that it checks name and
  number of notes once more. In doubt the clip stays (D4).
- **Instead of:** undoing counted steps with a mark in the history (D1, D6); deleting after a look at name and number of notes only (no copy, but a note the user moved or made louder would not be seen);
  Undo, and deleting only with a full history (two ways for one task).
- **Because:** deleting can only hit our own clip. A wrong count or mark in D1 undoes a step of the user. A full history does not matter, and 045/D4 (user) takes back the same way.
- **Price:** the next Undo of the user brings our clip back, and their own older steps lie behind the deletion and all steps of the write (up to 260). Taking back needs SSH and one more copy: about
  1 to 2 s with a short window on the MPC, longer for large songs. Writing costs nothing more.
- **Limit:** an edit in the moment between copy and deletion that keeps name and number of notes is not seen; Undo brings it back.

## D10 What "changed" means

_Changed by D16 (everything the copy shows is compared) and D17 (what a copy is compared with)._

- **Decided:** the clip counts as changed if anything the copy shows of it differs from what was written: name, length, loop, notes with place, length and velocity, automation. What the MPC adds or
  rounds by itself while writing is no change (G1). A clip made as a copy is compared with its original as it is now plus the added notes; if the original was changed or removed since, the clip stays, with a
  reason of its own.
- **Instead of:** for a copy, noting the state of the original when writing: that needs a copy and SSH before or after each write, which 048 rules out ("no fresh copy before a write, no SSH for a write").
- **Because:** any of these can be work of the user. A clip changed and set back to exactly what was written is as written.
- **Consequence:** a change of the original stops the taking back of its copy, though E2 says that other changes do not. The limit was part of the proposal the user agreed to (D9). It errs on the safe
  side: a clip too many.

## D11 The clip is looked for where it is now

_Replaced by D15: looking everywhere could delete a clip that was not written last._

- **Decided:** other changes can move the clip: an inserted or deleted scene, a moved track. So it is looked for on its track, found by the name of the track and, if that name is gone, by its old place. The clip
  at the old place counts first. If the one there is not as written, or none is there, exactly one other clip of the track that is as written is taken. If there are several, nothing is deleted. The answer
  names the scene.
- **Instead of:** only the old place: after an inserted scene the taking back would be refused, against E2.
- **Because:** E2 says that other changes do not stop it.
- **Consequence:** a clip that the user has moved to another scene without changing it is taken back too. If the user has made copies of it, only the one at the old place goes; the others stay.

## D12 A write that fails deletes its clip

- **Decided:** if a write fails after the clip was made, the script deletes the clip in the same request. No copy, no Undo. The record of the write before stays, so that one can still be taken back.
  Changes 008/D17 and replaces D5 and D7.
- **Instead of:** going back in the history first.
- **Because:** the slot was empty before the write, the script has checked that itself; so what lies there is ours. Nothing of another clip is touched.

## D13 "It is ours" in a refused write is a hint

- **Decided:** a write into an occupied slot says that the clip there is the last one written if place, name and number of notes fit. It does not promise that it can be taken back. Changes 008/D21.
- **Instead of:** comparing the whole clip there too.
- **Because:** the hint is there so that a repeated command after a lost answer is understood. It deletes nothing, and a whole comparison needs a copy.

## D14 Not after another project was opened

From the requirements review, by the assistant, 2026-12-30, like D15 to D18.

- **Decided:** if the MPC has written `CurrentProject` since the write, nothing is taken back, with a reason of its own. The time is read with the fresh copy, on the clock of the MPC, as 007/D9 does it.
- **Instead of:** comparing the name of the project: the script cannot read it, and a write uses no SSH. Or relying on the comparison of the clip alone.
- **Because:** `Load` does not end the script (038, 007), so its record of the write lives on. An older version of the song can hold the same clip on the same track, and it would be deleted there.
- **Consequence:** the MPC writes the file also at the first save of a new project and at "Save As" (003/D2). After these the clip stays too, though nothing was changed: it cannot be told from an opened project. Whether a plain save
  writes it is not known (G5). If it does, this is decided anew, as saving must not stop the taking back.

## D15 The clip is looked for elsewhere only if scenes or tracks have moved

- **Decided:** the track is found by its name. If that name is gone, its old place counts, but only if there are as many tracks as after the write.
  - **As many scenes as after the write:** only the old scene counts. If the clip is not there, nothing is deleted; the answer names the scenes that hold an equal clip.
  - **Another number of scenes:** the clip is taken where it is now, if exactly one clip of the track is as written and the track holds as many clips as right after the write. Otherwise nothing is deleted.
- **Instead of:** D11, the old place first and then any other. Two gaps: (a) the same beat written twice and the second one deleted by hand, then the first would go; (b) the user copies our clip and changes the one in the old
  place, then the unchanged copy would go and nobody would be told. And with a scene inserted above two equal clips, the old place holds the first one.
- **Because:** the clip has no mark of its own; place and content are all there is. The numbers of scenes, tracks and clips cost the script nothing.
- **Consequence:** whoever inserts a scene **and** makes or deletes a clip on the same track has to delete ours by hand. The same after moving our clip to another scene. A clip too many, as E2 wants it.
- **Limit:** changes that cancel out in number (one scene inserted and one deleted; with another number of scenes, one clip deleted and one made) are not seen as such. Something wrong can go then only if it equals the clip written last in
  everything, its name included.

## D16 Everything the copy shows of the clip is compared

- **Decided:** all fields of the clip and of its events, as they stand in the file, also those the tool does not know. Left out are only `selected` and what the MPC adds or rounds by itself (G1), each named in the design. Changes D10.
- **Instead of:** the list in D10 (name, length, loop, notes with place, length and velocity, automation).
- **Because:** the list misses mute, probability, ratchet, the settings of a note (tuning, pan, level …), loop on or off, the start of the clip, and the value and place of an automation point. Each can be work of the user. The model of
  the tool drops some of them and only counts automation, so it is not enough for this.
- **Consequence:** a field that a later firmware adds or fills by itself makes taking back refuse, not delete.

## D17 A copied clip is compared with its original as it is now or as it was before the write

- **Decided:** the clip is as written if it equals an original plus the added notes, apart from the name, and has as many events as the script counted after the write. As the original counts any clip that is now on the track it was copied from, and
  the clip in the original's place in the last copy of the project read before the write (048/D13). What is needed of that copy is kept with the record (D18), as a later copy replaces it. Changes D10.
- **Instead of:** only the original as it is now, in its old place: then work on the original stops the taking back, and so does an inserted scene. Or a fresh copy at each write: needs SSH (048).
- **Because:** E2: other changes do not stop it. The copy is already on the computer, so writing costs nothing more. Before a variation the assistant has usually read the song. An older or wrong copy does no harm: the clip does not
  fit it, and it stays.
- **Consequence:** the clip stays only if the original was changed or removed since **and** no copy from before the write shows it as it was then.
- **Limit:** if the original was changed between that copy and the write, and the user then makes exactly the opposite change in the copy, with the same number of events, it counts as unchanged.

## D18 What was written is noted before it is sent

- **Decided:** the tool notes what it is about to write before sending it, and keeps the note of the write before. If the write is refused or fails, the new note is dropped; if it is confirmed, the old one is. If no answer comes, both
  stay. Which write was the last is said by the script when taking back; the tool compares with the note of exactly that one. If it has none, it cannot be told (D4).
- **Instead of:** noting it after the answer: a write whose answer was late could not be taken back, which works today, though D13 says that the clip is ours.
- **Because:** the script knows what was carried out, the tool knows the content. The command line and the assistant share the notes, as they share the copies.
- **Consequence:** a clip written from another computer is not taken back.

## D19 When it cannot be told, the answer does not say more than is known

From the design, by the assistant, 2026-12-30, like D20 to D23.

- **Decided:** "was changed since" for a copy only if its original is seen to be the same as before the write. Otherwise the answer says that copy and original do not fit any more and that one of the two was changed. After inserted or
  deleted scenes, if no clip of the track is as written, the answer says that too.
- **Instead of:** "that clip was changed or removed since" whenever the copy does not fit.
- **Because:** without a copy of the project from before the write, a changed copy and a changed original look the same. The sentence would blame the original though the user has worked on the copy.

## D20 The setting shown as selected is no change

- **Decided:** besides `selected`, `selectedModifierType` of a note is left out of the comparison. Completes D16.
- **Instead of:** comparing it.
- **Because:** it only holds which setting of the note the screen shows. Looking at a note is no work on it. 049 leaves the same two out of its mark.

## D21 The automation points the MPC adds are counted, not compared

- **Decided:** track automation 132 and 133 with the value 0.5, at place 0 or at a note of the same number, is left out of the comparison on both sides. That none is missing or added is seen by the number of events, which the script compares
  with the one right after the write. Any other value, place or number of a note is a change. Completes D16.
- **Instead of:** working out exactly which points have to be there.
- **Because:** the MPC adds two per drum note and two more at the start if none is there, and with equal notes at one place it has once removed them (040). A rule for that would be guessed, and a wrong one refuses clips nobody has changed. The
  number in the script counts these points too (040: one drum note away from the start, 5 events, in the file the same 5).

## D22 The time of a write comes from the clock of the MPC

- **Decided:** the script notes `dev.timer.Now()` at the start of the write. Nothing is taken back if `CurrentProject` was written in the same second or later. Completes D14.
- **Instead of:** counting back on the clock of this computer, as 007/D9 does it for a copy.
- **Because:** hours can lie between write and taking back, with the computer asleep or its clock set. Both times are now from one clock.

## D23 The protocol goes up by one

_Changed by D25: the number is 5; 056 comes after and takes the next one. Changed again by [056/D29](../056-longer-clips/decisions.md): 6._

- **Decided:** 6, after the 5 of 056.
- **Instead of:** keeping the number, as only taking back changes.
- **Because:** the answer to a write loses the undo steps. An assistant still running with the old tool would write the clip and report "script is outdated"; so it is refused before anything is written.
- **Price:** the script has to be installed again before anything works, as with 056.

## D24 Several writes, warning instead of refusal, no save for it

Decided by the user, 2027-01-01, with the new E1 and E2. Replaces D10, D11 and D15 to D17, changes D4, D9, D14, D18 and D19. Requirements and design are to be written anew.

- **Decided:**
  - All writes since the project was loaded can be taken back, newest first. No time limit (proposed by the assistant, agreed by the user, who had named 12 hours only as an example).
  - A project loaded since the write (D14, D22), or another clip name at the place: the clip stays, without a way around it.
  - Another number of events than right after the write, or other notes (pitch, place, length, velocity) in a project file saved since the write: the user is told first and may have it deleted anyway.
  - The script deletes with `DeleteClip`. Taking back does not save and needs no fresh copy of the open project; a file on the MPC that is newer than the write is fetched and compared.
- **Instead of:** only the last write; comparing every field of a fresh copy; deleting without any look; comparing with the old copy on the computer; a time limit of 12 hours.
- **Because:** a save for each taking back does not feel right to the user and may strain the MPC (not observed). Whoever discards a clip mostly discards their edits in it too, but should know of them.
- **Limit:** a note moved or changed after the last save is not seen. The Undo of the MPC brings the deleted clip back.
- **Open:** whether the MPC rounds length or velocity when writing (else an unchanged clip looks changed); whether a plain save writes `CurrentProject` (G5).

## D25 Built before 056, with protocol 5

_Changed 2027-01-02 by the user ([056/D29](../056-longer-clips/decisions.md)): 056 is merged first with protocol 5, 066 takes 6._

The order by the user, 2027-01-01 ([056/D21](../056-longer-clips/decisions.md)); the number by the assistant. Changes D8 and D23.

- **Decided:** 048, then 066, then 056. 066 raises the protocol from 4 to 5; 056 takes the next number (056/D16).
- **Instead of:** 056 first (D8). For the number: keeping 6 and leaving out 5, as the branch of 056 already carries 5.
- **Because:** 056 allows any number of notes, and the history may no longer hold the steps of such a write; so deleting a clip has to be there first (056/D21).
  The number follows what is on `develop` at the merge, which is 4.
- **Price:** the branch of 056 has a script that calls itself 5 too. It must not be on the MPC when 066 is tried, and 056 changes its number when it is rebased.

## D26 All notes of a copy are compared

Decided by the user, 2027-01-02, like D27 to D29. Changes D18 and D24.

- **Decided:** a copy with added notes is compared in all its notes. For that the tool keeps, with its note of the write, the notes of the original as its last copy of the project shows them.
- **Instead of:** comparing only the added notes.
- **Because:** a change to a note taken over from the original is work of the user too.
- **Price:** if that copy is older than the original at the write, there is a warning though nobody has changed the clip. Accepted.

## D27 A write that cannot be taken back does not block the ones before

- **Decided:** if the newest write stays because there is another name or no clip at its place, the user is told, the write is dropped and the next request takes the one before.
- **Instead of:** keeping it as the newest.
- **Because:** one clip renamed or deleted by hand would end "the one before" (E1).

## D28 A moved clip is not looked for

- **Decided:** a clip that scenes or tracks have moved, or whose track was renamed, is not looked for. It stays. E2 in the intent says so.
- **Instead of:** looking for it elsewhere (D15, replaced by D24).
- **Because:** a wrong guess deletes work of the user.

## D29 Without SSH the clip stays; only without comparable notes the user decides

Changes D4 and D18.

- **Decided:** without SSH or without the time of the project the clip stays. If only the notes cannot be compared, the user is warned and may have the clip removed anyway.
- **Instead of:** keeping the clip in every case of doubt (D4); or a warning that overrules also without SSH.
- **Because:** without SSH or the time neither a loaded project nor a saved change can be seen. The user does not use mpc-mate without SSH.
- **Consequence:** taking back needs SSH, which it does not today. A clip written from another computer can be removed after the warning.

## D30 A write that stays can be kept, and the one before is next

Decided by the user, 2027-01-02. Completes D27 and D29.

- **Decided:** if the newest write stays for another reason than in D27 (the user is warned and wants to keep the clip, or it cannot be told, D29), there is one option for all these cases, without removal: keep it and go on with the one
  before. The write is dropped from the history with its notes. The clip stays on the MPC and is deleted by hand if it is not needed, as in D27 (confirmed by the user).
- **Instead of:** the older writes staying blocked, as the newest stays the newest. Also: dropping it by itself, as in D27.
- **Because:** a clip the user wants to keep, or one that cannot be told for good, would otherwise end "the one before" (E1). Unlike in D27 the clip may still be removed (with the yes, or once it can be told), so the user has to ask for it.
- **Price:** a kept write cannot be taken back any more, also if the cause was only for a time (e.g. no SSH). So the answer says that keeping is final and, for such a cause, that a new try can help (added in the requirements review, 2027-01-02).

## D31 The yes and the keeping count only for the write the user was told about

From the requirements review, by the assistant, 2027-01-02. Completes D24 and D30.

- **Decided:** a request to remove anyway or to keep belongs to the write named in the answer before it. If the newest write is another one by now, nothing is removed or dropped. Keeping is possible only in the cases of D30, looked at anew;
  both at once are refused. How the request names the write: design.
- **Instead of:** applying it to whatever is the newest.
- **Because:** the answer of the MPC can come too late. The same request sent again would then remove the clip before, which may be changed too, without a warning (against E2), or drop its write for good.

## D32 What the MPC does with a deleted clip and a written one (G1 to G3)

Trials by the assistant, 2027-01-02: MPC Live III, firmware 3.11.0.12, test project `mpc-mate-test`, script of `develop` (version 4) and the
[trial script](tools/mpcprobe.lua), raw output in [tools/output.txt](tools/output.txt). The saved project files before and after were compared as a whole.

- **G1, no rounding:** 13 notes each on Drum, drum machine (a plugin track), Plugin, Keygroup, MIDI and CV. Place, length and velocity (as a 32-bit number) are stored as sent, also 1 tick long, velocity 1,
  overlapping and double notes of one pitch and a note at the last tick. Clip and note fields are the same on all types. Only the Drum track type has
  companions (132 and 133, 0.5: at each note, and marked `invented` at place 0), not the drum machine. At one place with two equal notes there were none. A copy holds the original's events unchanged plus the
  added ones. `GetSize()` counts what the file holds (13 and 51). Decided: as designed, one template for all types.
- **G2, `DeleteClip` removes only the clip:** the file differs by that one entry, also for the selected clip and the only clip of a track. The selection stays on the empty slot. Selecting a clip changes the
  current track and its record arm; selecting the old slot again restores both. Decided: as designed.
- **G3, one Undo brings it back:** the whole project file is the same as before the deletion, below 512 steps and at 512, with a drum clip and with the selected clip. A pending Redo is gone after the deletion, as
  after any change. Decided: the answer says that Undo on the MPC brings the clip back.
- **Not tried:** another time signature than 4/4, a coloured clip; Undo by the button of the MPC instead of `Undo()` of the script.
- **G5 is open:** it needs a save by hand. `Save(path)` of the script left `CurrentProject` alone again ([007](../007-message-channel-to-script/requirements.md)).

## D33 A plain save does not write `CurrentProject` (G5)

Trial with the user, 2027-01-02: MPC Live III, firmware 3.11.0.12, test project `mpc-mate-test`, once Undo and once Save on the MPC, by hand.

- **Seen:** the project file is written (00:30:32 UTC), `CurrentProject` is not (still 00:04:25 UTC, one minute after the save). The saved file holds the deleted clip again (`c1 Drums`, Drums, scene 7). Compared with the copy
  from before the deletion, only selection, record arm and screen differ.
- **Decided:** as designed, D14 stays. Saving after a write does not stop the taking back.
- **Also seen:** Undo on the MPC itself brings the clip back, not only `Undo()` of the script (left open in D32).

## D34 The age of a write is counted by the script, the write has an id of its own

In the design, by the assistant, 2027-01-02. Replaces the clock of D22; completes D18 for 056.

- **Decided:** `dev.timer.Now()` is no time of day: it is cut to 32 bits (`-984860255` on the MPC, [065](../065-e2e-screenshot/output-api.txt)) and wraps every 49.7 days. The script counts the milliseconds since it was
  loaded, adding differences on each call and on an hourly timer tick. It says how old a write is; the tool asks the MPC for its clock when taking back and counts back.
  The write is named by a field `write` of the request, not by the id of the request: a write that is sent again after damage gets a new request id (056/D37).
- **Instead of:** comparing `Now()` with the time of `CurrentProject` (not possible); asking the clock over SSH at each write (a write uses no SSH); the difference of two readings without a tick (wrong after 49.7 days).
- **Because:** both times are then of the clock of the MPC, as D22 wanted, and the computer only measures the seconds between two messages.

## D35 The saved file is the newer of the project and its AutoSave

In the design, by the assistant, 2027-01-02.

- **Decided:** for the notes (D24) the tool takes what it takes everywhere as the saved state (002/D1): the newer of the project file and its AutoSave on the MPC.
- **Instead of:** the project file only; our own last copy of the project, which also holds what is not saved.
- **Because:** an AutoSave newer than the write holds what the user had then, so it only ever adds a warning. A copy of ours would warn or not depending on whether a question about the song came in between.
- **Checked (G6, 2027-01-02):** an AutoSave does not write `CurrentProject`, D14 stays.

## D36 The yes and the keeping name the write

In the design, by the assistant, 2027-01-02. Completes D31.

- **Decided:** `take_back_clip` has `removeAnyway` and `keep`, the command `--remove-anyway` and `--keep`. The value is the name of the write that the answer before printed (8 characters of its id).
- **Instead of:** a switch `force` or `true`.
- **Because:** a request sent again then cannot hit the write before (D31).
