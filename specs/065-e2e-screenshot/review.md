# 065 E2e screenshot: AI review

What a second AI found in the code. The kinds are explained in "Findings of the AI review" in `docs/process/build.md`.

| Date       | Model | Reviewed                                                                                 | Important | Small | Dropped | Missed |
| ---------- | ----- | ---------------------------------------------------------------------------------------- | --------- | ----- | ------- | ------ |
| 2026-12-30 | Opus  | part 1, connecting and starting (`b589101`, from `b2b030a` only `whole.ts` and `run.ts`) | 0         | 7     | 3       | 0      |
| 2026-12-30 | Opus  | part 2, script and list of calls (`be23efd`)                                             | 0         | 4     | 3       | 0      |
| 2026-12-30 | Opus  | part 3, seeing and operating (`6c1ae28`, from `b2b030a` only the group Screen)           | 0         | 8     | 4       | 0      |
| 2026-12-30 | Opus  | part 4, hearing (`7e09d52`, from `b2b030a` only the group Sound)                         | 0         | 6     | 4       | 0      |
| 2026-12-30 | Opus  | part 5, interface and crash (`8692ba2`, from `b2b030a` only the group Interface)         | 0         | 6     | 4       | 0      |

## Part 1: connecting and starting

Compared with the state of the branch at `8692ba2`. The tests were not run again as a whole; nothing was run on the MPC.

### Important

None.

### Small

All fixed.

1. **Some reasons do not say what to do.** The requirements ask for the reason and what to do. A closed port ends with `connect ECONNREFUSED`, a
   connection that breaks off with `the MPC closed it`, a missing answer with only `no hello from the MPC`, and missing picture or sound with only the time limit
   (`reason` in `ready.ts`). Seen by running the check against a closed port and made-up servers. Proposal: one sentence of advice for `closed` and one for `timeout`.
   **Fixed: a closed connection and a missing answer, picture or sound now come with what to check.**
2. **A single line of another kind in `.env` counts as the password.** `OTHER=1`, `export MPC_SCREEN_PASSWORD=abc` and `MPC_SCREEN_PASSWORD = abc` are each taken
   as a whole (tried with `findPassword`). The MPC then refuses the login, and in a worktree the `.env` of the main folder is not asked. It follows the wording of
   the design; proposal: allow `export` and spaces around `=`, and do not take a line that looks like `NAME=…` for another name as the password.
   **Fixed: `export` and spaces around `=` are allowed, and a single line that sets another name in capitals is not the password.**
3. **The run does get the password if it comes from the environment.** `tools/e2e.ts` passes `process.env` on as `deps.env`, although its comment and the design say that the
   run never gets it. No place was found that prints it. Proposal: take the variable out of the environment that is passed on.
   **Fixed: `tools/e2e.ts` takes the variable out of its own environment, so neither the run nor `ssh` gets it.**
4. **Three gaps in `npm test`.** Without the refilling of the low colour bits, and without the check whether the MPC knows the password, all 12 tests of `test/e2e-screen.test.ts`
   stay green (both tried in a copy). The row "port closed" of the table has no test, only the connection that breaks off.
   **Fixed in `c08ddeb`: one test each for the colour bits, the unknown password and the closed port.**
5. **`whole.ts` shows the output of the run with the wrong password before it searches it**, and without blanking out the right password as in the second run. If the
   variable were ignored one day, a password in the output would be on the screen before the check fails. Proposal: search first, then show.
   **Fixed: searched first, then shown, the right password blanked out. No test: `whole.ts` runs only against the real MPC.**
6. **An MPC without a password gets a misleading reason.** Such an MPC accepts every login, but its answer does not fit the password given, so the run ends with
   "no connection to the screen … what answers does not know the password". That it does not start is decided; the message should say that a password has to be set on the MPC.
   Read from the protocol description (bit 0 of `flags` in the hello, which the client ignores), not tried.
   **Fixed: if the proof of the MPC does not fit and its hello says that it has no password, the message says to set one. Asked only then, so a wrong reading of the
   flag cannot stop a run that works. Not tried on the device.**
7. **How to set up the password is written only in the error message and the spec.** The section "End-to-end test" in `docs/process/build.md` names neither
   `MPC_SCREEN_PASSWORD` nor `.env`, and does not mention `tools/e2e/whole.ts`.
   **Fixed: in the section "End-to-end test".**

### Dropped

- **Between the look and the safety copy there is now the check of the screen, so the MPC may have changed meanwhile.** The script refuses to save while the MPC
  plays or records, and before loading the open project is compared again. What remains is a copy under the name of the project before, and the order is the one of the design.
- **A connection closed before the hello does not count as a refused login.** In which form the MPC refuses during its block is unknown, and the design says so.
- **Comments name decisions such as `065/D11`, although code should not refer to the docs.** The code of 038 does the same throughout; not a matter of this part.

### Missed

None so far.

## Part 2: script and list of calls

Compared with the state of the branch at `8692ba2`; the later parts did not change `mpce2e.lua` and `calls.json`. For the gaps in the tests, single lines were changed in a
copy and only `test/e2e-calls.test.ts` was run there; nothing was run on the MPC.

### Important

None.

### Small

All fixed.

1. **The test of the changing entries only sees those that carry `changes`.** With `mpc.sequencer.Play`, `mpc.project.Save`, `mpc.project.Load` and `mpc.commandManager.Undo`
   added to the list without the mark, all 4 tests stay green (tried). Such an entry would also run in another project, and the pass of part 5 would call it by itself, as it calls
   everything without the mark. The requirements want that another one does not get in unnoticed. Today's list holds none. Proposal, to be done first: the test
   lets an entry without `changes` pass only if it is a property, its name starts with `Get`, `Is`, `Has` or `Can`, or it stands in a short list in the test.
   **Fixed in `c08ddeb`: an entry without `changes` has to be a property, a `Get`, `Is`, `Has` or `Can`, or stand in a list in the test.**
2. **A long text with an umlaut at the cut breaks the reading.** The script cuts values and errors after 160 bytes, also in the middle of a character. With 159 letters and an `ü` the answer
   ends in `%C3`, and `decodeURIComponent`, which `valueOf` in `run.ts` uses, throws `URI malformed` (tried with a made-up name). A cut value is also not marked as such.
   Proposal: cut at the end of a character and mark the cut.
   **Fixed: cut at the end of a character, and `...` marks the cut.**
3. **Values that are tables arrive only as an address.** `call` answers `ok table:table: 0x…`, for lists such as `GetSampleNames` `ok userdata:…`, and `valueOf` hands that on as a text. For the
   pass that is enough, for a check that wants the value it is not. Proposal: let `valueOf` fail with "a table cannot be read" until a check needs one.
   **Fixed: `valueOf` fails with "a table cannot be read", for lists as well. That no call of the groups returns one on the MPC shows the whole run.**
4. **Two gaps in the tests of the script.** If `is_test_project` also accepts more than four tracks, or if `call` looks at busy before the arguments, everything stays green
   (both tried). Proposal: one case with a fifth track, one with wrong arguments while something plays.
   **Fixed in `c08ddeb`: both cases.**

### Dropped

- **`call` reads nothing while something plays, so `mpc.sequencer.IsPlaying` can never say yes.** Decided that way; `state` tells whether something plays.
- **`stop` leaves out `mpc.sequencer.Stop` if `StopAllClips` gives an error.** No such error is known, and the answer names it, so the check fails visibly.
- **Not every pair of values of `HasClip` and `TriggerClip` was tried.** The requirements ask for the two ends of each range; for `TriggerClip` rows 1 and 6 are found in the research.

### Missed

None so far.

## Part 3: seeing and operating

Compared with the state of the branch at `8692ba2`. For the gaps in the tests, single lines were changed in a copy and the tests of the end-to-end test were run there; the behaviour of
`operate.ts` was tried with a made-up screen. Nothing was run on the MPC.

### Important

None.

### Small

All fixed.

1. **Several safety rules of operating have no test that notices when they are gone.** All tests of the end-to-end test stay green (each tried) if `type` no longer checks project and screen
   before the tap, or no longer before the keys; if `tidy` also taps in another project, never stops the playback, or does not close the keyboard; if a picture is taken on another screen
   than expected; if a character without a key is let through; if the codes of Esc and Backspace are wrong. The made-up MPC always reports `playing=no`, and no check types Esc or Backspace.
   The code itself is right in all of this, as far as reading shows. Proposal, to be done first: the table "no input is sent" also for `type`,
   and a few cases for `tidy` with an operator alone.
   **Fixed in `c08ddeb`: `type` and the picture in the table, cases for `tidy` with an operator alone.**
2. **That the picture of a failure comes before tidying up is not tested.** With `tidy` moved before the picture everything stays green (tried); the test only looks for the tap that closes the menu,
   although its comment says "after the picture". Proposal: compare the order, or the content of the picture.
   **Fixed in `c08ddeb`: the picture has to be there when the menu is closed.**
3. **A keyboard that opens after the 2 s stays open.** `type` then fails rightly without a key, but `tidy` does not know of the keyboard and taps three times on the place of `close` behind it. The menu stays open
   (tried with a made-up screen, keyboard after 2.2 s), so the run would end at the next loading instead of only the group failing. Whether the MPC is ever that slow is not known.
   Proposal: if a menu is still open after its button was tapped, tap `back` of the keyboard once; to be tried on the device.
   **Fixed as proposed, narrower: only if the field was tapped, the keyboard was not seen and the same menu stays after its button. Not tried on the device.**
4. **After typing with Esc the next tap goes into the open keyboard.** The script does not name the keyboard, so the look before the input passes, although `operate.ts` knows that it is open
   (tried with a made-up screen). No check uses Esc today. Proposal: refuse an input while the keyboard is known to be open.
   **Fixed: tap, drag and typing are refused while the keyboard is open; a picture is still taken.**
5. **`tidy` looks first and then connects.** Between reading the state and the tap lie the connection and the wait for a still picture, several seconds at worst; every other input looks last.
   Proposal: read the state again after the wait, as `ready` does. Found by reading.
   **Fixed: the state is read again after the wait for the still picture.**
6. **The check of the refused input takes any error as the refusal.** With an area that is not in the map the group Screen passes all the same (tried). Proposal: accept only the
   message with the expected and the found screen.
   **Fixed in `c08ddeb`: the group Screen takes only the refusal that names the expected and the found screen.**
7. **The picture of a failure does not say if it was still moving.** `failure` does not use what `still` answers (tried); the requirements want the report to say so for a picture taken at
   the limit. Proposal: the same "(still moving)" as for the other pictures.
   **Fixed: "(still moving)" behind the file.**
8. **Two leftovers.** `TRACK_NAMES` in `groups.ts` is not used anywhere, and the picture of an early end is called `ended-failure.png`, in the design `ended.png`.
   **Fixed: `TRACK_NAMES` is gone, the picture of an early end is `ended.png`.**

### Dropped

- **A menu that `CurrentPopup` does not name is not noticed before an input.** Known and written down (D23); the script interface offers nothing better.
- **A tap on a menu that opens slowly would fail, because the look comes only once.** The wait for a still picture lies before it, and the group has passed on the device; no case is known.
- **The drag check is content with any lower volume.** The criterion asks for no more, and the third picture is there for the clear difference.
- **The operation is called `ask` in the code and `picture` in the design.** A matter of taste; `docs/process/build.md` uses the name of the code.

### Missed

None so far.

## Part 4: hearing

Compared with the state of the branch at `8692ba2`; part 5 did not change `sound.ts`, `operate.ts` and `groups.ts`. The measuring was tried with made-up signals, and for the gaps in the tests
single lines were changed in a copy, where `test/e2e-sound.test.ts` and one run of all groups from `test/e2e-operate.test.ts` were run. Nothing was run on the MPC.

### Important

None.

### Small

All fixed.

1. **The end is not compared with the stop.** `played` in `groups.ts` accepts any end, also one before the stop, and uses the time of the stop only in a message. Without its call of `stop` the
   group Sound stays green against the made-up MPC (tried), because the note is over by itself. On the MPC the clip repeats, so a stop without effect would probably be noticed there, but only
   because the second round reaches almost to the end of the recording. Proposal, to be done first: a note as long as the clip, and an end that lies after the stop and at most 0.5 s behind it.
   **Fixed in `c08ddeb`: the last note of each clip reaches its end, the end has to lie between the stop and 0.5 s after it. Not yet run on the MPC.**
2. **Without a tempo the check of the two notes always passes.** If `mpc.project.BPM` gives no value, the expected distance is `NaN` and the comparison never fails; with the second note moved
   by one beat as well the group still passed (tried). The function works today. Proposal: write the comparison the other way round, as the one of the velocity is, `!(… <= 0.05)`.
   **Fixed in `c08ddeb`: the comparison is written the other way round.**
3. **A second note 0.26 to 0.3 s after the first gives a start that is up to 45 ms late.** The design says that notes this close count as one. With notes 0.26 s apart `measure` finds the second at
   0.305 s (tried), because the rise is still seen for 50 ms after the note. No check plays notes that close. Proposal: let a rise count only in its first window.
   **Fixed: a rise counts only in the window where it begins.**
4. **Most conditions of the group Sound have no test that notices when they are gone.** Without silence before the launch, start within 0.5 s, end, distance of the notes and difference of the
   level all tests that were run stay green (tried, all five taken out together); only the silent clip is tested. The same goes for the two thresholds of a rise (-59 instead of -30 dBFS, 6 instead of 20 dB)
   and for ending the recording after a failed check. Proposal: a few cases with a made-up MPC that sounds too early, too late, on and on, or equally loud.
   **Fixed in `c08ddeb`: cases for every condition, both thresholds and the end of the recording.**
5. **The test "nothing plays on" does not show that.** It looks for a `stop` among the commands, but that one comes from the check itself, before it fails; with it taken out no other is sent (tried),
   since the made-up MPC always reports `playing=no`. On the MPC it was shown once, with the check broken on purpose. Proposal: together with the cases for `tidy` from part 3, finding 1.
   **Fixed in `c08ddeb`: a launch that starts the playback and fails; the old test no longer says that nothing plays on.**
6. **The limits of the measuring are missing in `docs/process/build.md`.** The design says that they are written there: notes closer than 0.3 s count as one, and the time from the launch to the start is only
   good to 0.5 s. Proposal: one sentence in the item "Sound".
   **Fixed: in the item "Sound".**

### Dropped

- **A sound from the first block on has a start at 0, although the design asks for 100 ms of silence before a start.** Named as a deviation in "Outcome", and it is what makes "no silence before the launch" visible.
- **If the stream stopped without a new block, no gap would be counted.** Gaps are told from the positions of the blocks; no such case is known, and a connection that breaks off is noticed.
- **A second note below -30 dBFS into the fading of the first is not found.** The threshold is measured and stands in the design; the notes of the check are louder.
- **`Heard` is declared in `groups.ts` and not in `sound.ts` as in the design.** A matter of taste; the other types of the checks are there too.

### Missed

None so far.

## Part 5: interface and crash

Compared with the state of the branch at `8692ba2`. The crash report and the pass were tried with the made-up MPC; for the gaps in the tests single lines were changed in a copy, where
`test/e2e-interface.test.ts` and `test/e2e.test.ts` were run. Nothing was run on the MPC.

### Important

None.

### Small

All fixed.

1. **Several rules of the pass and of the crash report have no test that notices when they are gone.** The tests that were run stay green (each tried) if the group no longer compares project and settings file
   before and after the pass, no longer wants 1300 names, or does not look at how the unlisted function is refused; if the process number is not compared, the process is not looked at after a
   call without an answer or at the end of the run, or requests still go out after a crash; if the journal is read without the cursor, old minidumps count as new, a minidump is taken before its size
   is stable, or a switch that was off before is named as well. The code itself does all of this. Proposal, to be done first: a made-up MPC with an old minidump, a switch that was off and a
   journal that heeds the cursor, and a pass that changes the project or the settings.
   **Fixed in `c08ddeb`: every rule named has a case.**
2. **An old minidump that moves from `pending` to `completed` counts as new.** `crash.ts` compares whole paths, the design says names. With the made-up MPC the old file was fetched next to the new one, and
   if the new one was not there yet, only the old one, without a hint (tried). Whether the MPC moves old files at a restart is not known. Proposal: compare the names of the files.
   **Fixed: minidumps are compared by their names.**
3. **If the process ends only some time after the call without an answer, the report names the wrong last call.** The run then goes on asking, and each request replaces the one before: with a process that
   changed a little later the report said `state` instead of `mpc.engine.Version()` (tried). How long the app takes to end on the MPC is not known; the wait for the answer is 2 s.
   Proposal: keep the first request without an answer until another one is answered.
   **Fixed: the first request without an answer stays the last call until another one is answered.**
4. **The kept result is renewed before the group has checked the pass.** `runPass` writes the file, and only then come the limit of 1300 names and the comparison of project and settings. With a lookup that found
   nothing it wrote a file with 0 names (tried with `runPass` alone); the group fails, but the file is replaced. `git diff` shows it. Proposal: do not write below the limit.
   **Fixed: below 1300 names the file is not written. A pass that changed the project or the settings still writes it: that says nothing against the names, the group
   fails and `git diff` shows the file.**
5. **An error of an entry with an index is named with `#`.** The report says `mpc.tracks.normalTracks[#].VolumeDB(0): …` (tried), the crash report writes the index in its place. Proposal: one function for both.
   **Fixed: one function for both reports.**
6. **Two places in the docs do not fit.** The diagram in `docs/architecture.md` shows password and switches after the look, but they come before it, and the order matters (D11). `docs/process/build.md` still names
   a sound as an example of what no extension could check, a few lines above the item "Sound".
   **Fixed: both places.**

### Dropped

- **A crash during the safety copy gives no crash report.** The run ends with "Not started" and the missing answer (tried). The design asks for the report only after the install.
- **A restart by hand is reported as a crash.** The requirements go by the changed process; the test cannot tell the two apart.
- **After a touch the last call is the request before it, not the touch.** The design says that the last request over the port is the last call.
- **The pass does not say that the firmware is another one than in the kept result.** Not asked for; the names that differ are given.

### Missed

None so far.
