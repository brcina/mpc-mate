# 038 End-to-end tests on the device

**Area:** both · **Version:** v2 · **Depends on:** 008, 037 · **Design:** –

## Goal

The AI runs tests itself against the real MPC (over SSH), so a script change is checked on the device and not only
against the made-up MPC in `test/lua`. Idea of the user (2026-12-20): "some kind of e2e framework with the MPC, so you
can run the tests yourself, with a real machine or with the desktop software".

## Expectations

The result of [intent.md](intent.md), taken apart: what the user can try and answer with yes or no.

- **E1** One command runs the whole test on my MPC, and I do not have to press anything on the way.
- **E2** At the end I see for each group whether it works, and for a failure what was expected and what came.
- **E3** If something is really broken, the test says so.
- **E4** A song that was open, with changes I had not saved, lies in a safety copy that I can open on the MPC. My own file is untouched.
- **E5** If the MPC is not free or the copy fails, the test does not start and says why.
- **E6** I am told when the MPC answers clearly slower than usual.
- **E7** Before I test by hand, the test has already run.

## Found before the grill phase (2026-12-29)

- The MPC's **Remote Screen** (Preferences → Enhancements, beta, from 3.10.1) has a documented network protocol (TCP 7447) with an MIT-licensed Python example: `features/protocols/screen-sharing/` in the MPC SDK. No viewer needed.
- Tried on the user's MPC Live III: a screenshot works, and one touch sent over the protocol closed the menu.
- The first frame after login is black; the content follows in later updates. A client has to wait until the picture is
  still (the SDK example stops after the first one).
- The protocol has touch, mouse and some keys. It has no events for pads, buttons or Q-Links. One client at a time.
- The password lies in `.env` (ignored by git), at present as the bare value without a name.

## Research before the grill phase (2026-12-29)

From the MPC SDK (3.11) and the Live III/XL user guide (3.10.1). Nothing here was tried on the device for this spec.

**Restart and open project**

- `systemctl restart acvs` restarts the app (already used by `src/install.ts`); unsaved changes are lost (SDK,
  `features/code/launchers/docs/launching.md`).
- No "reopen last project" setting was found. Preferences > Project Load/Save has "User Auto Load File" (`.xpj`/`.xpm`);
  with New Project Dialog `Off` it is loaded on startup (guide p. 66).
- `mpc.project.Load(filepath)` returns a boolean, "loads a file at the given path" (SDK, controller script `api-reference.md`). Whether it
  asks about unsaved changes is not documented, and we have never called it.
- Whether the app restarts: opening a saved project did not restart it (007 and 009, same process), a new project did (009). 037 says that
  opening another project does; so a test must be able to stand both.

**Without the touchscreen**

- `mpc.controlSurface` simulates pads, buttons, data dial and Q-Links, "mainly for test automation";
  `mpc.tui.MouseDown/MouseUp/MouseDrag` simulates the pointer (`api-reference.md`).

**Desktop software**

- Controller scripts load there (from 3.10.0, `docs/faq.md`), but it exists for macOS and Windows only. On the user's
  Linux machine this half has no supported path.

**Remote Screen** (SDK, `features/protocols/screen-sharing/`)

- The setting and the password survive a restart. How soon port 7447 listens after one is not documented.
- One client only; with "Allow Remote Control" off, input is discarded silently.

**No emulator, headless MPC or test runner** was found.

**Unsaved changes**

- No function or property for "has unsaved changes" was found in the SDK or in our API reference.
- `mpc.project.Save(path)` writes the current state to a second file and leaves the open project alone (006, 007). Compared with the saved
  file, it could show unsaved changes. Not tried: whether the two are equal when nothing was changed.
- `/data/Settings/MPC/CurrentProject` names the open project and is written when one is loaded (007), so the test can check what is open.

## Opening the test project (proposal, 2026-12-29)

1. Refuse while playing, recording or with a dialog open, as today.
2. Save a safety copy of the open project in a folder of its own; if that fails, do not start (D5).
3. `mpc.project.Load` of the test project; go on only when `CurrentProject` names it.
4. After the test the test project stays open; the user opens the earlier song again (D2).

Auto Load is the way out if `Load` does not work: it changes the startup setting of the user. Remote Screen comes last.

**Device tests, with a probe script next to ours and two projects made for it**

| Nr. | What                                              | Question                                                     |
| --- | ------------------------------------------------- | ------------------------------------------------------------ |
| T1  | Copy of a project just opened, against its file   | Are they equal, or which fields differ without a change?     |
| T2  | The same after one small change                   | Is the change found?                                         |
| T3  | `Load` of the second project, nothing unsaved     | Does it open, is there a dialog, does the app restart?       |
| T4  | `Load` with an unsaved change in the test project | Does it ask, refuse or drop the change?                      |
| T5  | `Load` of a path that does not exist              | Does it return `false`, and is the open project still there? |

**Results** (2026-12-29, MPC Live III, firmware 3.11.0.12, a project with 7 tracks that the user gave up)

- **T1:** equal, apart from two things: the order of the samples of a drum program, and `LoopCrossfadeLength`, which changes between 0 and
  -1. With the samples sorted and that field left out there was no difference (two projects).
- **T2:** yes. One step of tempo was the only difference. Not tried: whether only selecting a track or changing the view counts as a change;
  other kinds of tracks and larger projects.
- **T3:** opens in 3.9 s, no dialog, no restart. Both scripts kept running, and `CurrentProject` named the project.
- **T4:** the change is dropped **without a question** (tried twice). Only half true, see T9: before both tries the project had been saved to a
  copy or had never been saved.
- **T5:** the MPC shows "Project file not found", and `Load` returns `false` only when the dialog is closed. The open project stays. So the
  test has to check first that the file is there.
- **Also seen:** a project that was never saved has an empty path in `CurrentProject`. After a restart of the app the file still names the last
  project, although none is open.
- Auto Load and Remote Screen are not needed for opening the test project.

**Results, second round** (2026-12-29, same device and firmware, only the test project `mpc-mate-test`)

- **T6, the file from the repo:** opens in 3.1 s without a dialog, also without its `_[ProjectData]` folder. Tried right after a restart of the
  app, once the script had closed the dialog `New Project`.
- **T7, only selecting:** it does get into the saved file. Selecting a track changes `currentTrackIndex` and moves `recordArm` to that
  track, selecting a clip slot changes `currentClipRow`, another screen changes `engineMode`. Tried with calls of the script, not by touch.
- **Without any change** a copy can differ as well: on loading, the MPC points the 16 targets in `qlinkPadSceneModeAssignments` at the selected
  track (`track`, and `instrumentIndex` from 257 to 0 on the first load). A file saved after another track was selected
  therefore differs from its own copy (16 to 32 places).
- **With these fields left out**, together with the two from T1, nothing was left but the real change (one step of tempo).
  The price: a song in which only the record arm or the target track of these Q-Links was changed counts as unchanged.
- **Also seen:** `mpc.commandManager.NumCommands()` stayed 0 while selecting and was 1 after the change of tempo; loading sets it back to 0.
  Not tried: what it says after saving.

**T8, two real songs** (2026-12-29, with the consent of the user)

- **A song saved with firmware 3.8** (7 tracks, drum and plugin, 169 MB of samples) opens in 7.8 s, the copy takes 4.3 s. File and copy differ in
  31,061 places without any change, as the MPC converts the file on loading.
- **The copy against a copy of itself**, both from 3.11: still 10 places, among them the stored state of a plugin. So comparing files does not
  show reliably whether a song was changed, and leaving out the state of the plugins would hide real changes of the sound.
- **A second song opened a dialog** (`MPC Question`), and `Load` waited until the user had answered it. Afterwards the file of the song was a
  newer version. This fits the recovery of an AutoSave: the MPC copies it over the project and deletes the AutoSave folder (SDK,
  `docs/project-structure-and-file-types.md`). The text of the dialog was not seen.
- **For the test:** the old copy of the test project goes with its `_[AutoSave]` folder before each run, or the dialog can stop the run.
- Not tried: keygroup, MIDI and audio tracks.

**T9, loading over an open project** (2026-12-29, test project only)

- **The same path again** with another file behind it: `Load` reads the new file (tempo 131 instead of 130).
- **With an unsaved change** `Load` opens a dialog (`MPC Question`) and waits, for the same path and for another one. When the script closes the
  dialog, `Load` returns `false` and the project stays as it was. So the MPC does know that something is unsaved.
- **`mpc.project.Save` to another file takes this mark away:** after it `Load` goes through without a question (two of two tries), and the change is
  gone from the open project. Without it the dialog came (four of four).
- **For the test:** the safety copy also keeps the dialog away. Between the groups the test project has to be saved to a file first, too.
- **For `mpc-mate`:** every copy it makes of the open project probably takes away the warning of the MPC as well. Not tried: opening a song by hand
  after such a copy, and whether AutoSave still runs.
- **After a restart** `CurrentProject` names the old project, also when a new one was begun and given a track.

**The three unknowns of the design** (2026-12-29, same device and firmware; the first two on the test project only, the third on a safety
copy of an unsaved project of the user, with their consent). All three turned out as the design assumes.

- **The script of the test answers after `Load`:** yes, `open` came back over MIDI after 6.5 s.
- **A change after a copy:** the MPC asks again (`MPC Question`). "Cancel" keeps the open project with the change.
- **A renamed copy** (22.8 MB of samples) shows under Places → Internal and opens with its samples (checked by the user).

## Requirements

_Grill phase started on 2026-12-29._

**Decisions**

- **D1 to D13** in [decisions.md](decisions.md): how the test project is opened, what is open afterwards, where the project comes from, what the
  first version tests, the safety copy, when it runs, the time of the answers, failures and the report, how many safety copies, the command, order and limits of a run, what stays in the manual test, copies the user
  has saved again.

**Non-goals**

- Replacing `manual-test.md` for what only a human sees or hears.
- The desktop software (intent).
- Testing that `write` is refused while the MPC plays or a dialog is open: a second step (D4). The test itself does look at both before it starts.
- Finding out whether the open song has unsaved changes (D5).
- Opening the earlier song again (D2).
- Fields of the project file that nobody asked for: the test checks the clips it made and that the others are unchanged.

## Acceptance criteria

Start and safety (E1, E4, E5):

- [x] D10: one command runs all groups without anything being pressed on the MPC; `npm test` does not start it and needs no MPC.
- [x] D5: with a song open that has an unsaved change, there is a new copy in the folder for it before the test project is loaded. The copy opens
      on the MPC and holds the change; the file of the song has the same checksum as before.
- [x] D5: a song that was never saved is copied as well.
- [x] D5: if the copy fails, the test ends with the reason, and the song is still open (against the made-up MPC). A copy counts as made
      only when the project file and all its samples are there.
- [x] D11: the copy is made before anything is installed; if the installed script does not answer or is too old, the test does not start.
- [x] D11: the app is still the same process after the run.
- [x] D9: after four runs with a song open there are three copies, the oldest is gone, and nothing else in the folder is touched. With the
      test project open the copy goes to a place of its own, and the three stay.
- [x] D13: a safety copy that was opened and saved again is not deleted and does not count as one of the three.
- [x] D1: while the MPC plays, records or shows a dialog, or if it does not answer, the test ends with the reason before anything is written
      (dialog and playing on the MPC, the rest against the made-up MPC).
- [x] D3: every run starts from the file in the repo; what an earlier run left of the test project, its AutoSave folder included, is removed before.
- [x] D11: nothing is written before the MPC names the test project as the open one, and after loading its slots are empty.
- [x] D11: outside its own folders the test changes no file of a project; the script of the test is removed at the end, also after a failure.
- [x] D11: with `readOnly` set in the settings of the user the groups run all the same.

Groups (E1, E3; D4):

- [x] Install: after the install the script answers with the identifier of the build just made.
- [x] Write: a clip of 8 notes and one of 256 on a plugin track, and one on the drum machine, are in the project file with the pitch, start, length and
      velocity that were sent.
- [x] Copy: the copy has the notes of the original and two more; the original is unchanged.
- [x] Refuse: occupied slot, unknown track, scene 99, drum kit, invalid notes and read-only mode are each refused with their reason; afterwards
      the clips are the same as before.
- [x] Take back: the clip is gone; after a change by someone else it is refused and the clip is still there.
- [x] Each group has failed at least once against code broken on purpose for it. What was broken is noted in "Outcome".

Failures and report (E2, E6):

- [x] D8: when one group fails, the others still run, each on a freshly loaded test project; the exit code is not 0.
- [x] D8: loading between the groups brings no dialog, although the group before has changed the project.
- [x] D8, D11: the run ends at once, with the reason, when the install fails, the MPC no longer answers, a dialog is open, it plays or records, or
      another project is open (against the made-up MPC, except for the dialog).
- [x] D8: the report has one line per group, for a failure what was expected and what came, the number of failed groups, and the place of a new
      safety copy. The project file of a failed group is on the laptop.
- [x] D7: the median of 20 calls each of `ping` and `state` is shown; from 100 ms there is a warning, and the exit code does not change. The
      times for 8 and 256 notes are shown.

Workflow (E7):

- [x] D6: `CONTRIBUTING.md` says when the test runs, who starts it and that the assistant asks first; `docs/workflow.md` shows it.
- [x] D12: `CONTRIBUTING.md` says that a spec which changes the script or the writing to the MPC adds its checks to this test, and that its
      `manual-test.md` keeps only what needs the user: hearing, seeing, judging, pressing something on the MPC, the cable. What the test checks
      is not tried by hand in addition, also when it is new.

## Outcome

**First runs on the MPC** (2026-12-29, MPC Live III, firmware 3.11.0.12). The unchanged build passed all five groups. Then `mpcmate.lua` was
broken on purpose, one place at a time; each time the group meant for it failed:

| Group     | Broken                                           | Reported                                                                   |
| --------- | ------------------------------------------------ | -------------------------------------------------------------------------- |
| Write     | each note starts one pulse later                 | Write (and Copy, Refuse, Take back, which write too): start 1 instead of 0 |
| Copy      | the added notes are left out                     | Copy: 8 notes instead of 10                                                |
| Refuse    | the check of the type of the track               | Refuse: a drum kit was written                                             |
| Take back | the comparison with the undo list                | Take back: taken back after a change by someone else                       |
| Install   | `reload` answers but does not switch the setting | Install, but only in the second run                                        |

The last one showed a gap: the script installed before does the reload, so a new script that cannot reload itself passed. Install now reloads a
second time. That case was not repeated on the MPC (`npm test` covers it). After the fix, a whole run with the unchanged build passed.

**Run after the fixes of the AI review** (2026-12-29, script 55287b46). The rotation of the safety copies had changed, so the whole run was repeated:
all five groups passed; ping 50 ms, state 49 ms, writing 8 notes 119 ms, 256 notes 560 ms. A first attempt did not start because a dialog or menu was
open on the MPC, and wrote nothing.

**Manual test** (2026-12-29): passed. With the user's agreement only the steps that need the user were tried; the others rest on what is named.

| Test                      | Result and source                                                                                                                                                                                                                               |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1: run with a song open   | Passed: all groups ok; the safety copy opened on the MPC with the changed tempo and sounded like the song; the song had the old tempo and the same checksum; same app process; the script of the test was removed; `list` did not show the copy |
| 2: song never saved       | Not repeated: `npm test`, and the copy of an unsaved project with samples that was opened on the MPC during the build                                                                                                                           |
| 3: the MPC is not free    | Playing: not started, nothing new in the folder of the copies, the song kept playing. Dialog: refused on the MPC by the first attempt of the day. Cable: `npm test`                                                                             |
| 4: something is broken    | Not repeated: every group failed once on the MPC during the build (above)                                                                                                                                                                       |
| 5: slow answers, rotation | Warning: `npm test`. Rotation on the MPC: after the fourth marked copy the oldest one was gone. A copy made before the review fixes has an empty mark, counts as foreign and stays                                                              |
| 6: the workflow           | Left out by the user: documentation only                                                                                                                                                                                                        |
