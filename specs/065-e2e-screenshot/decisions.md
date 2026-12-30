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
  error report instead (user, 2026-12-30): the last call and the end of the app from the journal, and the minidump over SSH. E4 in the intent gets
  this exception. The minidump holds memory of the app: it stays local and is never committed. The test also names the
  enhancements to be switched on again.
- The pass over the script interface calls only what has run without a crash ([output-api.txt](output-api.txt)), the rest is only looked up. A new
  function is tried when a spec needs it, with a valid index (user, 2026-12-30).
- Sound for a check comes from a clip launched through the script interface, not from notes over USB MIDI: those stayed silent, the clip was
  recorded (2026-12-30).

## For the requirements

Decided by the assistant (2026-12-30), unless marked. The points above hold as well.

- **D1 The check for seeing, operating and hearing comes before the safety copy.** So a run that cannot start leaves nothing on the MPC (as 038/D11).
- **D2 The switches are read from `/data/Settings/MPC/MPC.settings` over SSH**, read only and only these names. Instead of finding out by trial: "Allow Remote Control" is not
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
- **D8 Below -60 dBFS is silence.** Measured: digital silence without a clip, a peak of -9.3 dBFS with one, an end that faded within 0.23 s.
- **D9 The crash case is tried only against the made-up MPC.** A real crash switches off all enhancements, and only the user can switch them on again.
- **D10 A report after a crash changes nothing on the MPC**: the minidump is copied, not deleted.
