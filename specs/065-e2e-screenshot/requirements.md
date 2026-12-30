# 065 E2e screenshot

**Area:** both · **Version:** v2 · **Depends on:** 038 · **Design:** [design.md](design.md)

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

Second round (2026-12-30, same device, after the requirements review; "Second round" in [research.md](research.md)): start of a clip, two notes in one
recording, velocity, what a pass leaves in the project file, when the MPC writes its switches, closing menus.

## Open questions

None that hold this spec back. Unknown:

- why notes over USB MIDI are silent, and why `DrmSynth` is silent with C1;
- whether the volume knob of the MPC changes the recorded level (only the user can turn it). Until then the message for silence names it;
- why a single tap once had no effect (16 of 16 arrived afterwards). A tap without effect fails its check.

## Requirements

Decisions, with reasons: [decisions.md](decisions.md), D1 to D22.

**Before the run (E5).** Before the safety copy the test checks that it can see, operate and hear. If not, it writes nothing to the MPC and names the
reason and what to do. The order matters: without the enhancements no script answers, and the look of today would blame the USB cable (D11).

1. The password is there.
2. The switches are on.
3. The look of today: the MPC answers, is not playing or recording, no dialog.
4. A first picture and a first block of sound.

| Reason                                                                                                        | How the test knows                         |
| ------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| No password on the laptop                                                                                     | before connecting                          |
| Enable Enhancements, Unverified Controller Scripts, Remote Screen, Allow Remote Control or Share Audio is off | settings file of the MPC, read over SSH    |
| Login refused: wrong password, or the MPC still blocks new attempts after a wrong one (up to 30 s)            | the MPC refuses the login                  |
| Another viewer is connected (the MPC allows one)                                                              | the MPC says `server full`                 |
| Port closed although Remote Screen is on, or the connection breaks off                                        | connection                                 |
| No picture, or no sound data, within the time limit                                                           | a first picture and a first block of sound |

All switches that are off are named at once. The message for a refused login names both causes, as the test cannot tell them apart.

The password comes from the environment variable `MPC_SCREEN_PASSWORD`, otherwise from `.env` in the repo (`MPC_SCREEN_PASSWORD=…`, or only the
value as today). In a worktree without a `.env` the one of the main working folder counts. Spaces around it are dropped. It appears in no output and in no
error message. A password is always required, also if the MPC has none set.

**Connection to the screen.** It is open only while it is needed: for the check before the run, for the groups Screen and Sound, for closing a menu after a check
and for the picture of a failure. So the times of `ping` and `state` stay comparable with earlier runs (D18). If it breaks off in the middle of a group, this group fails with that reason
and the run goes on.

**Seeing (E1).** A check names a screen and an area. The test opens the screen by script, waits until the picture is still, cuts the area out and saves it as PNG
at half size. Areas have names in one map in the test. The report names each picture with the question it has to answer; the assistant reads
it and judges. The exit code says nothing about pictures: the report counts them as "to be looked at", never as passed.

**Waiting for a still picture** has a limit. When something keeps moving (a blinking cursor), the picture is taken at the limit and the report says so.

**Operating (E2).** A check can tap, drag and type (letters in lower case, digits, space, Enter, Esc, Backspace) on the areas of the map. Before each input the
test makes sure that the test project is open and the expected screen is shown, menu or dialog included, as far as the script interface names it. Otherwise it
sends nothing and the check fails. The on-screen keyboard has no name there: before typing, the picture has to have changed in the area of the keyboard
after the tap on the field, otherwise no key is sent.

**The test project is recognised** by four normal tracks, at least three of them with their known names (changes 038: all four), and as before by the path the MPC names as
open. So a check may rename one track, and the project can still be saved and loaded (D12).

**After every check**, also a failed one, in this order: the picture of a failure, stop the playback, close what the test has opened (each menu of the map names the area that
closes it), then save. The next group runs. If a menu or dialog stays open, the run ends as today (038/D8).

**While something plays or a menu is open**, the script of the test reads the state (screen, menu, playing) and stops the playback, nothing else. Everything that concerns the
project stays refused as today.

**Hearing (E3).** A check launches a clip by script, records the main output and gets: sound or silence, the highest level in dBFS, the starts of sounds and the
end, in seconds of the recording, and whether the recording has gaps. A start is also a new note into the fading of the one before. The time from the launch to the
first start holds the way of the call over USB, so it is only good to 0.5 s; between two starts in one recording the test measures to 50 ms. Below -60 dBFS counts as
silence. If sound was expected, the message says "silent; is the volume of the MPC turned up?". A recording with gaps is not evaluated, the check fails with
that reason.

**One track per group** plays: a stopped clip of another track starts again with the next launch (D14).

**Picture of a failure (E4).** When a check fails, the test takes a full picture before it does anything else. It lies next to the project file of the
failed group, and the report names it. The same when the run ends early and the MPC still answers. If no picture can be taken, the report says why.

**After a crash (E4).** If the process of the app has changed or gone, the run ends and the test fetches: the last call it made, the journal from the start of
the run, and the minidump written since then (`pending` or `completed`). The report names these files and every enhancement that was on before the run and is off now, not
only those of the table. If the journal or the minidump cannot be fetched, the report says so. Nothing is switched on by the test.

**Script interface (E7).** A check names a function or property of the interface with its arguments and gets the value, without a new command in the script of
the test. One list in the repo names what may be called, each entry with the allowed values, whether it changes something, and where it was proven (file or
date). Allowed is a value that was tried, or a range whose two ends were tried and which exists in the test project. Everything else is refused, by the
script itself.

What changes something may be on the list only if it concerns nothing but the open project, the view or the playback, and is refused unless the test project is open. Today:
`mpc.engineMode.RequestModeChange`, `mpc.clipMatrix.TriggerClip`, `mpc.clipMatrix.StopAllClips`, `mpc.sequencer.Stop`. A test holds these names on its own, so another
one does not get in unnoticed. Settings, files, dialogs, the save button and quitting are never on it.

**Pass over the interface (E8).** A group of its own looks up every function and property of `docs/lua-api/sdk.json` and calls those on the list that only read. It
compares with the result kept in the repo and names what is gone, what is new and what now gives an error. Gone or an error is a failure; new is only named. Values
are not compared, they depend on the project. Functions of the SDK that the firmware does not have (5 on 3.11.0.12) stand in the kept result as missing; the report gives their
number. The kept result is renewed only on purpose, with an option of the command, never by a normal run.

**Pictures, recordings and error reports stay on the laptop**, in the ignored folder of the test, which each run empties at its start. They can hold song
names, the password (Preferences) and memory of the app, and are never committed.

**Non-goals**

- Which pitch was played; whether something looks or sounds good (intent).
- Looking at the screen outside the test (intent).
- Comparing pictures by pixel as a check; to notice that something on the screen moves or has changed, the test may.
- Finding functions that `sdk.json` does not name.
- Trying new functions on the device in a normal run: that happens when a spec needs one.
- Switching the enhancements on, or changing any other setting of the MPC.
- Capital letters and punctuation by key.

**Output**, added to the report of 038 (example):

```text
ok      Screen
ok      Sound
FAILED  Interface: gone since the kept result: mpc.example.GetThing (project file: build/e2e/interface.xpj)

To be looked at: 2 pictures
  build/e2e/screen-strips.png        Is the third track called "Lead"?
  build/e2e/screen-fader.png         Is the fader of "Lead 2" clearly lower than that of "Lead"?
Picture of the failure: build/e2e/interface-failure.png
```

## Acceptance criteria

"Made-up MPC" is a test in `npm test` against a server that speaks the protocol; it is used where the real MPC would have to be set up by hand or crashed.

Before the run:

- [ ] With everything switched on the run starts, and the groups of 038 still pass (E5) · e2e: whole run, exit code 0.
- [x] A wrong password ends the run before the safety copy, with this reason (E5) · e2e: start with a wrong `MPC_SCREEN_PASSWORD`; names and times in
      `mpc-mate-safety`, `mpc-mate-e2e/own-copy` and of the working copy in `/nvme/mpc-mate` are the same before and after, no test script on the MPC. Then wait 30 s.
- [x] With Enable Enhancements or Unverified Controller Scripts off, the message names the switch and not the USB cable (E5) · made-up MPC whose script does not answer then.
- [x] Without a `.env` in a worktree the password of the main working folder is used (E5) · `npm test`.
- [x] Each other reason of the table gives its own message and nothing is written (E5) · made-up MPC and settings files: the switches would have to be turned by hand.
- [x] The password is in no output, also after an error (E5) · made-up MPC: search the output of all cases above; e2e: search the output of the run.

Seeing and operating (group Screen):

- [x] The picture of the Track Mixer shows the four tracks of the test project, readable at half size (E1) · e2e: open the screen by script, picture, the assistant reads the names.
- [x] A named area is cut out at the right place (E1) · e2e: the picture of the strip `Lead 2` shows only this track; made-up MPC: size and pixels of a known picture.
- [x] A tap works (E2) · e2e: tap the menu button in Main Mode, `CurrentPopup` reads `Mode Select`; tap back, it reads `No Popup`.
- [x] A drag works (E2) · e2e: drag the fader of `Lead 2` down, the volume read by script is lower than before, the other tracks are unchanged.
- [x] Typing works (E2) · e2e: rename a track by tap and keys, the script reads the new name; afterwards the project is saved and the next group runs.
- [x] If the on-screen keyboard does not open, no key is sent and the check fails (E2) · made-up MPC.
- [x] A check that fails with a menu open does not stop the run: the menu is closed, the next group runs (E2, E4) · e2e during the build: a check broken on purpose
      while `Mode Select` is open.
- [x] A connection that breaks off in the middle of a group fails this group only (E5) · made-up MPC.
- [x] Without the test project open, or with another screen than expected, nothing is sent and the check fails (E2) · made-up MPC: no input arrives; e2e: expect the
      Track Mixer while Main Mode is open.
- [x] A picture that never gets still is taken at the limit, and the report says so (E1) · made-up MPC.

Hearing (group Sound):

- [x] Before the launch there is silence; while a clip of the test plays there is sound with level, and a start at most 0.5 s after the launch; after the stop comes an end (E3) ·
      e2e: write a clip on `Lead`, launch it, stop it.
- [x] Two notes of one clip, on beat 1 and beat 3, give two starts in one recording that are two beats apart, within 50 ms (E3) · e2e on `Lead`, tempo of the test project.
- [x] A clip on `Lead` with velocity 20 is at least 6 dB quieter than the same with 120 (E3) · e2e; measured: 18 to 22 dB.
- [x] Level, starts, end and gaps are right for a made-up signal, also for a second note into the fading of the first (E3) · `npm test`.
- [x] Silence where sound was expected fails with the hint at the volume (E3) · `npm test`.
- [x] After a failed check nothing plays any more (E3) · e2e during the build: a check broken on purpose, then the state of the MPC.

Failures:

- [x] A failed check leaves a full picture, taken before the project is saved or loaded, and the report names it (E4) · e2e during the build: a check broken on purpose.
- [x] After a crash the report names the last call, journal, minidump and the switches that went off (E4) · made-up MPC with a changed process, files and settings: a real
      crash would make the user switch everything on again.
- [x] If picture, journal or minidump cannot be had, the report says so and the rest of the report is complete (E4) · made-up MPC.

Script interface (group Interface):

- [x] A check reads a value and launches a clip through the general call, without a command of its own in the script (E7) · e2e: group Sound does it.
- [x] A function that is not on the list, and an index outside the allowed values, are refused by the script; `mpc.force.pads.IsPressed(0)` is never called (E7) · tests of the
      script against the made-up `mpc` in `test/lua`; e2e: a function not on the list is refused.
- [x] A changing function is refused when another project is open (E7) · tests of the script.
- [x] The changing entries of the list are exactly those named above, and every entry says where it was proven (E7) · `npm test`.
- [x] While something plays or a menu is open, the state can be read and the playback stopped; saving, loading and other calls are refused (E7) · tests of the script.
- [x] The pass finds all names of the kept result and no error (E8) · e2e.
- [x] The pass changes nothing (E8) · e2e: the project saved before and after is the same byte for byte, and so is the checksum of the settings file of the MPC.
- [x] Gone, new and failing entries are each named; gone and failing make the group fail (E8) · `npm test`; e2e during the build: one entry changed in the kept result.
- [x] A normal run does not change the kept result (E8) · e2e: `git status` is clean after the run.

As a whole:

- [x] Each new group has failed at least once against something broken on purpose (as in 038) · during the build, noted in "Outcome".
- [x] `docs/process/build.md` says how a spec adds a check with a picture or sound, that before the pull request the assistant answers the question of every picture in
      "Outcome" (yes or no, date) and that a "no" counts like a failed check, and no longer "Not built yet" (E1); the entry "Screenshots for the new workflow"
      is gone from `BACKLOG.md` · read.

## Outcome

_After the build: for each expectation the proof or "not verified", findings, deviations._

Part 3, on the MPC (2026-12-30, `npm run e2e`):

- Group Screen passes. Pictures: four tracks readable, yes; only the strip of `Lead 2`, yes; fader of `Lead 2` clearly lower than that of `Lead`, yes (-7.02 to -13.2 dB).
- Broken on purpose (another menu expected while `Mode Select` is open): the group failed with both menus named, the picture showed `Mode Select`, the menu was closed and the next group ran.
- Finding, fixed: the client sent no `KeyUp`, so the MPC held every key and dropped the next press of it (`e2e 65` became `e2 65`). The made-up MPC does the same now.
- Seen once each and not explained: a tap on the menu button right after the start of the group had no effect (as one tap in the research); in another run the first write of group Write got no answer in time.

Part 4, on the MPC (2026-12-30, `npm run e2e`):

- Group Sound passed in both normal runs: silence before the launch, a start within 0.5 s, an end after `stop`, two notes two beats apart, velocity 20 at least 6 dB quieter than 120.
- Broken on purpose (silence expected while the clip plays): the group failed before its `stop`; the script said `playing=yes` before the tidying and `playing=no` after it.
- Deviation from the design, only in the code: a recording that sounds from its first block has a start at 0, so that "no silence before the launch" is seen.
- Seen again in one of the runs of the group Screen: the tap on the menu button right after the start of the group had no effect (`Main Mode`, no menu). The other unexplained case (first write of group Write) did not show.

Part 5, on the MPC (2026-12-30, `npm run e2e`):

- `journalctl` on the MPC knows cursors, as the design says.
- `interface.json` was made with `--renew-interface` on firmware 3.11.0.12: 1392 names there, 5 missing. The normal run after it passed all eight groups, left the file and `git status` as they were.
- Broken on purpose (one more name in `there`): the group Interface failed with `gone since the kept result: mpc.example.GetThing`, with a picture of the failure.
- After a crash: only against the made-up MPC, as the criterion says.
- Seen again in the run with `--renew-interface`: the write of 256 notes in group Write got no answer in time. The journal shows that the script wrote the clip and answered 0.5 s after it took the request, but it took it about 2 s after the answer to the write before; `answerSeconds` is 2. The next two runs took 1.5 s and 1.2 s for this write. The tap without effect did not show.

Part 6, whole run on the MPC (2026-12-30, `node tools/e2e/whole.ts`, after the review fixes). One whole run is enough instead of two (user). **It did not pass**, so the first
criterion under "Before the run" stays open and task 6 is not ticked.

- Last run: seven of eight groups passed, group Screen failed: the first tap on the menu button had no effect (`Main Mode`, no menu; the picture shows the button where
  the tap goes). It failed like this in two of the four full runs of this part and was seen before (parts 3 and 4). Cause not found, not fixed. Both failed runs tapped
  about 2 s after the screen was connected; whether that matters was not tried.
- Proven in this run: a wrong password ends the run before the safety copy and writes nothing; the password is in neither output.
- Not reached, because `whole.ts` stops at the exit code: size of the three pictures and unchanged `git status`. The pictures were not looked at again (part 3 has the answers).
- Group Sound, found and fixed: the stop works at once (level from -29 to -48 dBFS within 0.1 s in the recording looked at), but the quiet rest of the sound stays above
  -60 dBFS for up to 0.87 s. The limit of 0.5 s from the AI review was too tight; now 1.2 s. Without a stop the clip repeats and the recording has no end. Passed after the fix.
- Group Write, found and fixed: the MPC took 2.1 s to write 256 notes, the answer was waited for 2 s (also seen in part 5). `write` and `take-back` now wait at least 5 s.
  Deviation from the design of 035, where `answerSeconds` covers them. Shown by `npm test`; on the MPC the writes after the fix took under 2 s.
- Calls that return a table or userdata: no check of the groups needs such a value; group Interface passed in all four runs.
- Keyboard: typing passed in the runs where group Screen passed. The `back` tap for a keyboard that opens late did not come up on the MPC.
