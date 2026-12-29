# Follow-ups

Everything that has no spec of its own: ideas, small fixes, untested cases, open device questions. Each entry names where it came from. The order and the titles are in [ROADMAP.md](ROADMAP.md); the text is here.

A follow-up that grows gets a spec (`npm run new-spec`) and moves out of here.

## Ideas, not started

### Watch for new MPC versions automatically

The release notes of Akai (`https://www.akaipro.com/mpc-release-notes/`) cannot be fetched by a program, the page needs
JavaScript. Wanted (user, 2026-12-20): something that notices a new MPC version and its changes without the user
copying text, so that the Lua API reference, the file format and the script can be checked against it. Look at: the
version history of the official SDK (`refs/mpc-sdk`, `git pull`, `docs/mpc-software-history.md`), a feed or an API
behind the page, and a scheduled check that opens a note when something new appears.

### Raspberry Pi next to the MPC

Research: a small computer next to the MPC, e.g. a Raspberry Pi (user, 2026-12-20, only an idea, nothing checked): it
runs `mpc-mate` and an assistant (e.g. Claude), is connected to the MPC by USB and talks to the script over USB MIDI
(039), without the laptop. Open: which side is the USB device (the MPC has a USB MIDI gadget, `f_midi`, so the
Pi may be the host and need not register as one); what still needs SSH (the copy of the project, so the notes);
does the assistant run on the Pi with the model in the cloud; how does the user talk to it (phone, tablet, voice);
which model of the Pi is enough. Try with the laptop and a USB cable before buying anything.

### Write settings from the assistant

Write settings from the assistant (track transposition `SetTrackTransposition`, audio tuning); split off from 008 (user, 2026-12-20), not tried on the device. Needs a spec of its own.
Knobs of plugins: their values can be read from the project file ([055](specs/055-plugin-database/), 2026-12-29).

### History of project states

History of project states ("what changed since yesterday?"), maybe offline work on a project with the
assistant. No spec yet; removed from 003 as out of scope for v1 (003/D8, D10, 2026-11-30).

### Claude Desktop with the README config

Claude Desktop with the README config (absolute node path): connection and one question not tested yet.
Moved out of v1.1 by the user (2026-12-11). (Device test of #3, 2026-11-30)

## Gaps found in daily use

### Write clips on every track type

Now in [048](specs/048-write-on-every-track-type/) (2026-12-29).

`write_clip` refuses everything but plugin tracks (008/D12), because nothing else was tried on the device. Wanted (daily use,
2026-12-29): no limit by track type, drum kits first. For drum kits the notes are known (`padNoteMap` in the copy), so the
assistant could name pads (`A01`) instead of note numbers. Needs a device check per type (drum, keygroup, MIDI); an audio
track has no notes and stays refused. Also open: the drum plugins, refused as drum machines today. Needs a spec.

### Change notes in an existing clip

Now in [049](specs/049-change-notes-in-clips/) (2026-12-29).

Wanted (daily use, 2026-12-29): delete or change single notes in a clip of the user after asking, with undo; and hand over a
part recorded with Note Repeat to have it humanised (velocity, length, timing, notes left out). The API cannot return the
notes that are there, so a script cannot delete one of them directly (see [034](specs/034-write-sequences/requirements.md)). Two ways:

1. **Small step:** the tool reads the clip from the copy and writes the changed version into an empty slot. Possible for the
   assistant today on plugin tracks, but note by note; a tool that takes only the changes would save much. Keeps ADR 0004.
2. **In place:** delete the clip and make it again in the same slot. Loses what the script cannot write (e.g. automation), and
   changes [ADR 0004](docs/adr/0004-write-only-to-new-clips.md).

Drum kits need "Write clips on every track type" first.

Update 2026-12-29: a third way, the Clip Bridge deletes and replaces single notes as one undo step, by its documentation; not tried on
the Live III, and it runs inside the app ([029](specs/029-read-notes-from-app/requirements.md)).

### Read notes while the MPC plays

Now in [047](specs/047-reading-undisturbed/) (2026-12-29).

`get_material` refuses while the MPC plays (007/D6), so the user has to stop the music (daily use, 2026-12-29). The rule is a
precaution: saving during playback was never tried (006, 007). Ways: give the last copy with its age when nothing was
changed ("Save a copy only when something changed"); test `Save` during playback on the device; live notes (029).

### Written clip found in another scene

Now in [051](specs/051-clips-by-name/) (2026-12-29).

Daily use, 2026-12-29: `write_clip` reported scene 5 for a clip; later it lay in scene 3 with all its notes, scenes 4 and 5 were no
longer there, scene 6 was unchanged. Cause unknown. The script checks after `CreateClip` that the slot holds a clip and is
selected, so a move on the device is more likely than a wrong write; not proven. Do: when it happens again, read right
after the write and compare. The assistant should read again before it names a scene it wrote to earlier.

### Learn how a preset sounds and keep it

Now in [053](specs/053-learn-preset-sounds/) (2026-12-29).

Idea (daily use, 2026-12-29): the assistant knows only the name of a preset. It should find out once how the preset sounds and
keep that for every song: held or decaying, release time, sounding octave, bright or dark, a rhythm of its own; per track also
the frequency range and where tracks overlap. Open: can a preset be played and recorded from outside at all (`mpc.exporter`
crashed the app, 006)? Cheaper first step: the user says it once and it is kept ([018](specs/018-song-notes/requirements.md) is per
song, this would be per preset). Analysis of audio: [010](specs/010-mixdown-analysis/requirements.md).

### Operate the screen of the MPC over the network

Idea (user, 2026-12-29): the assistant takes over touch and keyboard for what the Lua API cannot do, first of all the name of a
scene. The SDK documents the protocol (`refs/mpc-sdk`, `features/protocols/screen-sharing`, beta, 3.10.1 or later): TCP port 7447,
picture, touch, mouse and keys, a password, and a Python example that takes a screenshot. Read only, nothing tried. Facts:

- Remote Screen and "Allow Remote Control" are switched on by the user on the MPC. Not encrypted: trusted network only.
- One client at a time: with the viewer of Akai open, the tool gets no connection.
- Keys have no Shift: capitals and special characters only by touching the on-screen keyboard.
- It costs computing power on the MPC while connected; dropouts are possible in a heavy project.
- Audio of the main output can be sent along ("Share Audio"): a possible way for "Learn how a preset sounds and keep it".

Kept in mind, not started (user, 2026-12-29): operating the screen is rather a hack. **Only looking** is the better first use: a
screenshot on request, no input sent. It could show what neither the file nor Lua gives: the settings of a plugin, the drum
chosen in a DrumSynth, the category of a preset in the browser, the sounding key of a pad (a question of 042), an open dialog.
Limits: only what is on the screen at that moment, and notes read from a picture are less exact than those of the copy.

For operating: Lua stays the first choice; the screen only for fixed, small procedures that check the picture or the copy after each
step, no free clicking. Risks: a firmware update moves buttons, a wrong tap changes the project, the user touches the screen at the
same time. Less tapping: `SelectRow` and `mpc.engineMode.RequestModeChange("Row Settings")` should open the window with the name field
by Lua (popup name from the SDK, not tried). First a trial: screenshot, then rename one scene in a throwaway project.

### Lua reference still lists the names of 3.10

`docs/lua-api/reference.md` still lists the names of 3.10 (`api.json` from the 3.10 binary): regenerate with the names of 3.11
(`mpc.filesystem` is new; the official SDK lists them; spec 030 is related). Left out of 037.

### Script installed but not loaded costs every read 10 s

A script that is installed but not loaded (not yet started, or the enhancement is off) costs every read 10 s; remembering that for a
while would help (007 review)

### Two processes writing the same copy

Two processes writing the same local copy at once can leave the `.xpj` of one beside the metadata of the other
(007 review)

### Lock wait for a copy has no limit

Waiting for the lock of a copy has no limit: after the Wi-Fi drops while a large copy is being sent, the next read
can hang until the old connection times out (007 review)

### State id in the source line

Now in [047](specs/047-reading-undisturbed/) (2026-12-29).

State id in the source line (`state 3f9a1c`), only when daily use asks for it; moved from the Follow-ups
(2026-12-11). Two saves within one minute look the same to the assistant; with an id a tool could answer
"unchanged" (like an HTTP ETag). (Device test of #3, 2026-11-30)

### Preset categories

Now in [052](specs/052-preset-category/) (2026-12-29).

Preset categories ("Bass Warm"), moved from the Follow-ups (2026-12-11): not in the project file. On the MPC
they are in the file names of `/synths/Synths/<plugin>/Presets/` (`0089-Bass Warm-Analog Thump Sub.xpl`), found
for 8 of 19 presets of the samples. Open: the other places (Jura, DrumSynth, Bassline, Native Instruments,
some OPx-4), duplicate names, whether `presetEdited` can be relied on. (Device test of #3, 2026-11-30)
Update 2026-12-20 (manual test of 008, user): the overview now names the preset of each track; the category is wanted
there. The SDK (`refs/mpc-sdk`, `features/code/plugins/docs/host-behaviour.md`) gives the scheme
`NNN-Group-Folder-Name.xpl` and the file `programNumber` is the index; on the device the AIR plugins have their
folders under `/usr/share/Akai/Content/Synths/<Maker - MPC - Plugin>/Presets/`, Homage and Feel It (Native
Instruments) have none: category unknown there.
Update 2026-12-29 (daily use): wanted again, this time for a preset of Homage, so exactly where no category is known.

### Automation

Automation, moved from the Follow-ups (2026-12-11): the overview only counts automation events (`parameter`
numbers unknown). Which parameters are automated, and does it change how a pad sounds? (Spec 017, 2026-12-06)
Writing it is [050](specs/050-write-automation/) (2026-12-29); the names of the knobs would come from
[055](specs/055-plugin-database/).

## B · Assistant interface

### Show all scene and clip names in the overview

Now in [051](specs/051-clips-by-name/) (2026-12-29).

Show all scene and clip names in `overview`, nothing filtered: the user refers to parts by name, and the
assistant sees name and notes side by side and can judge a misleading name better than a rule in the code.
The note that names may be defaults or copy leftovers goes into the `get_overview` tool description (always
sent, unlike the server `instructions`); wording still open, it must be general, not drawn from one project.
Changes the names decision in 012; touches 004. (Device test of #2, 2026-11-29)
Update 2026-12-29 (daily use): scene numbers in a conversation help little and go stale when clips move. Wanted besides: a clip
can be asked for by its name (`get_material` requires a scene), and every written clip gets a telling name (`name` in
`write_clip` is optional today).

## C · Device questions: still open

### 16 Levels

16 Levels: Tune stores 0.5 for the original pad and 1/240 more per pad (−3 to +12 seen); that a step is one
semitone is assumed. Velocity not recorded yet; the other types not tried. Then a spec to read the values (pitch
for keygroup notes, length for tuned drum hits). (Device session 022, 2026-12-11)

### Chop slices on the device (pointer)

Chop slices on the device: see "Unsorted" (021, test 6 of 022 postponed).

### Scale bug reported to Akai

(SDK 2026-12-20: the WAV key chunk `atem` cannot store the same seven scales either and writes `Chromatic`; so it
looks like a limit of the MPC, not a random fault. Not said for the project's Pad Perform.) The scale bug reported to Akai by the user (text in the conversation of 2026-12-11); a fixed firmware would make
"Chromatic" in the file mean Chromatic again.

## Unsorted

### Overview of the open project with less SSH, or none

Asked in the review of 035 (user, 2026-12-25): could `get_overview` run over USB MIDI alone? Not as far as known: the
script reads neither the name or path of the open project (`mpc.project` has none) nor files or notes. Two points:

- **`Read` on 3.11:** `mpc.filesystem` has `Read(path)` now, but by the SDK it drops spaces, tabs and line breaks. A copy is
  gzip and cannot be unpacked after that (tried on the laptop with four copies, 2026-12-25). Whether it is so on the
  device is Q2 of [040](specs/040-lua-api-probe/requirements.md). If it is, a small helper on the MPC would have to write
  the copy as base64 first (no spaces in it), as a script cannot start programs; the largest copy seen would be 503 KB, just
  under the 127 parts of 4000 bytes an answer holds. Built only when an overview without Wi-Fi is really needed.
- **No search for the open project:** every read lists the projects of all drives (`discover`), although the path in
  `CurrentProject` is nearly enough for the open one. Needed besides: the time of that file, the start of the app, whether
  the script is installed, and the name of the drive. Makes the code simpler; little time to win, as an overview on a young
  copy takes about 0.4 s over the kept connection.

### Smaller reviews: split a spec into parts that are reviewed one by one

Wanted (user, 2026-12-25, in the review of 035): no more reviews of this size, they are hard to follow. 035 came as one
branch of 43 files, about 3400 lines added and 1500 removed, although parts of it stand alone. The faster SSH (shared
connection, time limits: `ssh.ts`, `config.ts`) was even a commit of its own, 5 files and under 200 lines, and needed
nothing of the rest. Settled with the user (2026-12-25), to be tried on the next spec:

1. After "build it" the assistant shows the **parts**: a few lines with files and order. A small spec is one part, and all
   stays as it is today. More than about 5 parts mean that the spec is too big.
2. Per part: build, tests green, AI review of this part only, then difit for the user. The comments are worked in before the
   next part starts.
3. At the end one hand test, a short diff with the fixes from it, and **one pull request per spec**. A part that all others
   stand on is tried on the MPC at once (in 035: the USB MIDI port).

What only works together stays one part. Aim: a review in one sitting, as a first guess up to about 400 changed lines
without tests. 035 could have been: faster SSH; `midi.ts`; commands over MIDI with the script; writing by track name.

**First with the user in every step, later automated** (user, 2026-12-25): the user reviews each part at first; stage by
stage an AI takes over. To know when a stage is ready, write down per part what the user found and the AI review did not
(ideas of the assistant, still open: hand over a stage when several parts in a row show nothing new; keep the user for
the cut of the parts, for code that writes on the MPC, and for the merge).

First try: the next spec with more than one part; 041 is a single part. Then change `CONTRIBUTING.md` (Review),
`docs/workflow.md` and the template of `design.md`.

### Save a copy only when something changed

Now in [047](specs/047-reading-undisturbed/) (2026-12-29).

Found in the review of 035 (user, 2026-12-25): does every reading tool have to save a copy? Today a copy older than
`copyMaxAgeSeconds` (30) is taken again, which blocks the screen of the MPC for a moment, also when nothing was changed.
Idea: the script tells the number of undo steps (`mpc.commandManager.NumCommands()`, with `CanRedo()`, as undone steps
count too); if it is the same as at the last copy, in the same project and start of the app, the copy is used again,
perhaps also while the MPC plays.

First a test on the device: does every change count as a step (notes, mixer, a knob in a plugin, pad settings, tempo,
recording, names)? Where it does not, the old copy would be given as current, which 007 rules out. Needs a spec. The test is
Q4 of [040](specs/040-lua-api-probe/requirements.md). Known already: an undo followed by one new change gives the same number
as before ([033](specs/033-copy-without-samples/requirements.md)), so the number at the last copy is not enough; the script
would have to notice the undo in between.

Update 2026-12-29 (daily use): the saving disturbs. The sound goes on, but a dialog appears for a moment and the MPC cannot be
operated meanwhile. Cheap relief until then: a higher `copyMaxAgeSeconds`, at the price of older data.

### Is project.BPM the tempo of the selected sequence

No: by the SDK `project.BPM` is the tempo of the sequencer, `mpc.currentSequence.GetBPM()` that of the current sequence
(looked up 2026-12-25, not measured). Left to do: `state` reads the second one as well and names it, instead of only
"project tempo"; compare both once in a project whose sequences differ in tempo (009, Q1)

### Current state lost when a save takes longer than 60 s

Current state: lost when a save takes longer than its 60 s, though the journal has the line already (009 review, 2026-12-20)

### Overview and current state wait for each other

Current state: an overview on a young copy and `get_current_state` at the same time wait for each other, close to the 3 s
of the overview line; share one reading if T5 of the hand test shows it (009 review, 2026-12-20)

### Take back with DeleteClip

008: take back with `DeleteClip` instead of, or after, the undo. Now `take_back_clip` goes back in the history to the
position before the write and refuses after any other change (Undo, a change by the user, a restart of the app);
the clip then stays, though the user still wants it gone. The clip is ours, so deleting it by `DeleteClip` (one
undo step, works: device check of 008) would do when the history changed, if the slot still holds the clip that was
written (record of column, row, number of events). Risk: the user has edited that clip meanwhile. Open is only the
decision when to delete and when to refuse. User (2026-12-20), not tried now.

### Split src/source.ts

`src/source.ts` holds more than its name says: `resolveSource` (where the project comes from: a local file, a
saved project on the MPC, a copy of the open one), the types `Deps` and `ResolvedSource`, `formatTime` and
`formatAge`, `listProjects`. A split (`resolve-source.ts`, time formatting apart) would make the names fit. Found in
the difit review of 008, user (2026-12-20); twelve files import it.

### Gather the texts of the tool in one place

The texts of the tool are spread: `messages.ts` holds the refusals, but `write.ts` throws its own wording for
invalid input (`invalid("...")`), `render.ts` and others have theirs. Gather them in one place (for the texts with
parameters a module of functions, as `messages.ts`, keeps the types checked; a `.json` or `.properties` file would
only pay if a second language comes). Found in the difit review of 008, user (2026-12-20).

### Launchers

Launchers (SDK `features/code/launchers`, beta, MPC 3.11; ideas of 2026-12-20, nothing built). A launcher is a
folder with `launcher.json` and a shell script that runs as root from a tile in the mode menu; it has no Lua API,
no screen and gets no result back. Ideas: (1) install the script from a USB stick with a tap, for users without
SSH (the main gain for other users); (2) tiles as buttons for our script by writing the command file it reads
(`reload`, save a copy), useful at the MPC without a laptop, see vision 036; (3) a tile that copies journal and crash
reports to a stick for bug reports. Test first, on the device: a "hello" launcher writes a line to
`/tmp/mpc-mate/command.lua`; does the script see it (the launcher runs in its own systemd unit, `/tmp` may differ)?
Security: a launcher runs as root without a prompt, say so in the README before offering one.

### SDK: a clip with its own time signature

SDK: a clip carries its own `timeSignatureList` (clip version 3); we read only the sequence's time signature.
Check on the projects whether a clip has its own and whether the bar numbers are then wrong.

### SDK: show MIDI automation

SDK: show MIDI automation (ids 0 to 127 are CC numbers, 128 pitch bend, 129 channel pressure, 130 program change,
131 poly aftertouch) instead of only counting it; the other ids stay unknown.

### SDK: hidden backup folder while the MPC saves

SDK: while the MPC saves, the old project is moved to a hidden `.MPC_tmp_backups` next to it; `find` in
`src/device.ts` descends into it and could list that copy as a project. Check what `list` shows during a save.

### SDK: sliceInfo End is exclusive

SDK: `sliceInfo.End` is "exclusive" there, we count the last frame (`End` − `Start` + 1, spec 017, measured on a
WAV). One frame of difference at most; look when a length is checked to the sample.

### SDK: does project.Load take .mpcpattern or .mid

SDK: the Lua `project.Load` takes a file path; whether it takes a `.mpcpattern`, `.mid` or `.xtk` like the file
browser does is not documented (see "Write a part as a file"). Device check: Q6 of
[040](specs/040-lua-api-probe/requirements.md), parked.

### 007: every device error becomes saving failed

007: every device error of the channel becomes `saving failed / ask again`, also lasting ones (`mkdir /nvme/mpc-mate`
fails, the SSD is full, `stat` fails). Add the `stderr` to the message or a reason of its own. (AI review of 007,
2026-12-20)

### 007: no check of free room on /nvme

007: no check of free room on `/nvme` before the copy (up to 470 MB there, next to the user's MPC Documents).
`df` in the shell script, refuse when it is too little; or 033. (AI review of 007, 2026-12-20)

### 007: connection lost without a FIN

007: a connection lost without a FIN (Wi-Fi gone) lets the shell on the MPC run on for up to 70 s, then `cat`
blocks until TCP gives up; lock and copy stay meanwhile and other calls wait. Belongs to "lock wait without
limit"; only read from the code. (AI review of 007, 2026-12-20)

### Write a part as a file instead of note by note

Write a part as a file instead of note by note: `LoadTrack` and `LoadSequence` of the Lua API load `.xtk` and `.sxq`
files, and the app also knows `.mid` and `.mpcpattern`. Could take one undo step, or change notes that are already
there. Nothing tried. Look at it when 007 and 008 run, as an improvement. (User, 2026-12-12)
Update 2026-12-20 (SDK): `.mpcpattern` is documented (JSON, notes with probability, ratchet, modifiers, CC, pitch bend,
960 pulses per quarter, loading replaces all events of the current clip in one undo step), and 3.11 adds
`mpc.filesystem.Write`, so the script could write the file itself. Open: does `project.Load` take it.

### Assistant takes the estimate as the song's key

The assistant takes the estimate D# minor as the song's key and calls a scene with an unread tag by the scale
in its name (024 conversation tests, before and after). Ideas: an overview line for an unread scene tag, and a
stronger "Chromatic: one of seven scales" wording. (2026-12-11)

### Key tag with a flat root names notes in sharps

A key tag with a flat root names the scale's notes in sharps (024/D7):
`key Eb Major (sequence name: D# F G G# A# C D)`. Spell the notes as the root is written, or add `= D#`. (AI
review of 024, 2026-12-11)

### hoistLegends finds grids by their line text

`hoistLegends` (024/D4) finds grids and note lists by their line text; let `renderEntry` say what it rendered.
(AI review of 024, 2026-12-11)

### Changed host key hint with an SSH alias or port

Changed host key hint (020/D4) names `ssh-keygen -R <host name>`. With an SSH config alias or a port other than
22, `known_hosts` holds the real host name or `[host]:port`, so the hint removes nothing. Resolve the target with
`ssh -G <host>` or mention the cases. (Code review of 020, 2026-12-11)

### Chop slice with End not after Start

A Chop slice with `End` not after `Start` in the WAV's `atem` chunk ends the slice list (021): valid slices
after it are then reported as "not in the sample file". Length stays unknown either way, only the reason is
wrong. Keep holes instead (`slices[i]` undefined). Not seen in any Bible WAV. (Code review of 021, 2026-12-11)

### Chop slices on the device: manual test 3 of 021

Chop slices on the device: manual test 3 of 021 postponed. Chop a loop non-destructively into 4 slices on the
MPC, save, and check the lengths the tool gives against Chop Mode and by ear. (Manual test of 021, 2026-12-11)

### notes fit puts one scale first

"notes fit" groups scales with the same notes (`B Major = G# Natural Minor = C# Dorian …`) and puts first the one
whose root the bass plays most (by length): the bass often marks the root, not a rule. Today the five places
fill up with names of the same notes. (Build of 023, 2026-12-11)

### Note Off pad cut at the loop end

A Note Off pad whose note is cut at the loop end: whether the MPC starts it at the loop end; shown as unknown
(023/D1). Device check: Note Off pad, note over the loop end of a looped clip. (Requirements review of 023)

### Notes past the end of a clip with loop off

Notes past the end of a clip with loop off, of an Arrange clip and of a sequence loop: cut or not? Only a looped
scene clip was checked (023/D3). (Spec 023)

### Ratchets on a note cut at the loop end

Ratchets on a note cut at the loop end: written or played length divided? (023, non-goal)

### Scales not saved one by one in 022

Scales not saved one by one in 022 (Major, Pentatonic Major and Minor, Lydian, Mixolydian, Locrian) and the
notes of Blues as the MPC plays it. (Device session 022)

### script install restart: what it does not notice

`script install --restart` does not notice an app that stops more than 5 seconds after the script loaded, and
`remove --restart` none that restarts again and again. That the app loads neither a `.lua` without its `.ini` nor an
incomplete file is assumed, not tried. (Reviews of 026, 2026-12-12)

### Formatter for the Lua code

No formatter or linter is configured for `src/mpc/`; the style is held by habit only, e.g. short guard clauses on one
line (`if ok then return value end`). Research first what is common for Lua (user, 2026-12-25): which formatter and
style guides are widespread, how they treat one-line `if`s, whether the firmware's Lua version is supported. StyLua is
a candidate with the option `collapse_simple_statement` (from memory, not checked). Then decide and format.

## Under observation

### Touchscreen lag

during tool calls (003/D18). Known: polling `find` caused it once (2026-11-29); no lag noticed
during `list` and `overview` since, no `libinput … lagging` line in the journal of the boot of 2026-11-30. Not
known: several MCP tool calls in a row while the screen is in use; without touches the message cannot appear, so
an empty log proves nothing. Check: swipe for 20 s during repeated tool calls, then
`journalctl -b | grep -i lagging`. (Device test of #3)

### Clip ranges shown as unknown

(019/D4a): loop start at or after loop end, start at or after loop end with
loop on, start at or after the clip end with loop off, an Arrange clip that starts after bar 1. Known: none
occurs in the sample projects. Check: when one shows up, compare on the device what plays. (Spec 019)

### list with a second external drive

: drive names and numbering with two drives. Known: the two code gaps
are fixed in the cleanup PR (Follow-ups A). Not known: real behaviour with two drives. Check: plug in a
second drive, run `list`. (Device test of #2)

## Settled

### Notes across a range boundary

Notes across a range boundary: a note is cut at the loop end; a note that starts before the clip start does not
sound.

### Scales the MPC does not save

Scales: the notes of all seven missing scales are known. The MPC loses Blues, Flamenco, Gypsy, Hungarian Gypsy,
Persian, Major Bebop and Whole Tone on save: the file holds "Chromatic" and the project reloads with Chromatic.
Aeolian is saved.

### Note Off with Pad Loop

Note Off with Pad Loop: plays once after release, no loop.

### Polyphony 1

~~Polyphony 1: does one voice cut like mono?~~ Not a real case: the pad has one field, Mono, Poly or 2–32 voices
(UG pp. 215–216). In 88 Bible, sample and cached projects, Mono is stored as `polyphony` 1 with `monophonic`
true, Poly as 0, 2–4 as such; `polyphony` 1 with `monophonic` false does not occur. (Build review of 017,
2026-12-11)

### Official SDK compared with our docs

The official SDK ([inmusic-software/mpc-sdk](https://github.com/inmusic-software/mpc-sdk), MPC 3.11; a local copy lies in `refs/mpc-sdk` next to the repo) compared with [docs/lua-api](docs/lua-api/reference.md) and
[docs/xpj-format.md](docs/xpj-format.md) (2026-12-20): the Lua API agrees (new there: `mpc.filesystem` with
`Write`, `Read`, `Delete`, `FileSizeMB`, and `mpc.tui.Open`); `xpj-format.md` corrected (`LoopMode` 2 is ping-pong, 3
reverse; program types 7 Send and 10 Input; song items; MIDI automation ids; modifier names). The SDK has **no
function that reads events**; a request went to inMusic (see 029). Open from the comparison are the entries below
marked "SDK".

### After the update to 3.11

After the update to 3.11: unsigned scripts load, switching the enhancement off and on reloads them; built in 037.
`~/.config/mpc-mate/salt` on the machine of the user is no longer read and can be deleted.

### Two tracks with the same name

Two tracks with the same name do not occur: the MPC numbers equal names itself (manual test of 008, 2026-12-20), so the
functions of `mpc.tracks` that want a name reach the right one.

### Second way to the script over MIDI (now 039)

A second way to the script over MIDI (user, 2026-12-20, only an idea, nothing checked): a command and its answer as SysEx
over the MPC's USB MIDI ports instead of SSH and the journal; it could make `state` take milliseconds. Open: does the
laptop see the ports, does the script receive reliably, and is a second access next to SSH worth keeping up.

Done with 035 (2026-12-25): it is the only way for commands now, SSH carries the files.

### Selected clip and track in the overview

Done with [009](specs/009-live-state/requirements.md): the current state names the selected clip and track (checked in the code, 2026-12-29).

The overview names the selected clip and track, and they can be asked for directly (daily use, 2026-12-12: "what
is in the clip I have selected?" could not be answered). The project file has `currentTrackIndex` and
`currentClipRow`, meaning not checked

## Radar

Good to know, perhaps some day: nobody works on it and it has no line in the roadmap. Each entry names the occasion to
look at it again; then it moves up to the follow-ups or goes away.

### Messages to the script on the DIN ports

Whether the SysEx messages between the tool and the script also come out of the DIN MIDI ports of the MPC was not checked
(035/Q3). Occasion: a device on a DIN port behaves strangely, or such a device is connected for another test.

### Commands on macOS and Windows

The commands over USB MIDI work on Linux only (035/D6). On macOS and Windows they need a MIDI package for Node. Wanted
later (user, 2026-12-20).

Occasion: somebody wants to use the tool there.

### SDK as a git submodule

SDK as a git submodule (decided 2026-12-20: not before it is needed): add `inmusic-software/mpc-sdk` (3.4 MB, MIT)
with the first test that reads it, e.g. every `mpc.` call of our script must exist in the SDK's
`api-reference.md`, so that a firmware update turns it red when inMusic renames something. Then also: the
checker of [Checking the controller script](docs/development.md#checking-the-controller-script) in CI, and
`submodules: true` in the workflow. Command: `git submodule add --depth 1 <url> vendor/mpc-sdk`.

Occasion: the first test that needs the SDK.

### Minify for Lua device scripts

Minify for Lua device scripts: 025/D3 copies the source as it is. Only if measuring shows that comments or size
cost something on the MPC: an optional step with an existing tool in front of the build (LuaSrcDiet runs with
`lua5.4`, no JavaScript needed). (Review of 025, 2026-12-11)

Occasion: a measurement shows that the size of the script matters.
