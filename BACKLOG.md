# Backlog

Everything that has no spec of its own: ideas, small fixes, untested cases, open device questions. Each entry names where it came from. The order and the titles are in [ROADMAP.md](ROADMAP.md); the text is here.

A follow-up that grows gets a spec (`npm run new-spec`) and moves out of here.

## Waiting for an API update

What the official script API of the MPC cannot do and we do not work around (user, 2026-12-30). Look through this list after a
firmware update.

- **Peak level of a track.** The mixer shows it next to the fader, a script cannot read it. Would let the assistant say which
  track is too loud or too quiet ([060](specs/060-read-mix/decisions.md)).
- **Notes of a clip.** No function returns them; they are read from a copy of the project
  ([029](specs/029-read-notes-from-app/intent.md)).
- **Colour of a single clip.** No `SetClipColour`; scene and track can be coloured ([045](specs/045-tidy-clips-and-scenes/requirements.md)).
- **Settings of the knobs of an effect.** Only name, order, on/off and preset can be read ([060](specs/060-read-mix/decisions.md)).
- **Preset of a track that is not selected.** `PluginPresetName` exists for the selected track only
  ([058](specs/058-all-tracks-at-a-glance/decisions.md)).

## Ideas, not started

### Give repeated bars once in `write_clip`

A field `repeats` beside `notes`: source bars, first bar of each copy, and per entry what differs (`without`, `transpose`). The assistant then spends no tokens on
bars that repeat. In the tool, so that it works with every MCP client. Worked out in [056](specs/056-longer-clips/decisions.md) (D11, D14) and taken out of it (D30,
user, 2027-01-02).

### Copy a scene with changes

The assistant copies a whole scene and changes parts of it. Only an idea of the user (2027-01-01), not thought through; not part of
[056](specs/056-longer-clips/requirements.md), which copies single clips.

### Compare a changed clip with the original

The new version of a clip next to the original in a free scene, then the user decides which one stays
([049](specs/049-change-notes-in-clips/decisions.md), D5 and D15, user, 2026-12-30). The trial clip is deleted only if
the tool made it and it is unchanged.

Occasion: Undo and the kept original are not enough to judge a change.

### Change notes in Arrange clips

Changing the notes of clips in the Arrange, too ([049](specs/049-change-notes-in-clips/decisions.md), D16 and Q5, user,
2026-12-30). Open, on the MPC: can notes be loaded into an Arrange clip at all? Loading was tried into the clip matrix
only.

Occasion: a recording went into the arrangement and should be changed there.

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

### Search the presets of the MPC

Something like "init preset db" (user, 2026-12-29, moved from 055): the assistant can also propose a preset ("a bass I have not used
yet"), not only name those of the song. After [052](specs/052-preset-category/intent.md), which reads the names and categories (about 10,400
factory presets). A sound such as "warm" is only found if the name or the category says it, otherwise it needs
[053](specs/053-learn-preset-sounds/intent.md). Open: how the list stays current, as a new expansion moves positions.
The user has favourite presets on the MPC, they should be read as well (user, 2026-12-29). Not checked: where the MPC keeps them.

### Knobs of a plugin

For the drum synth the assistant can tell what the knobs that matter do and how they are set in the song (user, 2026-12-30, taken out of
[055](specs/055-plugin-database/decisions.md) for a spec of its own later). [061](specs/061-change-settings/intent.md) needs it before it can turn
knobs of plugins. Known: the project file names each knob and says where its value lies in the plugin state ([format](docs/xpj-format.md)). Open: what
a value means in the unit of the screen, and whether other plugins have the same names.

Occasion: 061 is to change knobs of plugins, or the user asks how a sound is set.

### Open a project on the MPC from outside

The user asked the assistant to open a project for them (device check of 052, 2026-12-29); `mpc-mate` has no way to do it. Not checked:
whether the Lua API offers it, and what happens to unsaved changes of the open project.

### Save and current project through the Lua API

Saving, asking which project is open and the like should go through the script (Lua API) instead of SSH (user, 2026-12-29). Saving
already does: the script calls `mpc.project.Save`. Which project is open is still read over SSH from `CurrentProject`. Not checked:
whether the Lua API names the open project (no such entry under `mpc.project` in the reference) and whether the files of a copy can
come back without SSH.

### Category of effect presets

[052](specs/052-preset-category/requirements.md) shows the category of instrument presets only; effects are to follow (user, 2026-12-29). Same way,
the file names on the MPC. Most effects have no category: leave the hint out there instead of "category unknown". Open: the preset
"Orchestra" (Channel Strip, Limiter, Reverb) has no file of that name.

### History of project states

History of project states ("what changed since yesterday?"), maybe offline work on a project with the
assistant. No spec yet; removed from 003 as out of scope for v1 (003/D8, D10, 2026-11-30).

### Claude Desktop with the README config

Claude Desktop with the README config (absolute node path): connection and one question not tested yet.
Moved out of v1.1 by the user (2026-12-11). (Device test of #3, 2026-11-30)

### Server at home, used from phone or tablet

`mpc-mate` runs around the clock at home and is used from a phone or tablet (user, 2026-12-20, a goal of the project, some day).
Today `mpc-mate mcp` speaks stdio only, on the computer of the assistant. Needed: an HTTP transport, a login (the server can write
to the MPC), a small computer that stays on in the Wi-Fi of the MPC, and a way there from outside.

### Melody candidates from models that generate notes

Models that generate notes propose melodies that fit the context of the project, the assistant sorts them (user, 2026-12-20,
after 008). Two cheap tries first: does `project.Load` take a `.mid`, and is the output of MIDI-GPT or Text2midi good enough.
The licence of MIDI-GPT is contradictory (MIT on GitHub, CC-BY-NC on Hugging Face), to be settled before it is used.

### A second agent that answers questions about the code in Design

The agent that writes the design asks another one how the code is today and gets a short answer with file and line; only decisions and reasons go into
`design.md` (user, 2026-12-30).

Occasion: the design step is measured and reading code is a large part of its context.

## End-to-end test

Improvements to our own test framework (`npm run e2e`), collected in one place (user, 2026-12-30).

### A way of checking for every criterion

Every acceptance criterion names how it is checked, the spec review looks at it again, what `npm run e2e` cannot do
yet is built first ([build.md](docs/process/build.md#end-to-end-test)). Today the test covers install, writing, copying, refusing, taking back, screen, sound and the
script interface; reading, output and network are missing (review of the workflow and user, 2026-12-30).

### The first tap on the menu button sometimes has no effect

In the group Screen of `npm run e2e` the first tap on the menu button in Main Mode sometimes opens nothing, although it goes to the right
place ([065](specs/065-e2e-screenshot/requirements.md), Outcome; failed in two of four full runs of part 6, 2026-12-30). Cause not found. Both
failed runs tapped about 2 s after the screen was connected, not tried whether that matters. A second tap in the check would make it pass, but
could hide a real failure.

Occasion: a whole run of the end-to-end test fails without anything being wrong in what it checks.

### The Screen group relies on what the MPC remembers of its screen

The MPC keeps which tab of Main Mode is selected and how far Track Settings is scrolled, also over loading the test project. With the tab "Arrangement"
the pencil opens another menu, and scrolled down there is no name field: the group Screen of `npm run e2e` fails ([056](specs/056-longer-clips/requirements.md),
Outcome, 2027-01-02). The group should select the track tab and scroll up before it taps.

Occasion: the next spec that touches the end-to-end test, or the next release run.

## Ideas with a spec folder

From the time before ideas had to be approved first. When one is taken up: `npm run new-card -- <number>`, write `intent.md`, and take
the entry out of here and out of the roadmap.

### 001 Secure SSH access

Developer mode of the MPC opens SSH without a password; fine at home, not on foreign networks. Before the next trip. [Spec](specs/001-secure-ssh/)

### 010 Mixdown analysis (v4)

Assess a mixdown: levels, frequency balance, stereo, loudness. [Spec](specs/010-mixdown-analysis/)

### 011 Performance on the device

Touch the MPC as little as possible while it runs: faster answers, no load on the device. [Spec](specs/011-performance/)

### 013 Content-based naming of clips and scenes

The assistant names clips and scenes after what is in them. [Spec](specs/013-content-based-naming/)

### 014 Shared notation for ideas

A compact, shared way to write down musical ideas, if practice shows that it helps. [Spec](specs/014-shared-notation/)

### 018 Song notes for the assistant

The assistant keeps facts about a song that are not in the project file, across conversations. [Spec](specs/018-song-notes/)

### 031 Load test: our changes do not disturb the MPC

A test that can be repeated shows whether our changes disturb the MPC. On hold until the setup of the user suits it (2026-12-26). [Spec](specs/031-load-test/)

### 033 Copy without samples

A copy of the open project without its samples, so that saving is quicker. 031 shows first whether that is needed. [Spec](specs/033-copy-without-samples/)

### 034 Write sequences

The assistant writes into sequences, not only into clips (idea of the user, 2026-12-20). [Spec](specs/034-write-sequences/)

### 036 Release versions

One release version and a changelog. Parked until someone else wants to use the tool (2026-12-26). [Spec](specs/036-release-versions/)

### 038 End-to-end tests on the device

The AI runs tests itself against the real MPC (idea of the user, 2026-12-20). [Spec](specs/038-e2e-on-device/)

## Gaps found in daily use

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

### SMB file server of the MPC

The MPC has a file server of its own (Preferences > Enhancements, `SMBShare`, with a password; off on the test device). Hint of the
user, 2026-12-30. Not tried. Possibly a way to the files for users without SSH; for us SSH does the same already.

### Two processes writing the same copy

Two processes writing the same local copy at once can leave the `.xpj` of one beside the metadata of the other
(007 review)

## C · Device questions: still open

### 16 Levels

16 Levels: Tune stores 0.5 for the original pad and 1/240 more per pad (−3 to +12 seen); that a step is one
semitone is assumed. Velocity not recorded yet; the other types not tried. Then a spec to read the values (pitch
for keygroup notes, length for tuned drum hits). (Device session 022, 2026-12-11)

### Scale bug reported to Akai

(SDK 2026-12-20: the WAV key chunk `atem` cannot store the same seven scales either and writes `Chromatic`; so it
looks like a limit of the MPC, not a random fault. Not said for the project's Pad Perform.) The scale bug reported to Akai by the user (text in the conversation of 2026-12-11); a fixed firmware would make
"Chromatic" in the file mean Chromatic again.

## Unsorted

### A long answer of the script arrives cut off

Measured with 051/T1 (2026-12-30, firmware 3.11.0.12): SysEx parts sent one right after the other are lost after about 4000 bytes. `send` in `mpcmate.lua` sends them
that way, so an answer of more than one part does not arrive (today's answers are short; the list of started clips could grow that far). Sent over the timer 20 ms apart
they arrive complete. Occasion: 051 needs it for the names of all clips.

### When the user reads the code, and when not

Idea of the user (2026-12-29, 046): not every build needs a code review by the user; which rules decide it, and how does the decision stay
traceable? Looked at first: all 47 comments of the user in 13 specs, 2026-11-30 to 2026-12-25 (sorted by the assistant).

| What became of the comment                                      | Number |
| --------------------------------------------------------------- | ------ |
| Structure or behaviour changed, or a spec of its own (047, 056) | 9      |
| Follow-up                                                       | 7      |
| Better names, easier to read                                    | 14     |
| Leftovers removed                                               | 3      |
| Explained or corrected in the docs or a comment                 | 10     |
| Nothing                                                         | 4      |

- The 9 are in 5 of the 13 specs (025, 026, 028, 008, 035). About 6 of them could have come up in the requirements or the design: a
  home-made parser, a generator in the wrong place, a limit without a reason.
- No comment was about a plain programming error; those came from the AI review, the tests and the device.
- In 041 and 046 the user turned the concept over in the idea, which no code review would have done.

Decided on 2026-12-29: the user reads "Chosen way" of the design when the architecture changes ("Definition of Ready" in `CONTRIBUTING.md`), and
the assistant decides whether the code review is needed ("Is the code review needed?" there).

Still open:

- Should the AI review also look at names and readability, the largest group above?
- Should about every fifth review that is left out be done anyway, to see whether something is missed? The process log says read or left out, and
  whether an error came up later.

### A card taken again without a note can be released by the hook

From the AI review of 063 (2026-12-29). The hook that gives a card back compares only the name on it. If a card is released and taken again
under the same name by somebody who leaves no line in `holds.jsonl` (a person at the terminal, a worktree older than 063), the end of the
first conversation releases it. Then the new holder takes it again.

Also from there: a card archived and restored by the same conversation keeps its name and is not given back by the hook; a command that
takes several cards and fails on one notes none; an earlier step that grows by a few cents is compared again with today's average and can
raise a late alert.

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

### SDK: hidden backup folder while the MPC saves

SDK: while the MPC saves, the old project is moved to a hidden `.MPC_tmp_backups` next to it; `find` in
`src/device.ts` descends into it and could list that copy as a project. Check what `list` shows during a save.

### SDK: sliceInfo End is exclusive

SDK: `sliceInfo.End` is "exclusive" there, we count the last frame (`End` − `Start` + 1, spec 017, measured on a
WAV). One frame of difference at most; look when a length is checked to the sample.

### hoistLegends finds grids by their line text

`hoistLegends` (024/D4) finds grids and note lists by their line text; let `renderEntry` say what it rendered.
(AI review of 024, 2026-12-11)

### Chop slice with End not after Start

A Chop slice with `End` not after `Start` in the WAV's `atem` chunk ends the slice list (021): valid slices
after it are then reported as "not in the sample file". Length stays unknown either way, only the reason is
wrong. Keep holes instead (`slices[i]` undefined). Not seen in any Bible WAV. (Code review of 021, 2026-12-11)

### Chop slices on the device: manual test 3 of 021

Chop slices on the device: manual test 3 of 021 postponed. Chop a loop non-destructively into 4 slices on the
MPC, save, and check the lengths the tool gives against Chop Mode and by ear. (Manual test of 021, 2026-12-11)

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

### A fresh session for every approval

Idea of the user (2026-12-29): a file that goes to the user for approval is opened by a fresh session, which also reacts when the
file is closed. On OK it ticks the box and hands the next step to the session that hands out the work.

- Write everything decided into the files first, the new session does not know the conversation.
- Which files: only `intent.md` has to be approved today. Proposal of the assistant: bind the rule to "a file goes to the user
  for approval", not to a file name; not for "show me". Not decided.

### script install with source and target

`script install` takes the script file but no target: it always replaces the folder of `mpc-mate` in `Devices`. Wanted
(user, 2026-12-29): arguments for source and target, so that a second script, such as the trial script of a research,
is installed and removed by the CLI instead of copied by hand (seen in the device session of 040).

### A copy takes away the warning about unsaved changes

Important, probably a bug: to be taken up as a spec of kind `bug`. After `mpc.project.Save` to another file the MPC loads a project without asking about unsaved changes
([038](specs/038-e2e-on-device/requirements.md), T9). That probably holds for every copy `mpc-mate` makes. Not tried: whether the MPC still asks
when a song is opened by hand after a copy, and whether AutoSave still runs. If it does not ask, the user has to be told; the
end-to-end test, too, says nothing when it stops after its safety copy (AI review of 038, 2026-12-29).

### End-to-end run: save to a file of its own before the first loading

Low priority. A run can stop at the dialog of the MPC about unsaved changes (048, first run). Before its first loading the test script should save
to a file of its own that is kept, so that nothing is thrown away. Throwing the changes away was tried (`4964431`) and reverted (`49c034f`): it also
lost what was changed after the safety copy (user, 2027-01-02).

### Presets with a space at the end of the name

Some preset files have a space before `.xpl` (`0154-Keys-Crystal Breath .xpl`, most of them in OPx-4). Not checked: whether the project stores
the name with that space. If not, mpc-mate reports such a preset as not found. To check: load it on the MPC, save, read `presetName` in the
file. (AI review of 052, 2026-12-30)

### A write sometimes gets no answer in time

Seen twice in the end-to-end runs of 065 (2026-12-30): the write of 256 notes got no answer within `answerSeconds` (2 s). The script had written the clip and
answered 0.5 s after it took the request, but it took it about 2 s after the answer before; the next two runs took 1.5 s and 1.2 s. Cause unknown. May also hit a
normal write with mpc-mate (not checked). Not part of 065.

Measured in T2 of [056](specs/056-longer-clips/requirements.md#t2-how-many-notes-arrive-in-time-e1-d3) (2026-12-30): a write takes about 12 ms per note in
the script; 256 notes took 1.5 s with a fresh undo history and 2.9 to 3.2 s with a full one. A write waits 5 s (`COMMAND_SECONDS`).
In the trials of [066](specs/066-take-back-full-history/requirements.md#device-checks) it took 1.4 to 2.2 s with a full history.

Occasion: it happens again, in a test run or in daily use.

### Split the run of the end-to-end test

`tested()` in `tools/e2e/run.ts` is one function of about 260 lines. A new group is one entry in `GROUPS`, but a new ability of the groups
(pictures, sound, the pass) had to be wired in there. It should be possible to change one step of the run without reading all of it.

Occasion: the next spec that changes the end-to-end test.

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

### 030 Own list of Lua names

Dropped: the official SDK lists the names of 3.11 (D2 of [064](specs/064-lua-reference-3.11/decisions.md)).

### Lua reference still lists the names of 3.10

Done with [064](specs/064-lua-reference-3.11/requirements.md): the reference describes 3.11.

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
