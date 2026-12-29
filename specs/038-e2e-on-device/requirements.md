# 038 End-to-end tests on the device

**Area:** both · **Version:** v2 · **Depends on:** 008, 037 · **Design:** –

## Goal

The AI runs tests itself against the real MPC (over SSH), so a script change is checked on the device and not only
against the made-up MPC in `test/lua`. Idea of the user (2026-12-20): "some kind of e2e framework with the MPC, so you
can run the tests yourself, with a real machine or with the desktop software".

## Open questions

- How is it kept out of `npm test`? Own command (e.g. `npm run e2e:device`), run only on the user's word, because it
  writes to the device.
- When does it run: after every build, or only on the user's word?
- What counts as "clearly worse" for the time of the answers (D4)?
- Does it stop at the first failure or go on, and what does the user see at the end?
- What takes the place of the comparison in D1, as T8 shows that it does not work for real songs? Proposal: a safety copy of the open song
  before each run, without a comparison. It changes the intent ("does not start").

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
2. Save a copy of the open project and compare it with its file. Different, or never saved: do not start.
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
- **T4:** the change is dropped **without a question** (tried twice). So step 2 above is what protects the song of the user.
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

## Requirements

_Grill phase started on 2026-12-29._

**Decisions**

- **D1 to D4** in [decisions.md](decisions.md): how the test project is opened, what is open afterwards, where the project comes from, what the
  first version tests.

**Non-goals**

- Replacing `manual-test.md` for what only a human sees or hears.
- The desktop software (intent).
- The refusal while playing and with a dialog open: a second step (D4).

## Acceptance criteria

- [ ] To be set in the grill phase.

## Outcome

_After the build: findings, deviations._
