# 065 E2e screenshot: decisions

One entry per decision, numbered D1, D2, … and never renumbered: other files refer to them (`NNN/D1`). Short: what was
decided, what else was possible, why this one. Newest at the bottom.

## Challenge

- **Another clean way that costs less?** A screenshot alone. Not enough: a check has to get to the view it looks at, and the
  old manual tests also needed listening (008, 017, 021, 022).
- **If we do nothing?** What only shows on the screen or in the sound stays "not verified", or the user tests by hand again.
- **Conflicts with something we decided?** No. Extending the framework when an expectation needs it stays the rule; screen,
  input and sound are the basics a check cannot do without (user, 2026-12-30).

## For the design

- No further tool for pictures: cutting out a region and scaling down are done in our own code. The run stores the pictures;
  the assistant reads only those a check or a failure needs (tokens).
- The script cuts out the region a check names and scales it down (user, 2026-12-30); the full screen only for a failure or
  when no region can be named. To find out: up to which scale the text stays readable.
- A map in the script names areas per view with fixed coordinates, used for tapping and cutting out, so a check needs no
  picture to find its target (user, 2026-12-30). Before a tap the script makes sure the expected view is open.
- Calls through the script interface only in the script of the test, never in the script of `mpc-mate`. `mpc.project` and
  `mpc.filesystem` stay closed for writing.
- A function is tried once on its own, with the test project open and no dialog, before it goes on the list the check
  calls. The user accepts that the MPC app may crash and restart while doing so (user, 2026-12-30). One call per message,
  so a crash names its function. `pcall` does not catch such a crash (006).
- After a crash of the app there is no picture: the MPC switches all enhancements off, Remote Screen included. The test then takes the
  error report instead (user, 2026-12-30): the last call and the end of the app from the journal, and the minidump over SSH. The intent
  has this exception (E4). The minidump holds memory of the app: it stays local and is never committed. The test also names the
  enhancements to be switched on again.
- The pass over the script interface calls only what has run without a crash ([output-api.txt](output-api.txt)), the rest is only looked up. A new
  function is tried when a spec needs it, with a valid index (user, 2026-12-30).
- Sound for a check comes from a clip launched through the script interface, not from notes over USB MIDI: those stayed silent, the clip was
  recorded (2026-12-30).

## For the requirements

Decided by the assistant (2026-12-30), unless marked. The points above hold as well.

- **D1 The check for seeing, operating and hearing comes before the safety copy.** So a run that cannot start leaves nothing on the MPC (as 038/D11).
- **D2 The switches are read from `/data/Settings/MPC/MPC.settings` over SSH**, read only: all `Enhancements.*` with the value 0 or 1, never the passwords (D16). Instead of finding out by trial: "Allow Remote Control" is not
  visible in the protocol. The same reading before and after shows what a crash has switched off.
- **D3 Screens are changed by script (`RequestModeChange`), not by touch.** Eight screens tried, 1 to 2 s each, an unknown name does nothing. By touch the way depends on
  the screen that is open, and a tap once ended in the wrong one.
- **D4 The assistant judges pictures; the test only collects them** with the question each has to answer. Instead of comparing pixels (user, build.md). They never count as
  passed, or a run nobody has looked at would seem green.
- **D5 If the MPC cannot be seen, operated or heard, no group runs**, also not those of 038 that need no screen. The intent says so (E5). Price: with Share Audio off there is no
  test at all.
- **D6 One list of allowed calls, checked by the script on the MPC**, not only on the laptop: a mistake there is what crashes the app. Follows from the user's rule to call only
  what is proven.
- **D7 The pass compares names and errors with a result kept in the repo**, not with the last run on the laptop: that one is lost with the worktree or an emptied folder.
  The intent says "differences to the last run"; the kept result does that job, only that a new function is named until the result is renewed. Missing functions of the SDK are
  part of the result, so "every function exists" means: every one that this firmware had before.
- **D8 Below -60 dBFS is silence.** Measured: digital silence without a clip, a peak of -9.3 dBFS with one, an end that faded within 0.23 s.
- **D9 The crash case is tried only against the made-up MPC.** A real crash switches off all enhancements, and only the user can switch them on again.
- **D10 A report after a crash changes nothing on the MPC**: the minidump is copied, not deleted.

## From the requirements review

2026-12-30: 18 findings (5 high, 8 medium, 5 low), all real, two of them settled otherwise than proposed. Decided by the assistant; measured on the device where it says so
([research.md](research.md), "Second round").

- **D11 The switches are read before the script is asked (H1).** Without enhancements no script answers, so the most likely case after a crash would have been reported as a
  bad cable. Unverified Controller Scripts is one of the switches.
- **D12 The test project is recognised by three of four track names (H2).** Changes 038. Instead of typing something else than a track name: only the name of a track is proven to be
  readable by script and reachable by touch. Instead of the path alone: the script cannot read it, `mpc.filesystem` is missing on this firmware. A song of the user with four tracks,
  three of them named like that, is unlikely enough, and the path is still compared before each loading.
- **D13 The test tidies up after every check (H3)**, or a failure with an open menu would end the run, against 038/D8. Every menu names the area that closes it: Esc did
  not close `Track Edit` (measured). A menu the map does not know still ends the run.
- **D14 The group Sound plays only the track `Lead`.** Measured: after `StopAllClips` and `Stop`, launching a clip of `DrmSynth` also started the last clip of `Lead`
  again. `DrmSynth` itself is silent with C1. Loading the project before each check would help too, but costs 4 s each time.
- **D15 Sound: two notes in one recording, velocity on `Lead`, at least 6 dB (M3, M4).** Measured: beats 1 and 3 are 0.912 to 0.917 s apart (0.916 expected), a launch starts
  0.06 to 0.19 s after the call without waiting for the bar, velocity 120 against 20 gives 18 to 22 dB. The criterion with `DrmSynth` would have compared chance.
- **D16 All enhancements are compared after a crash, not only those the test needs (M5)**: the crash switches off others too, and the user has to know which. The MPC writes the file within a
  second when a script changes a switch (measured); by hand not tried.
- **D17 Changing calls are a closed list of four names (H4)**, held a second time in a test. Instead of forbidding three tables: `SetUserSetting`, `Quit`, the save button and dialogs lie
  elsewhere. Each value was tried, or lies between two that were (M7), because a wrong index has ended the app.
- **D18 The screen is connected only when needed (M2, N4).** Sharing costs the MPC computing time (SDK), which would spoil the times of 038/D7. It also settles the break in
  the middle: only the group in which it happens fails, no second attempt.
- **D19 The pass is proven with the whole file (H5).** Measured: the project file is the same byte for byte before and after 241 reads and calls, and so is the settings file. So no
  exceptions for fields as in 038/T7 are needed. The undo list is no longer asked, it says less.
- **D20 The answers to the pictures go into "Outcome" (M8)**, because the folder is emptied by the next run and the exit code says nothing about pictures.
- **Without a decision of their own**, taken over as proposed: the on-screen keyboard is recognised by the picture (M1), another viewer and the block after a wrong password in the table (M2), all three
  places of a copy compared (M6), example like the report of 038 (N2), `.env` of the main folder (N3), old sentences and both places of the minidump (N5), wording of D7 (N1).
- **Dropped:** running without a password when the MPC has none (part of M2). Whoever shares the screen without a password lets everybody in the network operate the MPC; the test need not support that.
- **Dropped:** making the volume knob a condition (part of M4). The user would have to turn it for a trial; a hint in the message is enough.

## From the design

Decided by the assistant, 2026-12-30.

- **D21 Before the run a moving picture is enough.** The requirements said "no still picture". The song of the user is open then, and a blinking cursor in it would keep the test from starting although
  everything works. Changed in the table there.
- **D22 The list of calls is a JSON file that the build puts into the script.** So test, `npm test` and script use the same list and the MPC enforces it (D6). Instead of a list in Lua, which the laptop
  would have to read or fetch.

## From the build

Decided by the assistant, 2026-12-30.

- **D23 The way to `Track Settings` goes over `Track Edit`, and the keyboard is left by its back arrow.** Tried on the device: in `Main Mode` the pencil at 1220, 470 opens `Track Edit`, and only there
  327, 372 is `Track settings`. Without that menu the same point opens the menu that changes the type of the track, which `CurrentPopup` does not name (`No Popup`): the look before an input cannot see
  every menu, so the map has to be right. Esc does nothing on the on-screen keyboard; the back arrow closes it without taking the text, so tidying up uses it instead of `enter`, which would rename.
