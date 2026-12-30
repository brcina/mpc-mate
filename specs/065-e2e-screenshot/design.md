# 065 Design

How [requirements.md](requirements.md) is built. **Status:** ready 2026-12-30

## Chosen way

The run of 038 stays as it is and gets three groups more. The laptop connects to the screen sharing of the MPC itself, with a client of our own;
what the script interface offers goes through one general call of `mpce2e.lua`, which knows a list of what is allowed.

```mermaid
flowchart LR
  run["npm run e2e"] -- "picture, touch, keys, sound<br/>(port 7447, only while needed)" --> screen["Remote Screen<br/>of the MPC"]
  run -- "call, state, stop<br/>(USB)" --> test["mpce2e.lua<br/>with the list of calls"]
  run -- "switches, journal, minidump<br/>(SSH, only read)" --> files[("Files of the MPC")]
  screen --> app["MPC app"]
  test --> app
  run --> out[("build/e2e/:<br/>pictures, crash report")]

  classDef ai fill:#3b82f6,stroke:#1e3a8a,color:#fff
  classDef device fill:#22c55e,stroke:#14532d,color:#000
  class run,out ai
  class screen,test,files,app device
```

One run; new parts are blue:

```mermaid
flowchart TB
  pw["Password there?"] --> sw["Switches on? (SSH)"]
  sw --> look["Look as in 038"]
  look --> first["First picture,<br/>first block of sound"]
  first --> copy["Safety copy, install"]
  copy --> load["Load the test project"]
  load --> group["One group"]
  group -- "ok" --> tidy["Stop playback,<br/>close menus"]
  group -- "failed" --> crash{"App still<br/>the same process?"}
  crash -- "yes" --> pic["Full picture"]
  pic --> tidy2["Stop playback, close menus,<br/>save, fetch the file"]
  tidy2 --> load
  tidy -- "next group" --> load
  crash -- "no" --> rep["Fetch journal, minidump, switches"]
  tidy -- "last group" --> clean["Clean up, report"]
  rep --> clean

  classDef new fill:#3b82f6,stroke:#1e3a8a,color:#fff
  classDef old fill:#9ca3af,stroke:#374151,color:#000
  class pw,sw,first,tidy,crash,pic,tidy2,rep new
  class look,copy,load,group,clean old
```

**Why this way is clean:**

- The screen sharing is the documented protocol of the SDK, not a trick; no new package, Node has everything but LZ4 (about 20 lines).
- What may be called is decided in one file and enforced on the MPC, where a mistake would crash the app. Without the list the script refuses everything.
- Each new module can be tested without an MPC: the client against a made-up server, the measuring with a made-up signal, the script against a made-up `mpc`.
- `src/` does not change. Nothing of this gets into `mpc-mate`.

**Considered:**

- The Python example of the SDK: a second language in the test, and it can only take pictures.
- The list inside `mpce2e.lua`: the laptop would have to read Lua or fetch the list from the MPC. A JSON file is read by the test, `npm test` and the build alike.
- The list only on the laptop: ruled out by D6.
- One connection for the whole run: spoils the times of 038 (D18).

## Modules

| File in `tools/e2e/` | Responsibility                                                                                                    |
| -------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `screen.ts`          | new: the client. Login, current picture, touch and keys, stream of sound. Knows nothing of views or checks        |
| `picture.ts`         | new: cut out, scale down, PNG, share of changed pixels. Only calculates                                           |
| `sound.ts`           | new: blocks of sound to level, starts, end, gaps. Only calculates                                                 |
| `views.ts`           | new: the map: areas per screen and menu, and what closes each menu                                                |
| `operate.ts`         | new: what a check uses: `show`, `tap`, `drag`, `type`, `picture`, `record`, `tidy`; checks the state before input |
| `ready.ts`           | new: password, switches, first picture and sound; the messages of the table "Before the run"                      |
| `crash.ts`           | new: is it still the same process; journal, minidump, switches that went off                                      |
| `interface.ts`       | new: the group Interface: look up, read, compare with the kept result, renew it                                   |
| `calls.json`         | new: the list of allowed calls                                                                                    |
| `interface.json`     | new: the kept result of the pass                                                                                  |
| `script.ts`          | new: puts `calls.json` into `mpce2e.lua` before it is built                                                       |
| `mpce2e.lua`         | commands `state`, `stop`, `kinds`, `call`; test project by three of four names                                    |
| `groups.ts`          | groups Screen and Sound; `GroupContext` gets `mpc` (general call), `operate`, `ask` (picture with question)       |
| `run.ts`             | the new order; picture of a failure, tidying, crash                                                               |
| `report.ts`          | pictures to be looked at, picture of a failure, crash report                                                      |
| `device.ts`          | process number in `look`; reading switches, journal, minidumps, checksum                                          |
| `../e2e.ts`          | password from environment or `.env`, option `--renew-interface`                                                   |

Tests: `test/screen-server.ts` (made-up server), `test/e2e-screen.test.ts`, `test/e2e-sound.test.ts`, `test/e2e-calls.test.ts`; `test/e2e-mpc.ts`,
`test/e2e.test.ts` and `test/lua/mpce2e_test.lua` are extended. Docs: `docs/process/build.md`, `docs/architecture.md` (diagrams), `BACKLOG.md`.

The trial client (tag `archive/065-e2e-screenshot-2`, `screen.ts`) is the model for `screen.ts`, `picture.ts` and `sound.ts`; it is rewritten, not copied.

## Interfaces and data

### Screen (`screen.ts`)

```ts
type OpenScreen = () => Promise<Screen>; // option of the run; undefined = no password on the laptop, the run does not start
interface Screen {
  readonly width: number;
  height: number;
  frame: Buffer; // BGRX, always the newest
  still(quietMs?: number, limitMs?: number): Promise<"still" | "moving">; // 300, 3000
  touch(points: Point[], stepMs: number): Promise<void>; // down, moves, up; one point = tap, held 60 ms
  press(key: number): void; // Linux key code
  listen(): Promise<Recording>; // until stop(); blocks with their position
  close(): Promise<void>; // resolves when the connection is closed
}
```

- The password stays in the closure that `tools/e2e.ts` builds; run, report and errors never get it, so they cannot print it.
- Only the host name from the settings, port 7447 (another port is given in tests). Every step of the login has a limit of 5 s.
- `close` waits for the end of the connection, because the MPC allows one viewer. While a group has a connection, the picture of a failure uses it.
- A `ScreenError` has a kind: `login`, `busy`, `closed`, `timeout`, `protocol`. `busy` is `Bye` with `server full`. Before the run `protocol` counts as the row
  "the connection breaks off" of the table, with its text. A connection closed after `Hello` and before
  the answer to the login counts as `login`, as the MPC may do that while it blocks attempts (in which form it refuses then is unknown).
- After a break every waiting and every later call throws, so the group fails and `tidy` goes on without a picture.

### Password (`tools/e2e.ts`)

`MPC_SCREEN_PASSWORD`, else `.env` of this folder, else `.env` of the main folder (the folder above `git rev-parse --path-format=absolute --git-common-dir`).
In the file: the line `MPC_SCREEN_PASSWORD=…`; without such a line the whole file, if it is a single line. Trimmed; empty counts as not there.

### Switches (`ready.ts`, `device.ts`)

One SSH call; the filter runs on the MPC, so passwords never leave it: from `/data/Settings/MPC/MPC.settings` only lines
`name="Enhancements.<name>" val="0|1"`, without names that contain `Password`.

| Name in the file              | In the message (Preferences > Enhancements) |
| ----------------------------- | ------------------------------------------- |
| `Enabled`                     | Enable Enhancements                         |
| `UnverifiedControllerScripts` | Unverified Controller Scripts               |
| `RemoteScreen`                | Remote Screen                               |
| `RemoteScreenAllowControl`    | Allow Remote Control                        |
| `RemoteScreenShareAudio`      | Share Audio                                 |

A name that is missing ends the run too: "… is not in the settings of the MPC; renamed by a firmware update?". The values read here are kept for the comparison after a crash.

The first picture before the run may still be moving: what counts is that one arrived (D21). The first picture and the first block of sound have 5 s each.

### Script of the test (`mpce2e.lua`)

| Command | Does                                                                                                  | Refuses                                                       |
| ------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| `state` | `state mode=… popup=… playing=… record=… project=yes\|no`                                             | nothing                                                       |
| `stop`  | `StopAllClips`, `Stop`                                                                                | `tracks`                                                      |
| `kinds` | for up to 60 names one letter each: `f` function, `u` userdata, `t` table, `-` missing                | busy                                                          |
| `call`  | one entry of the list; prints its name to the journal first; answers `ok <type>:<value>` or `error …` | `closed` (not on the list), `args`, busy, `tracks`, `no clip` |

Busy and the commands of 038 stay as they are. The order in `call`: list, arguments, busy, test project (only if the entry changes something), then the call. Only names of the
list are ever resolved into a function; `kinds` resolves names but calls nothing.

`is_test_project`: exactly four normal tracks, at least three different names of the four known ones among them (D12).

### List of calls (`calls.json`)

An excerpt; the list also holds `StopAllClips` and `mpc.sequencer.Stop`, both with `changes`. Files such as `measure2.ts` in `proven` lie in the tag
`archive/065-e2e-screenshot-2`, `specs/065-e2e-screenshot/tools/`.

```json
[
  { "path": "mpc.engineMode.CurrentMode", "proven": "output-api.txt" },
  {
    "path": "mpc.tracks.normalTracks[#].VolumeDB",
    "args": [{ "from": 0, "to": 2 }],
    "proven": "2026-12-30, measure3.ts"
  },
  {
    "path": "mpc.clipMatrix.HasClip",
    "args": [
      { "from": 0, "to": 3 },
      { "from": 0, "to": 8 }
    ],
    "proven": "…"
  },
  {
    "path": "mpc.engineMode.RequestModeChange",
    "args": [["Clip Matrix", "Arrange", "…"]],
    "changes": true,
    "proven": "…"
  },
  {
    "path": "mpc.clipMatrix.TriggerClip",
    "args": [[2], { "from": 1, "to": 6 }],
    "changes": true,
    "needs": "clip",
    "proven": "2026-12-30, measure2.ts"
  }
]
```

- An argument is a list of values or a range of whole numbers. `#` in a path is filled by the first arguments. A path that is a function is called, otherwise its `.value` is read;
  which of the two it is comes from `sdk.json`, at build time.
- `needs: "clip"`: the script asks `HasClip` first. Starting an empty slot has never been tried.
- `output-api.txt` gives the reading entries, each with the values tried there. `dev.` stands for the table of the script (`mpce2e`).
- `script.ts` checks every entry (path in `sdk.json`, only letters, digits, dots, brackets and `#`; values are texts or whole numbers) and replaces the one line
  `local CALLS = {}` of the source. The result goes through `buildScript` as before, so the identifier of the build covers the list.
- `npm test`: the changing entries are exactly the four of the requirements; every entry has `proven`; no path in `mpc.force`, `mpc.exporter`, `mpc.filesystem`.

### Map (`views.ts`)

Pixels of 1280 × 800. An area is a rectangle, tapped in its middle unless it names a point. Tried on the device:

| Screen or menu     | Area             | Place                     | For                                                                                |
| ------------------ | ---------------- | ------------------------- | ---------------------------------------------------------------------------------- |
| every screen       | `menu`           | point 60, 52              | opens and closes `Mode Select`; not on the `Track Mixer`, which has no such button |
| `Main Mode`        | `track edit`     | point 1220, 470           | opens `Track Edit` of the current track                                            |
| `Track Mixer`      | `strip Lead`     | 318, 0, 160 × 736         | picture                                                                            |
| `Track Mixer`      | `strip Lead 2`   | 478, 0, 160 × 736         | picture                                                                            |
| `Track Mixer`      | `strips`         | 0, 0, 638 × 736           | picture of all four tracks                                                         |
| `Track Mixer`      | `fader Lead 2`   | from 607, 411 to 607, 500 | drag                                                                               |
| `Track Mixer`      | `volume tab`     | point 107, 770            | the faders show only on this tab                                                   |
| `Track Edit`       | `track settings` | point 327, 372            | opens `Track Settings`                                                             |
| `Track Edit`       | `cancel`         | point 746, 770            | closes the menu                                                                    |
| `Track Settings`   | `name`           | point 1112, 210           | opens the on-screen keyboard                                                       |
| `Track Settings`   | `close`          | point 1152, 90            | closes the menu                                                                    |
| on-screen keyboard | `enter`          | point 1166, 740           | takes the text, closes the keyboard                                                |
| on-screen keyboard | `back`           | point 40, 55              | closes the keyboard, the text is not taken                                         |
| on-screen keyboard | `keyboard`       | 0, 400, 1280 × 400        | has it opened?                                                                     |

### Operating (`operate.ts`)

- `show(mode)`: `RequestModeChange`, wait until `state` names the screen (3 s), then until the picture is still.
- Before every input: `state` has to say `project=yes` and the expected screen and menu. Otherwise nothing is sent and the check fails with both, expected and found.
- `type(field, text)`: tap on the field, then the area `keyboard` has to have changed in at least a fifth of its pixels within 2 s; otherwise no key is sent. Then the keys, 50 ms apart, then `enter`, or the key Esc if the check asks for it
  (`type(field, text, "esc")`), which does not close the keyboard, and no further tap, drag or typing is taken while it is open; `\b` in the text is Backspace. A character that has no key is refused before the tap.
- `picture(area, question)`: waits for a still picture, saves it at half size as `<group>-<name>.png`, enters it for the report. Taken at the limit: "(still moving)" behind the name.
- `tidy()`, after every group, also of 038, and before the save of a failed one: `state`; if something plays, `stop`; if the keyboard was opened and not closed by the test, `back`; if a menu is open, the
  area of the map that closes it, and `state` once more, each tap with the state read after the wait for the still picture. A menu that stays after its button although the keyboard
  was not seen to open in time gets one `back`. A menu without an entry stays open; the look before the next loading then ends the run (038/D8). It opens a connection only if a menu
  has to be closed.

### Sound (`sound.ts`)

```ts
interface Heard {
  sound: boolean; // peak of at least one window at or above -60 dBFS
  peak: number; // dBFS
  starts: number[]; // seconds from the first block of the recording
  end?: number; // missing while it still sounds at the end of the recording
  gaps: number; // frames the MPC dropped (the message gives them in ms); more than 0: not evaluated, the check fails
}
```

- Peak per window of 5 ms, over all channels.
- A start is the first window at or above -60 dBFS after at least 100 ms below it, or a window over -30 dBFS that is 20 dB above the loudest from 100 to 50 ms before (measured, research).
  Within 0.3 s after a start there is no other, so notes closer than that count as one. That is enough for the checks here and is said in `build.md`.
- `end`: end of the last window at or above -60 dBFS, if at least 100 ms of silence follow.
- The launch is placed at the last position received when the call is sent. The delay of the stream adds to the time measured, so it is only good to 0.5 s (requirements).

### Groups

They run after those of 038, each on the freshly loaded project. Interface comes last: if a call should crash the app, everything else has run.

| Group     | Does                                                                                                                       | Checks                                                                                                       |
| --------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Screen    | 1. Main Mode, tap `menu` twice                                                                                             | `CurrentPopup`: `Mode Select`, then `No Popup`                                                               |
|           | 2. an input that expects the Track Mixer while Main Mode is open                                                           | refused by `operate.ts`, no input sent                                                                       |
|           | 3. Track Mixer, pictures `strips` and `strip Lead 2`; drag the fader of `Lead 2`; picture `strips`                         | `VolumeDB` of `Lead 2` lower, the others the same; three pictures with questions                             |
|           | 4. Main Mode, `track edit`, `track settings`, `type(name, "e2e 65")`, `close`, `save`                                      | exactly one of the four names is now `e2e 65`                                                                |
| Sound     | Clips on `Lead`, 4 beats each: scene 1 one note; scene 2 notes on beats 1 and 3; scene 3 velocity 120, scene 4 velocity 20 | silence before; sound and a start within 0.5 s; an end after `stop`                                          |
|           | Per clip: listen, 0.5 s of silence, launch, 1.7 s, `stop`, 1.5 s                                                           | scene 2: the first two starts 2 × 60 / tempo apart, ± 50 ms; scene 3 at least 6 dB louder than 4             |
| Interface | checksum of `MPC.settings`, `save`; a call that is not on the list; the pass; `save`, checksum                             | `refused closed`; both files byte for byte the same, both checksums too; the result against `interface.json` |

Which track is renamed depends on the track that is current after loading (`DrmSynth` in the trial); so the check compares all four names before and after.

### Pass (`interface.ts`)

Looked up: every function and property of `sdk.json` (`<button>` written out, indexes 0) and every name of the kept result. Called: the entries of `calls.json` without
`changes`, with the first value of each argument.

`interface.json`: `{ "firmware": "3.11.0.12", "there": [ … ], "missing": [ … ] }`, one name per line, sorted, so that `git diff` shows what changed.

| Name                                          | Result                                               |
| --------------------------------------------- | ---------------------------------------------------- |
| in `there`, now missing                       | gone, the group fails                                |
| not in `there`, now there                     | new, only named                                      |
| on the list, call answers `error`             | named with its text, the group fails                 |
| in `missing` and still missing, or in no list | counted: "5 functions of the SDK are not on the MPC" |

`npm run e2e -- --renew-interface` writes the file after the pass instead of failing on what is gone; not if a call gave an error. The run itself is the same.

### Failure and crash (`run.ts`, `crash.ts`)

`look` also reads `MainPID` of `acvs`. The port of the run notes every request (kind, command, path, arguments) in memory: the last one is "the last call".

**A group fails or the run ends early after the install:** first the process. Is it the same, a full picture at full size goes to `<group>-failure.png` (`ended.png` for an early end), then `tidy`, then the
save of 038. If the picture fails, its reason stands in the report instead.

**The process is another one or gone** (also asked after a call without an answer, and at the end of the run). Then nothing more is sent over USB or to the screen, and the test fetches over SSH into
`build/e2e/crash/`:

1. `journal.txt`: `journalctl -u acvs --after-cursor=…`; the cursor is read before the safety copy. So the clock of the MPC does not matter.
2. The minidump: the `.dmp` files in `pending` and `completed` below `/data/sentry/.sentry-db` whose names were not there before the safety copy. Waits up to 20 s for one that is there twice with the same size.
3. The switches that were 1 before and are 0 now, under their names in the Preferences where the table above has one.

Each of the three may fail on its own; the report then says which and why. Nothing is deleted or written on the MPC except taking off the script of the test, as today.

```text
The app of the MPC crashed. Last call: mpc.example.GetThing(0)
  build/e2e/crash/journal.txt
  build/e2e/crash/1a2b….dmp (contains memory of the app, do not share)
Switched off by the crash, please switch on again in Preferences > Enhancements: Enable Enhancements, Remote Screen, Unverified Controller Scripts
```

## Errors

| What happens                                | Result                                                    |
| ------------------------------------------- | --------------------------------------------------------- |
| A row of the table "Before the run"         | `Not started: …`, exit code 2, nothing written on the MPC |
| Several switches off                        | one message with all of them                              |
| Connection to the screen breaks in a group  | this group fails; the next one connects again             |
| Other screen, menu or project than expected | no input, the group fails with expected and found         |
| Keyboard does not open                      | no key, the group fails                                   |
| Silence where sound was expected            | "silent; is the volume of the MPC turned up?"             |
| Gaps in the recording                       | the group fails: "the recording has gaps (… ms)"          |
| Menu cannot be closed                       | the run ends as in 038, with `ended.png`                  |
| Process changed or gone                     | the run ends with the crash report, exit code 2           |
| Ctrl+C while something plays                | `tidy`, then cleaning up as in 038                        |

## Testing

**`npm test`, without an MPC**

- `test/screen-server.ts` speaks the protocol on a free port of the laptop: raw, solid, LZ4 and zstd rectangles, login, `server full`, a break at a given moment, a picture that never gets still,
  audio with and without gaps. It notes every input it gets. `fakeE2eMpc` starts it and has files for settings, journal and minidumps and a changeable process, so every row of "Errors" is one run.
- The password: the output of all these runs together is searched for it.
- `sound.ts`: made-up signals with known level, starts and end; the second note into the fading of the first; a gap; silence.
- `picture.ts`: size and pixels of a known picture, cut out and halved; the PNG is unpacked again.
- `mpce2e_test.lua`: every refusal of the table, that a refused name is never resolved, `state` and `stop` while playing and with a menu open, three and two known names.
- `interface.ts`: one name gone, one new, one with an error; the file is written only with the option.

**On the MPC:** the three groups. **Broken on purpose**, once each, as in 038, noted in "Outcome":

| Group     | Broken                                           | Also shows                                                        |
| --------- | ------------------------------------------------ | ----------------------------------------------------------------- |
| Screen    | expects another menu while `Mode Select` is open | picture of the failure, the menu gets closed, the next group runs |
| Sound     | expects silence while the clip plays             | nothing plays afterwards                                          |
| Interface | one more name in `there` of `interface.json`     | the name is reported as gone                                      |

A wrong password: a run of its own, with the names and times of the three places of a copy before and after; then 30 s of waiting.

**Unknown, tried first in the part that needs it** (test project only, nothing that goes beyond "Working on the MPC without asking"):

1. Part 2: `normalTracks[3].VolumeDB`. Tried so far up to index 2; the project has four tracks, `Name` of index 3 is read in every run. Then the range goes to 3.
2. Part 3, answered (D23): the tab of the Track Mixer stays as it was across a loading, so the tap on `volume tab` is needed. Area and Esc of the on-screen keyboard: see the map.
3. Part 5: does `journalctl` on the MPC know cursors? If not: number of lines before the run, and everything after them.

## Parts

| Part                       | Files                                                                                                            | Criteria (group of the requirements)                                                                            | Check that proves it                                              |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| 1 Connecting and starting  | `screen.ts`, `ready.ts`, `device.ts`, `run.ts`, `../e2e.ts`, `test/screen-server.ts`                             | Before the run: all six                                                                                         | `npm test`; whole run; run with a wrong password                  |
| 2 Script and list of calls | `mpce2e.lua`, `calls.json`, `script.ts`                                                                          | Script interface: refused calls, other project, the four changing entries, state while playing                  | `npm test`; the groups of 038 still pass with the new script      |
| 3 Seeing and operating     | `picture.ts`, `views.ts`, `operate.ts`, `groups.ts`, `run.ts`, `report.ts`                                       | Seeing and operating: all; Failures: picture of a failed check, picture cannot be had                           | group Screen, also broken on purpose; `npm test`                  |
| 4 Hearing                  | `sound.ts`, `operate.ts`, `groups.ts`                                                                            | Hearing: all; Script interface: reads a value and launches a clip through the general call                      | group Sound, also broken on purpose; `npm test`                   |
| 5 Interface and crash      | `interface.ts`, `interface.json`, `crash.ts`, `run.ts`, `report.ts`, `build.md`, `architecture.md`, `BACKLOG.md` | Script interface: the pass (four); Failures: after a crash, journal or minidump cannot be had; As a whole: both | group Interface, also broken on purpose; `npm test`; `git status` |

## Tasks

- [x] **1** Client and made-up server; password; switches; new order before the safety copy
- [x] **2** Unknown 1; `calls.json` from `output-api.txt`; `script.ts`; the four commands; three of four names
- [x] **3** Unknown 2; cutting out and PNG; map; operating and tidying; picture of a failure; group Screen; report
- [x] **4** Measuring; group Sound
- [x] **5** Unknown 3; pass, kept result, option; crash report; docs with diagrams; entry out of `BACKLOG.md`
- [ ] **6** Whole run twice on the MPC, answers to the pictures and proof per expectation into "Outcome"
