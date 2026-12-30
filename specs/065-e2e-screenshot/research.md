# 065 E2e screenshot: research

2026-12-30, MPC Live III, firmware 3.11.0.12. Finished, except where marked. Trial code: local tag
`archive/065-e2e-screenshot`, `specs/065-e2e-screenshot/tools/` (`run.sh`, `screen.ts`, `listen.ts`, `api.ts`, `mpcapi.lua`; `fake.ts` checks the client
without an MPC). Protocol: SDK, `features/protocols/screen-sharing/`.

## For each expectation

- **E1 See: yes.** 1280 × 800, first still picture after 1.1 to 1.4 s, also with a dialog open. Scaled to 0.5 every number was read correctly;
  at 0.35 a 4 was read as a 6. No library needed: Node has zstd and PNG packing, LZ4 is a few lines.
- **E2 Operate: yes.** Opened the test project by touch and renamed a track; the script saw both. Keys give lower case only, capitals need
  the on-screen keyboard. Dragging a fader in the Track Mixer works (-7.02 to -12.7 dB); a drag on the tempo only selected the field.
- **E3 Hear: yes.** With Share Audio on, the stream arrives without gaps (44,100 Hz, stereo, 16 bit). The clip on `Lead`, launched with
  `mpc.clipMatrix.TriggerClip(2, 1)`: before it digital silence, while it played a peak of -9.3 dBFS, after the stop 0.23 s of fading, then
  silence again; the user heard it too. Notes over USB MIDI (ports 1 and 2) stay silent, cause unknown: a check plays a clip instead.
- **E4 Picture of a failure: yes, except after a crash of the app** (below). Then the error report takes its place (user); E4 still has to say so.
- **E5 Say why it does not start:** seen so far: port 7447 closed, wrong password, no audio offered (Share Audio off), a dialog open, Controller
  Mode (the drives are then at the computer, no script and no port 7447). "Allow Remote Control" off cannot be seen in the protocol (SDK).
- **E7, E8 Script interface: yes for reading.** 1303 of 1308 functions exist and all 89 properties; missing are the four of `mpc.filesystem` and
  `mpc.tui.Open`. 241 reads and calls without an error, 13 s in all: [output-api.txt](output-api.txt). Functions that change something were not called.

## The crash

- `mpc.force.pads.IsPressed(0)` ends the app (SIGSEGV at `MPC+0x1bcb170`). The function counts from 1, takes 1 off and does not check: 0 becomes
  4294967295, and the address calculated from it is the one in the minidump. Not a matter of speed.
- `Velocity` in the same table is built the same way (read from the code, not tried). `mpc.controlSurface.pads.IsPressed(0)` did not crash.
- **After the crash the MPC shows "Your MPC recovered from ERROR" and all enhancements are off**, also Remote Screen and Unverified Controller Scripts.
  Until the user switches them on by hand there is no picture and no script. Nothing in the journal says so.
- The minidump lay in `completed`, so it was presumably sent to the maker.

## For the requirements

- Decided by the user ([decisions.md](decisions.md)): the pass calls only what is in `output-api.txt`, the rest is only looked up; a new function is tried when a
  spec needs it, with a valid index. The user had accepted a crash and restart, not setting up the enhancements again.
- Waiting for a still picture needs a limit: with the on-screen keyboard open the cursor blinks for ever.
- `CurrentPopup` says `Track Settings` also while the on-screen keyboard covers it: only the picture shows the keyboard.
- Pictures stay local and are never committed: song names, and Preferences > Enhancements shows the password in plain text.
- The password in `.env` had a space in front: trim it. After failed logins the MPC refuses for some seconds.
- One client at a time (SDK).

- Launching: columns count from 0 (0 is the first track), rows from 1; row 0 is the arrangement. Stopping: `StopAllClips` and `mpc.sequencer.Stop`.
- Screens: `RequestModeChange` opened Clip Matrix, Arrange, Grid View, List Edit, Track Edit, Pad Mixer, Track Mixer and Main Mode, 1 to 2 s each
  until the picture was still; `CurrentMode` names the screen. An unknown name does nothing. By touch it is unreliable: a tap on Clip Matrix ended in
  the Track Mixer (cause unknown).
- The switches lie in `/data/Settings/MPC/MPC.settings` as `Enhancements.<name>`, 0 or 1, also `RemoteScreenAllowControl` and `RemoteScreenShareAudio`.
  The passwords lie in the same file in plain text: read only the names needed.
- `Pads` in the bar at the top switches the real pads between 4x4 and 8x8: not a harmless tap.

## Not tried

- The smallest scale between 0.35 and 0.5; the volume knob against the recorded level.
