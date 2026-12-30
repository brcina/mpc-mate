# 038 Decisions

## Challenge

Talked through on 2026-12-29. What the user said is marked; the rest is the assessment of the assistant.

- **Why?** The end-to-end tests are to replace the manual test for the most part and be repeatable (user).
- **What do we gain?** Mainly that old functions are checked again after a change. 035 rebuilt the writing of 008, but its manual test does
  not try taking back again.
- **What does it not replace?** The judgement of the user. Notable findings of the manual tests came from it: the overview did not name all
  tracks (008), started clips were told by number (009). A script would have passed both.
- **Without the user?** Yes, the test runs entirely without the user (user, 2026-12-29). So opening the test project belongs to the first step.
  How is open: Auto Load, `mpc.project.Load` or Remote Screen.
- **Which manual tests fit?** 008, 035, 037 and 041 for the most part. 026 needs restarts and was already run by the assistant alone. 009 hardly:
  most of it is tapping on the device.
- **What does a run cost?** The proposal is a script without AI; the assistant reads only the failures.
- **Who checks, when the AI writes code and test?** Proposal: the expectations are in the spec before the build, the saved project file is
  checked and not the answer of the script, and every test has to fail once against code broken on purpose. A wrong understanding of the spec
  is not caught by this.
- **If we do nothing?** The next specs that write into projects (045, 048, 049, 050) are each tried by hand, and older functions are not.
- **Risk:** opening a project can close the one that is open, and unsaved changes are lost. The test has to notice that before it starts.

## D1 The script opens the test project itself

- **Decided:** `mpc.project.Load` (from the device tests of 2026-12-29). The check before it, that the open song is saved and unchanged, was
  replaced by D5 on the same day.
- **Instead of:** Auto Load, which changes the startup setting of the user, or tapping through Remote Screen.
- **Because:** it works in 4 seconds without a dialog and without a restart.
- **Consequence:** with unsaved changes the MPC opens a dialog and waits; after a copy it drops them without a question (T9). So nothing is loaded
  before the safety copy (D5) is complete.

- **Changed** (user, 2026-12-30): unsaved changes are thrown away without a question. The test script also saves aside before its first
  loading, as before every further one, so the dialog cannot stop the run (048, first run). The safety copy of D5 still comes first.

## D2 The test does not open the earlier song again

- **Decided:** the test project stays open at the end; the user opens the song again (user, 2026-12-29).
- **Instead of:** opening it again at the end of the test (proposal of the assistant).

## D3 The test project is a file in the repo, copied to the MPC for every run

- **Decided:** the user makes the project once on the MPC (`mpc-mate-test`), it is committed, and every run copies it fresh (user,
  2026-12-29). Four tracks without clips: `Lead` and `Lead 2` (plugin with a sound), `DrmSynth` (DrumSynth), `Drums` (drum track, empty kit).
  It lies in `test/fixtures/mpc-mate-test.xpj`, saved with firmware 3.11.0.12.
- **Instead of:** a project that stays on the MPC and is cleaned up after each run.
- **Because:** every run starts the same, also after one that broke off, and nothing has to be cleaned up.
- **Consequence:** no samples in it, as the repo is public; the file is checked for private content before it is committed.

## D4 Five groups in the first version

- **Decided** (user, 2026-12-29):
  1. **Install:** build, copy, reload; the script answers with the identifier just built (037, 041).
  2. **Write:** 8 and 256 notes, and a clip on the drum machine; pitch, start, length and velocity are right in the project file (008, 035).
  3. **Copy:** a copy with two more notes, the original unchanged (008).
  4. **Refuse:** occupied slot, unknown track, scene 99, drum kit, invalid notes, read-only mode; afterwards nothing has changed (008, 035).
  5. **Take back:** the clip is gone; after a change by someone else it is refused (008).

  Every run also measures the time of the answers and says when it is clearly worse.

- **Instead of:** also testing the refusal while playing and with a dialog open. For that the test has to press Play or open windows on the MPC;
  that is a second step.
- **Consequence:** by hand remain the cable, recording, the switches in the Preferences and the sound.

## D5 A safety copy of the open song before every run, in a folder of its own

- **Decided** (user, 2026-12-29): before the test loads its project, it saves a copy of the open song, with samples, in an extra folder. Only
  the end-to-end test does this. If the copy fails, the test does not start.
- **Instead of:** comparing the open song with its file and not starting if they differ (first version of D1), or asking the undo list.
- **Because:** no function says whether something is unsaved; the MPC knows it, but shows it only as a dialog on loading (T9). The comparison takes unchanged songs for changed ones (T8). The undo list
  tells what can be undone, not what is saved; whether it counts the knobs of a plugin was not tried. The copy is right in every case.
- **Consequence:** a run takes some seconds more (4.3 s for a song with 169 MB of samples) and the copies need space. The test runs also with
  unsaved changes; the user finds them in the copy, not in the song itself.

## D6 It runs before the manual test, and again before the pull request if the code has changed

- **Decided** (user, 2026-12-29): in every build that changes the script or the writing to the MPC, the assistant runs the test right before the
  manual test of the user. It runs again before the pull request only if the code has changed since. Each time the assistant first asks whether
  the MPC is free. The user can start it by hand at any time.
- **Instead of:** after every build, only on the user's word, or only before the pull request.
- **Because:** on the user's word alone it is forgotten; before the pull request alone the user has already tried by hand what was broken. At the
  manual test the MPC is on and free anyway.
- **Consequence:** it is a step of the workflow, so the build of this spec adds it to `CONTRIBUTING.md`. Whether the user is working on something
  cannot be read from the MPC, so the question stays.

## D7 A warning when the median of the answers is 100 ms or more

- **Decided** (user, 2026-12-29): 20 calls each of `ping` and `state`; a median of 100 ms or more is a warning, not a failure. The time for writing
  8 and 256 notes is only shown.
- **Instead of:** comparing with the run before, where it could get a little slower each time without anybody noticing.
- **Because:** 035 asks for a median under 0.1 s and measured 49 ms. The cause can also be the MPC or the USB connection.
- **Consequence:** a limit for writing is set when there are values from a few runs.

## D8 It goes on after a failure, except where that makes no sense or is risky

- **Decided** (user, 2026-12-29): when a group fails, the others still run. The test project is loaded fresh before each group. The run ends at
  once when the safety copy or the install fails, the MPC no longer answers, a dialog is open, or another project than the test project is open.
- **At the end** there is one line per group (`ok`, or `FAILED` with what was expected and what came), the times, the number of failed groups and
  the place of the safety copy. The project file of a failed group is kept on the laptop.
- **Instead of:** stopping at the first failure.
- **Because:** one run shows everything that is broken, and a failure does not carry over into the next group.
- **Consequence:** about 4 s more per group: the project is saved to a file first, so that the MPC does not ask (T9), and then loaded. If all is well, the assistant reports it to the user in one sentence.

## D9 The last three safety copies are kept

- **Decided** (user, 2026-12-29): the last three, as in 045/D6. The oldest is deleted only when the new one is complete. A copy is always
  made; if the MPC names the test project as open, it goes to a place of its own with room for one (user, 2026-12-29, after the review). The name of a copy holds the name of the song (`unnamed` if it was never saved), date and time, so that
  none is overwritten. Their folder is apart from the copies of 045 and from the project folders, so `mpc-mate list` does not show them.
- **Because:** the test project stays open after a run (D2); three runs in a row would otherwise push out the copies of real songs. No copy at all
  was the first version, but after a restart the MPC names the old project although a new song was begun (T9).
- **Consequence:** unsaved work that is missed only after three more runs with a song open is gone. So the report names the place of a new copy.

## D10 A command of its own, not part of `npm test`

- **Decided** (assistant, told to the user on 2026-12-29): the test has its own command, a script without AI.
- **Because:** it writes to the MPC and needs it switched on; `npm test` runs everywhere, also on GitHub.

## D11 Order and limits of a run

From the requirements review of 2026-12-29 (assistant).

- **The safety copy comes first**, made by the script that is already on the MPC, before anything is installed. If that script does not answer or
  is too old, the test does not start. Otherwise the protection would hang on the code that is to be tested.
- **The app is never restarted.** An install after which the new script does not report counts as failed.
- **What only the test needs is not part of the script of `mpc-mate`:** loading a project, and the change "by someone else" for taking back. They
  are in a script of the test, which is removed at the end. A command for loading in the product could drop unsaved work without a question.
- **Before each loading** the test looks again: nothing plays or records, no dialog is open, and the test project is still the open one.
- **Files over SSH:** the test creates and deletes only its own test project and its own safety copies, in folders of its own. That is no exception
  for projects of the user: they are never changed over SSH (ADR 0001).
- **Read-only mode** is set by the test itself: on for its case in the group Refuse, off for the rest, whatever the settings of the user say.
- **The script that was tested stays on the MPC.** The report names it, and after a failure how to get back to the one of `main`.

## D12 The manual test keeps only what needs the user

- **Decided** (user, 2026-12-29): the end-to-end test replaces the manual tests, so that only those steps are left for which the user is needed:
  hearing, seeing, judging, pressing something on the MPC, the cable.
- **Consequence** (proposal of the assistant, accepted with the requirements, 2026-12-29): a later spec that changes the script or the writing adds its checks to the
  end-to-end test, and later manual tests leave them out.
- **This holds for new things as well** (user, 2026-12-29): what a spec brings new is not tried by hand in addition when the end-to-end test checks it.
  Replaces the rule of the same day that new things are tried by hand once.
- **Risk:** when the AI writes code and test, it can misunderstand the spec in both in the same way, and then the test passes.
- **Where it is written:** the rule goes into `CONTRIBUTING.md` with the build, and needs a criterion in
  `requirements.md`.

## D13 A safety copy the user has saved again belongs to the user

- **Decided** (proposal of the assistant, accepted with the design, 2026-12-29): a safety copy that was opened and saved again is no longer deleted by the test
  and does not count as one of the three. Adds to D9.
- **Instead of:** always deleting the oldest.
- **Because:** who goes on working in a copy would lose that work after three more runs.
- **Consequence:** such copies stay until the user deletes them.
