# 040 Research: open questions about the Lua API

**Area:** device · **Version:** v2 · **Depends on:** 037 · **Design:** –

## Goal

Settle the open questions about the Lua API that a follow-up waits for, in one device session instead of one each. Idea
of the user (2026-12-25), from the question what `GetSampleMetadata` returns.

**Answered when** every open question below has a result from the device, or it is clear why there is none.

## Questions

A question gets in only when a feature, a follow-up or the user waits for the answer. Checked against the SDK and our own
specs on 2026-12-25; the numbers stay, answered ones are listed below.

Reading only, in the next device session (not done with the test of 041, 2026-12-26):

- **Q1 Sample key live.** Which fields does `mpc.samples.GetSampleMetadata(name)` return, is the key among them, is it the
  same as in the project file, and does it change at once when the key is changed on the device? The user wants to know
  whether `state` could give it without a copy and without Wi-Fi (2026-12-25). At most the key per **sample**: no known
  function says which sample lies on which pad, or gives the tune; the last copy could fill in the pads.
- **Q2 Reading a file.** Does `mpc.filesystem.Read(path)` really drop spaces, tabs and line breaks, as the SDK says, and how
  long does it take for 500 KB? ([Overview with less SSH](../047-reading-undisturbed/requirements.md#overview-of-the-open-project-with-less-ssh-or-none))
- **Q4 Undo steps.** Does `mpc.commandManager.NumCommands()` count changes of mixer, plugin knob, pad settings, tempo and
  names, and has the list a limit? The script only reads; the user makes the changes by hand, in a test project. Clip steps
  are known ([008](../008-write-notes/requirements.md), [033](../033-copy-without-samples/requirements.md)).
  ([Save a copy only when something changed](../047-reading-undisturbed/requirements.md#save-a-copy-only-when-something-changed))

Changes the project, only in a throwaway project and with a separate yes of the user, **asked last in the session** (a
file of another type might replace the open project or crash the MPC, not checked). Parked from 2026-12-25 to 2026-12-29:
then nothing waited for it, now [049](../049-change-notes-in-clips/intent.md) does.

- **Q6** Does `project.Load` take a `.mpcpattern` or a `.mid`? The SDK describes loading them by the file browser only.
  ([Follow-up](../049-change-notes-in-clips/requirements.md#sdk-does-projectload-take-mpcpattern-or-mid))

For [045](../045-tidy-clips-and-scenes/requirements.md) (2026-12-29), these change the project, only in a throwaway project and with a
separate yes of the user:

- **Q7 Name of a scene.** Does `CopyRow` take the name of the row along, and which name does a row get by `InsertRows` and
  `InsertRowAndCapture`? Is there a way to a new name (e.g. from the name of a clip)?
- **Q7b Writing the name directly** (idea of the user, 2026-12-29). `sceneProperties[row].Name.value = "…"`: the SDK says that setting a
  const property is an error. Is it so on the device, and does the entry have a `SetName`, unlike the documentation?
- **Q8 Undo.** How many undo steps are `SetClipName` and `DeleteRow`, and does undo bring back everything, the name of the
  scene included?

- **Q9 Row Settings by script** (idea of the user, 2026-12-29). Does `SelectRow` plus `RequestModeChange("Row Settings")` open the
  window for the selected row? What does `GetButtons()` list there, and with the virtual keyboard open: are the keys buttons for
  `PushButton`, or only positions for `mpc.tui`? Does the new name arrive in `sceneProperties[row].Name`? The first two only
  look and change nothing; tapping a name does.

For [049](../049-change-notes-in-clips/intent.md) (2026-12-29), changes the project, only in a throwaway project and with a separate yes of
the user:

- **Q10 Editing the copy of a clip.** Does `CopyClip` take automation, ratchets and modifiers along? And can a note the script did not make be
  deleted or changed: if `CreateNoteEvent` makes the same note at the same place, is the old note replaced, or are there two
  (`GetSize()`)? Does `DeleteEvent` or `SetNoteVelocity` with the string it returned then act on the old note? Does a string made in
  another clip work as well? Guess: possible, as the clip bridge removes notes by their content; not tried.

For [050](../050-write-automation/intent.md) (2026-12-29), under the same conditions:

- **Q11 Automation.** Do `CreateTrackAutomationEvent`, `CreateProgramAutomationEvent` and `CreateInstrumentAutomationEvent` insert the point
  into the selected clip, or only return it? Which `paramIndex` and `paramName` belong to volume, filter and a knob of a plugin: does a movement
  recorded by hand show them in the saved file? Is it heard, shown on the screen, and one undo step?
- **Q12 Knobs and presets** (for [055](../055-plugin-database/requirements.md) and 053). Do `TargetName` and `ValueString` of the Q-Links name the
  knobs of a plugin? Which number in the plugin state changes when one knob is turned? Do `GetPluginPresetNamePreview` and
  `NextPluginPreset` work?

Answered without the device (2026-12-25):

- **Q3** `project.BPM` is the tempo of the sequencer, `currentSequence.GetBPM()` that of the current sequence (SDK, API
  reference; not measured).
- **Q5** `DeleteClip` works and is one undo step (008, device check 2026-12-20). When it may delete is a decision.

## Trial

- A script of its own, not part of `mpcmate.lua`, under the local tag `archive/040-lua-api-probe`; the probe of
  [006](../006-probe-exporter-save/tools/README.md) is the template. Removed after the session.
- It logs each question before the call, so that a crash names its cause (`pcall` does not catch one).
- The output is saved off the device right away.

## Outcome

Raw output of the device sessions: [scenes and undo (Q7 to Q9)](output-scenes.txt), [the other questions](output-api.txt).

_After the session: answers with date and firmware. They also go into `docs/lua-api/notes.json` and the follow-ups._

**Q7, Q7b, Q8, Q9 on 2026-12-29**, MPC Live III, firmware 3.11.0.12, a new, unsaved project, a script of its own next to
`mpcmate.lua`, removed afterwards.

**Next session** (user, 2026-12-29): done the same day, below.

- **Q7:** yes, `CopyRow` takes the name along, unchanged (`Test` twice). `InsertRows` gives a row without a name, shown as its
  number. `InsertRowAndCapture` not tried. No way to a new name was found.
- **Q7b:** no. `Name.value = "…"` fails with `cannot write to a readonly property`, there is no `SetName`, and `Name = "…"` changes only the
  table of the script.
- **Q8:** `SetClipName`, `CopyRow`, `InsertRows` and `DeleteRow` are one undo step each. Undo of `DeleteRow` brings the clip and the name
  back; if another scene has the same name, the scene comes back as `Test-1`. Tried with one empty clip; notes and row settings not.
- **Q9:** `RequestModeChange("Row Settings")` opens the window. `GetButtons()` is empty there, so only taps at fixed positions would be
  left. Not looked at: the virtual keyboard, and whether the window belongs to the selected row. Not pursued (045/D1).

**Q1, Q2, Q4, Q6, Q10, Q11, Q12 on 2026-12-29**, MPC Live III, firmware 3.11.0.12, a new, unsaved project from the user's
template, a script of its own next to `mpcmate.lua`. Results read from the journal and from copies saved with
`project.Save` to `/tmp`.

- **Q1:** `GetSampleMetadata(name)` returns a table with `_name`, `_key`, `_rootnote`, `_tune`, `_tempo`, `_samples`,
  `_channels`, `_bitdepth`, `_sourcebitdepth`, `_loadmethod`. Key and root note equal the project file (16 samples). A
  root note changed by hand is returned at once, without saving. Changing the key itself was not tried. Which pad a sample
  lies on is not in it. `GetSampleNames()` returns a list (`#` works).
- **Q2:** no. `mpc.filesystem` holds only `Help`, which returns nothing; there is no `Read`, unlike the SDK. A script
  has no `os` library.
- **Q4:** yes. Mixer volume, tempo, track name, a plugin knob and a pad setting are one undo step each; one movement is one
  step, two turns of the same knob are two. No limit seen up to 315 steps. The count includes undone steps.
- **Q10:** `CopyClip` takes notes, ratchets and automation along. Modifiers not tried (the lane "Pad Tune" is stored as
  pad automation). `CreateNoteEvent` of a note that is there adds a second one. `DeleteEvent` and `SetNoteVelocity` act on a
  note made by hand if the string was made with the same note, time, velocity, length and ratchet, also in another clip; of
  two equal notes one per call. Each is one undo step. A note made by a script comes with two track automation points
  (parameters 132, 133, value 0.5). In one case a new note removed those of a note at the same place, and undo did not bring
  them back.
- **Q11:** the three `Create…AutomationEvent` functions insert the point into the selected clip; the first point of a
  parameter adds a second one at the start. `paramName` is not stored. The same parameter at the same time replaces the
  value. Heard, shown in the grid and on the fader. A new point is one undo step. **Undo of a replaced value removes the
  point instead of bringing the old value back.** Numbers: track volume 7 (program automation), pad tune 513, pad filter
  cutoff presumably 514, one DrumSynth knob 4207. In the file the instrument index of pad A01 (note 37) is 36.
- **Q12:** `qlinks[i].TargetName.value` and `ValueString.value` name the knobs of the plugin page shown. One turned knob
  changes one 4-byte float in the decoded plugin state, equal to the raw Q-Link value.
  `GetPluginPresetNamePreview(index)` returns preset names without loading them, `NextPluginPreset` loads the next, undo
  brings the old one back.
- **Q6:** yes. `project.Load` of a `.mpcpattern` or a `.mid` returns `true` without a dialog and replaces **all** events of
  the selected clip, automation included. `.mpcpattern`: the loop end becomes the pattern length, one undo step brings
  everything back. `.mid`: the loop end changes too, `Undo()` does **nothing** (tried twice). The Undo button does nothing either (user,
  2026-12-29). An empty slot and `.xtk` not tried.

**Not tried:** changing the key of a sample (Q1), modifiers on a copied clip (Q10), `.xtk` and loading into an empty slot (Q6),
`InsertRowAndCapture` (Q7), the virtual keyboard of Row Settings (Q9), and whether automation numbers follow the order of the
values in the plugin state (Q11, Q12).

**Left:** the probe folder and `/tmp/mpcprobe` were removed and the app restarted (2026-12-29); only `mpc-mate` is loaded. The
scripts to start a probe are in [tools/](tools/README.md).
