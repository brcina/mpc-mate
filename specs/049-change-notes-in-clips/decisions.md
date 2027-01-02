# 049 Change notes in clips: decisions

Only what holds. The numbers are the old ones; replaced decisions (D5 to D7, D13, D26, D31, D33, D34, D42), the challenge and the long device test are in Git (`b89a245`).

## Grill phase (user, 2026-12-29 and 30)

- **D1 The clip itself is changed**, not only a new one written. Changes ADR 0004 → [ADR 0014](../../docs/adr/0014-change-clips-the-user-names.md).
- **D2 The changed clip is loaded as a `.mpcpattern`**, not written note by note: _because_ velocity, length, timing and everything else arrive in one go.
- **D3 File over SSH, command to load over SysEx:** _because_ a script cannot write files, and reading the clip needs SSH anyway.
- **D4 The original is kept as a file on the laptop before anything changes:** _because_ it can come back later, and a copy in a free scene would clutter the song.
- **D8 The assistant decides musically, the tool calculates.** It names which notes and what happens to them, also with chance within a limit. _Because_ new values for every
  note would be slow and sound even, fixed styles in the tool always the same.
- **D9 Everything about the notes can be changed**, plus length and loop of the clip: _because_ the file holds all of it anyway.
- **D10 One clip per call:** _because_ an error in the second leaves the first one finished.
- **D11 The last three originals per clip** (number: assistant): _because_ the user found 20 per song too many, and counted per song one request would push originals out.
- **D12 A changed clip keeps its name; every type of track that holds notes**, audio stays out (assistant, not objected to).
- **D14 The assistant changes without asking first** and says briefly afterwards what it changed (user). If the original cannot be kept, nothing changes. A clip is deleted only when the user says so.
- **D15 No comparing with a trial clip** (user), follow-up.

## Requirements (assistant, 2026-12-30)

- **D16 Only clips of a scene, named by track and scene; the Arrange is refused** (user): _because_ loading was tried only into the clip matrix.
- **D17 Reading shows everything that can be changed:** _because_ otherwise the assistant would flatten what it does not see. Automation means every kind, not type 1 only.
- **D18 Only notes that play are chosen, unless the call says otherwise:** _because_ the user speaks of what they hear ([ADR 0003](../../docs/adr/0003-audible-notes-only.md)).
- **D19 A value given outright is refused if impossible, a calculated one stops at the limit:** _because_ a wrong number should be seen, "10 louder" should not fail at one note. Transposing is
  refused, stopping would make wrong notes. At most 64 beats, as nothing longer was tried ([056](../056-longer-clips/intent.md)).
- **D20 The clip is compared with the state the assistant read:** _because_ the user may have played on meanwhile. A change elsewhere in the song does not stop it.
- **D21 An original belongs to song (with its folder), track and scene, and can go into a later version of the song:** _because_ the user saves versions under new names. All unsaved projects count as
  one song, so their originals come back only when named.
- **D22 A state kept already is not kept twice, but becomes the newest:** _because_ equal states would push out older originals.
- **D23 After the load the result is read back and compared:** _because_ the user's own notes are at stake, and a file can lose something without a word. A setting per note just set may differ by 1/127.
- **D24 No manual test:** _because_ the intent promises neither hearing nor judging. The conversation is checked as in 048/D16.
- **D25 "Take that back" uses the kept original:** _because_ it also works after other changes.
- **D27 Switching off only Pan or only Level puts it to neutral:** _because_ both share one switch.
- **D28 What does not come back into an empty slot is named** (colour, launch settings): _because_ the file holds events only.
- **D29 Two notes with the same start and pitch are changed together:** _because_ nothing tells them apart.
- **D30 The raw events of the project file are changed, what the tool does not know is passed on:** _because_ rebuilding from its own model would lose it.
- **D32 Originals lie in the user's data folder, one file each, thinned out only after a change that arrived:** _because_ they can be the only copy.
- **D35 No new tool for reading:** `get_material` shows more for one clip.
- **D36 The MCP tool requires the mark of the read state, the command line does not:** _because_ who types a command has read nothing to compare with.

## Without the Undo history (2026-12-30)

- **D37 E4 (one Undo) is dropped, taking back means telling the assistant** (user): _because_ the way with Undo was too much of a hack; the loop set after the load is a step of its own.
- **D38 Before bringing back, the clip is compared with the state the tool left.** Different: only after the user agrees (user): _because_ later work must not simply be overwritten.
- **D39 Between copy and load the script compares only clip name and number of events** (user accepted the gap): _because_ it needs no Undo history. Stricter than "number of notes" in E6.
- **D40 A result that is not as intended stays and is reported:** _because_ the tool cannot tell a wrong load from something the user played right after it.
- **D41 After every load start, end and loop are set:** _because_ the load sets the loop length itself; one way for every change.
- **D43 "Take that back" again goes one step further back, forward only by naming a state:** _because_ otherwise it would go to and fro. Originals and states taken back count apart, three each.
- **D44 No copy after the load: the intended state is noted as "not checked":** _because_ otherwise the next "take that back" would claim the user had changed the clip.
- **D45 Bringing back into an empty slot cannot be taken back with the tool, and the answer says so:** _because_ the tool deletes no clips here.

- **D46 Switching the loop on or off is left out and refused with the reason** (user, 2026-12-31): _because_ neither the Lua API nor the file can do it, and pressing the button over the screen would be a hack.

## Device test

MPC Live III, firmware 3.11.0.12, 2026-12-30, trial script at tag `archive/049-change-notes-in-clips`.

- A clip loaded from its own events arrives whole (automation made by script, ratchet, probability, mute, settings per note), also into an empty slot; drum, keygroup, plugin, MIDI, CV.
- Settings per note 2 to 15 are stored in steps of 1/127. Pan and Level share one switch, the Level flag decides for both.
- Loading ignores `length`, sets the loop length to the last note rounded up to a bar, keeps loop start, clip start and end. A new clip gets the default end.
- `SetClipLoopEnd(x)` sets the loop **length**; `SetClipLoopStart` moves the loop and keeps the length.
- Screen values: tuning 0 to 1 is -120 to +120, pan 50L to 50R, level 0 to 100 %, the others 0 to 127.
- **Loop on/off** (2026-12-31): the Lua API has no function for it, a `loop` field in the file is ignored. An existing clip keeps its loop off after a load (the loop length still changes); a new clip from a file has it on.
- **CV of type Drum** (2026-12-31): a changed clip arrives unchanged in the copy.
- **Recorded events** (2026-12-31): a drum clip of Berlin-28 (11 468 events, 11 116 automation not marked `invented`) and a clip of Berlin-32 with program automation, loaded from their own events, are identical in the copy.
- **Not checked:** whether settings are heard, loading while playing, other time signatures, a knob movement recorded during the test (recorded events of samples only).

## Single notes (user, 2027-01-01)

- **D47 Setting or deleting single notes goes over SysEx** (`CreateNoteEvent`, `DeleteEvent`), everything bigger as a pattern over SSH; changes D2. Open: a new note
  comes with two automation points (parameters 132, 133), and deleting needs the exact values of the note.
