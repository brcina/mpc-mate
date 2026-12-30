# 065 E2e screenshot

**Area:** both · **Version:** v2 · **Depends on:** 038 · **Design:** –

## Goal

`npm run e2e` sees, operates and hears the MPC, so the user no longer has to look, tap and listen for a check. What for: [intent.md](intent.md).

## Research

Tried on the device (2026-12-30, MPC Live III, firmware 3.11.0.12); details in [research.md](research.md).

- **E1** Yes: picture after 1.1 to 1.4 s, readable down to half the size.
- **E2** Yes: tapping, typing (lower case) and dragging a fader. Changing the screen works by script.
- **E3** Yes, with a clip launched by script. Notes over USB MIDI stayed silent.
- **E4** Yes, except after a crash of the app; then the journal and the minidump.
- **E5** Yes: the switches of the MPC can be read over SSH, also "Allow Remote Control", which the protocol does not show.
- **E7** Yes for reading and for the functions tried so far.
- **E8** Yes: 1303 of 1308 functions and all 89 properties exist, 241 were read or called without an error in 13 s.

## Open questions

None that hold this spec back. Unknown: why notes over USB MIDI are silent, and whether the volume knob of the MPC changes the recorded level.

## Requirements

Decisions, with reasons: [decisions.md](decisions.md), D1 to D10.

**Before the run (E5).** After the look of today (the MPC answers, is not playing or recording, no dialog) and before the safety copy, the test checks
that it can see, operate and hear. If not, it writes nothing to the MPC and names the reason and what to do:

| Reason                                                                         | How the test knows                         |
| ------------------------------------------------------------------------------ | ------------------------------------------ |
| No password on the laptop                                                      | before connecting                          |
| Enable Enhancements, Remote Screen, Allow Remote Control or Share Audio is off | settings file of the MPC, read over SSH    |
| Wrong password                                                                 | the MPC refuses the login                  |
| Port closed although Remote Screen is on, or the connection breaks off         | connection                                 |
| No still picture, or no sound data, within the time limit                      | a first picture and a first block of sound |

The password comes from the environment variable `MPC_SCREEN_PASSWORD`, otherwise from `.env` in the repo (`MPC_SCREEN_PASSWORD=…`, or only the
value as today). Spaces around it are dropped. It appears in no output and in no error message.

**Seeing (E1).** A check names a screen and an area. The test opens the screen by script, waits until the picture is still, cuts the area out and saves it as PNG
at half size. Areas have names in one map in the test. The report names each picture with the question it has to answer; the assistant reads
it and judges. The exit code says nothing about pictures: the report counts them as "to be looked at", never as passed.

**Waiting for a still picture** has a limit. When something keeps moving (a blinking cursor), the picture is taken at the limit and the report says so.

**Operating (E2).** A check can tap, drag and type (letters in lower case, digits, space, Enter, Esc, Backspace) on the areas of the map. Before each input the
test makes sure that the test project is open and the expected screen is shown. Otherwise it sends nothing and the check fails.

**Hearing (E3).** A check launches a clip by script, records the main output and gets: sound or silence, the highest level in dBFS, start and end in seconds
from the launch, and whether the recording has gaps. Below -60 dBFS counts as silence. A recording with gaps is not evaluated, the check fails with that
reason. Afterwards playback is stopped, also when the check fails.

**Picture of a failure (E4).** When a check fails, the test takes a full picture before it does anything else. It lies next to the project file of the
failed group, and the report names it. The same when the run ends early and the MPC still answers. If no picture can be taken, the report says why.

**After a crash (E4).** If the process of the app has changed or gone, the run ends and the test fetches: the last call it made, the journal from the start of
the run, and the minidump written since then. The report names these files and the switches that were on before the run and are off now. If the journal or
the minidump cannot be fetched, the report says so. Nothing is switched on by the test.

**Script interface (E7).** A check names a function or property of the interface with its arguments and gets the value, without a new command in the script of
the test. One list in the repo names what may be called, each entry with the allowed values of an index and whether it changes something. Everything
else is refused, by the script itself. What changes something is refused unless the test project is open. Of
`mpc.project`, `mpc.filesystem` and `mpc.exporter` nothing that writes is on the list.

**Pass over the interface (E8).** A group of its own looks up every function and property of `docs/lua-api/sdk.json` and calls those on the list that only read. It
compares with the result kept in the repo and names what is gone, what is new and what now gives an error. Gone or an error is a failure; new is only named. Values
are not compared, they depend on the project. The kept result is renewed only on purpose, with an option of the command, never by a normal run.

**Pictures, recordings and error reports stay on the laptop**, in the ignored folder of the test, which each run empties at its start. They can hold song
names, the password (Preferences) and memory of the app, and are never committed.

**Non-goals**

- Which pitch was played; whether something looks or sounds good (intent).
- Looking at the screen outside the test (intent).
- Comparing pictures by pixel.
- Finding functions that `sdk.json` does not name.
- Trying new functions on the device in a normal run: that happens when a spec needs one.
- Switching the enhancements on, or changing any other setting of the MPC.
- Capital letters and punctuation by key.

**Output**, added to the report of 038 (example):

```text
Screen     ok
Sound      ok
Interface  FAILED: gone since the last kept result: mpc.example.GetThing

To be looked at: 2 pictures
  build/e2e/screen-track-name.png    Is the third track called "Lead"?
  build/e2e/screen-fader.png         Is the fader of "Lead 2" clearly lower than that of "Lead"?
Picture of the failure: build/e2e/interface-failure.png
```

## Acceptance criteria

"Made-up MPC" is a test in `npm test` against a server that speaks the protocol; it is used where the real MPC would have to be set up by hand or crashed.

Before the run:

- [ ] With everything switched on the run starts, and the groups of 038 still pass (E5) · e2e: whole run, exit code 0.
- [ ] A wrong password ends the run before the safety copy, with this reason; no new folder in `mpc-mate-safety`, no test script on the MPC (E5) · e2e: start with a wrong
      `MPC_SCREEN_PASSWORD`, look over SSH.
- [ ] Each other reason of the table gives its own message and nothing is written (E5) · made-up MPC and settings files: the switches would have to be turned by hand.
- [ ] The password is in no output, also after an error (E5) · made-up MPC: search the output of all cases above; e2e: search the output of the run.

Seeing and operating (group Screen):

- [ ] The picture of the Track Mixer shows the four tracks of the test project, readable at half size (E1) · e2e: open the screen by script, picture, the assistant reads the names.
- [ ] A named area is cut out at the right place (E1) · e2e: the picture of the strip `Lead 2` shows only this track; made-up MPC: size and pixels of a known picture.
- [ ] A tap works (E2) · e2e: tap the menu button in Main Mode, `CurrentPopup` reads `Mode Select`; tap back, it reads `No Popup`.
- [ ] A drag works (E2) · e2e: drag the fader of `Lead 2` down, the volume read by script is lower than before, the other tracks are unchanged.
- [ ] Typing works (E2) · e2e: rename a track by tap and keys, the script reads the new name.
- [ ] Without the test project open, or with another screen than expected, nothing is sent and the check fails (E2) · made-up MPC: no input arrives; e2e: expect the
      Track Mixer while Main Mode is open.
- [ ] A picture that never gets still is taken at the limit, and the report says so (E1) · made-up MPC.

Hearing (group Sound):

- [ ] Before the launch there is silence; while a clip of the test plays there is sound with level and start; after the stop comes an end (E3) · e2e: write a clip on `Lead`, launch
      it, stop it.
- [ ] Two clips that start at beat 1 and at beat 3 give starts that are two beats apart, within 50 ms (E3) · e2e, tempo of the test project.
- [ ] A clip with low velocity on `DrmSynth` is quieter than the same with high velocity (E3) · e2e.
- [ ] Level, start, end and gaps are right for a made-up signal (E3) · `npm test`.
- [ ] After a failed check nothing plays any more (E3) · e2e during the build: a check broken on purpose, then the state of the MPC.

Failures:

- [ ] A failed check leaves a full picture, taken before the project is saved or loaded, and the report names it (E4) · e2e during the build: a check broken on purpose.
- [ ] After a crash the report names the last call, journal, minidump and the switches that went off (E4) · made-up MPC with a changed process, files and settings: a real
      crash would make the user switch everything on again.
- [ ] If picture, journal or minidump cannot be had, the report says so and the rest of the report is complete (E4) · made-up MPC.

Script interface (group Interface):

- [ ] A check reads a value and launches a clip through the general call, without a command of its own in the script (E7) · e2e: group Sound does it.
- [ ] A function that is not on the list, and an index outside the allowed values, are refused by the script; `mpc.force.pads.IsPressed(0)` is never called (E7) · tests of the
      script against the made-up `mpc` in `test/lua`; e2e: a function not on the list is refused.
- [ ] A changing function is refused when another project is open (E7) · tests of the script.
- [ ] No writing function of `mpc.project`, `mpc.filesystem` or `mpc.exporter` is on the list (E7) · `npm test`.
- [ ] The pass finds all names of the kept result and no error (E8) · e2e.
- [ ] The pass changes nothing (E8) · e2e: clips and tracks in the project file are the same before and after, and the undo list has not grown.
- [ ] Gone, new and failing entries are each named; gone and failing make the group fail (E8) · `npm test`; e2e during the build: one entry changed in the kept result.
- [ ] A normal run does not change the kept result (E8) · e2e: `git status` is clean after the run.

As a whole:

- [ ] Each new group has failed at least once against something broken on purpose (as in 038) · during the build, noted in "Outcome".
- [ ] `docs/process/build.md` says how a spec adds a check with a picture or sound, who reads the pictures, and no longer "Not built yet"; the entry "Screenshots for the new workflow"
      is gone from `BACKLOG.md` · read.

## Outcome

_After the build: for each expectation the proof or "not verified", findings, deviations._
