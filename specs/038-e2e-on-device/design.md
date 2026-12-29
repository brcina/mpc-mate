# 038 Design

How [requirements.md](requirements.md) is built. **Status:** approved 2026-12-29

## Chosen way

A script on the computer, `npm run e2e`, calls the same functions as the CLI and the MCP server, and afterwards reads the project file the MPC
saved. What only the test needs (open the test project, save it, change something "as someone else") is a second small Lua script, which
lies on the MPC only during the run.

```mermaid
flowchart TB
  look["1. Look: does the MPC stand still,<br/>is no dialog open?"] --> copy["2. Safety copy of the open song,<br/>by the script already installed"]
  copy --> inst["3. Install the new script<br/>and the script of the test"]
  inst --> load["4. Open the test project,<br/>fresh from the repo"]
  load --> group["5. One group: call mpc-mate,<br/>save, read the file, compare"]
  group -- "next group" --> load
  group --> clean["6. Take the script of the test off,<br/>report"]
  look -. "no" .-> stop(["End with the reason"])
  copy -. "failed" .-> stop
  inst -. "failed" .-> clean

  classDef ai fill:#3b82f6,stroke:#1e3a8a,color:#fff
  classDef device fill:#22c55e,stroke:#14532d,color:#000
  classDef side fill:#9ca3af,stroke:#374151,color:#000
  class look,clean ai
  class copy,inst,load,group device
  class stop side
```

**Why this way is clean:**

- What is tested is what the user uses. The expected notes are written down in the test, and the answer of the script alone never counts.
- A command that opens projects never gets into `mpc-mate` itself. The one in the test knows a single file, the test project.
- Your song is protected three times: by the copy; by the MPC, which should ask if you change something after the copy (then the test stops);
  and by a look at which project is open before every loading.

**One addition to D9 (D13):** a safety copy that you have opened and saved again belongs to you. The test does not delete it any more, and it does not
count as one of the three. Otherwise work you went on with in a copy would be gone after three runs.

**Considered:** calling the CLI as a program (tests its options as well, but `npm test` does that already, and the USB port could not be held for the
whole run); loading as a command of `mpc-mate` (could drop unsaved work, D11); Remote Screen (not needed, D1).

## Modules

| File                                           | Responsibility                                                                                             |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `tools/e2e.ts`                                 | new: the command `npm run e2e`; prints the report, sets the exit code, catches Ctrl+C                      |
| `tools/e2e/run.ts`                             | new: order of the run, when it ends early, cleaning up                                                     |
| `tools/e2e/groups.ts`                          | new: the five groups with their notes and expectations                                                     |
| `tools/e2e/device.ts`                          | new: the calls over SSH (look, safety copy, place and remove files)                                        |
| `tools/e2e/compare.ts`                         | new: clips of a project file against what is expected; the difference as text                              |
| `tools/e2e/report.ts`                          | new: lines of the report, median, warning                                                                  |
| `tools/e2e/mpce2e.lua`, `.ini.in`              | new: the script of the test                                                                                |
| `src/midi.ts`                                  | `Port.request` and `requestMessage` take the letter for the kind of message, by default that of `mpc-mate` |
| `test/e2e.test.ts`, `test/lua/mpce2e_test.lua` | new: the run against a made-up MPC, the script of the test against a made-up API                           |
| `package.json`                                 | `"e2e": "node tools/e2e.ts"`                                                                               |

Used as they are: `installAndReload`, `sendReload`, `ping`, `sendState`, `takeCopy`, `sendCommand`, `writeClip`, `takeBackClip`, `transfer`, `buildScript`,
`parseProject`.

## Interfaces and data

**On the MPC**

| Path                                        | Content                                                       |
| ------------------------------------------- | ------------------------------------------------------------- |
| `/nvme/mpc-mate-safety/`                    | the safety copies of songs, at most three                     |
| `/nvme/mpc-mate-e2e/mpc-mate-test.xpj`      | the test project                                              |
| `/nvme/mpc-mate-e2e/after.xpj`              | the test project as saved after a group                       |
| `/nvme/mpc-mate-e2e/own-copy/`              | the one safety copy made while the test project was open (D9) |
| `/nvme/MPC Documents/Devices/mpc-mate-e2e/` | the script of the test, only during the run                   |

None of the first four is under `MPC Documents`, so `mpc-mate list` does not show them. In the browser of the MPC they should be under Places → Internal
(user guide 3.10.1).

**The port** is opened once and held for the whole run. The functions of `mpc-mate` get an `OpenPort` that hands out this port and does not close it.
So no other program on the computer can write or use `/nvme/mpc-mate` in between; it waits, and after 70 s says that the port is busy.

**Settings:** the run makes a temporary config folder with the settings of the user and `readOnly: false`; the case in Refuse uses a second
one with `readOnly: true`. The file of the user is only read.

**Look** (`sendState`, and one SSH call for `lastProjectPath` in `CurrentProject` and the `InvocationID` of `acvs`): go on only if it is not playing,
`record` is `off` and `popup` is `No Popup`. A value that could not be read counts as no.

**Safety copy**

1. Delete `copy.xpj` and `copy_[ProjectData]` in `/nvme/mpc-mate`. A sample left from another song could otherwise stay in the copy.
2. `save` to the installed script. Anything but `saved` ends the run; `refused outdated` means "too old".
3. Fetch the file, decode it, and check that every `path` in `samples` is a file in the data folder. What is missing is named.
4. Move file and data folder to `<song> <date> <time>.xpj` and `…_[ProjectData]`. Only names change, not the content: a project names its samples without
   the folder (SDK, `project-structure-and-file-types.md`, 1.2). `<song>` comes from `CurrentProject`, `unnamed` if that is empty.
5. Put a file `<name>.made` next to it, with the time of the project file and the time of the computer. Only what has such a file is ever deleted,
   and only if the project file still has that time; the clock of the MPC may have been set back.
6. Delete the oldest beyond three, by the time of the computer, but never the copy just made or the project that is open at that moment.

After a restart of the app `CurrentProject` names the project before (T9), so the name of a copy can be wrong; the date is right.

**Script of the test:** messages start with `7D 72` instead of `7D 71`, so each script ignores those of the other. The answers have the known form
(`7D 61`, `answer <id> …`). It never sends `ready`, because the install waits for that word. Work is done in the timer, as in the probe script.

| Command  | Does                                                   | Refuses                                               |
| -------- | ------------------------------------------------------ | ----------------------------------------------------- |
| `ping`   | answers                                                | –                                                     |
| `open`   | `Load` of the test project, **without** saving first   | busy                                                  |
| `again`  | `Save` to `after.xpj`, then `Load` of the test project | busy, or the tracks are not those of the test project |
| `save`   | `Save` to `after.xpj`                                  | the same                                              |
| `change` | tempo one step up, one entry in the undo list (T7)     | the same                                              |

- Both paths are fixed in the script; a request cannot name another file.
- "Busy" is playing, recording or a dialog, as in `mpcmate.lua`.
- `open` does not save, so the question of the MPC about unsaved changes stays a safeguard for what was changed after the safety copy.
- `open` and `again` answer with the number of filled slots; it has to be 0.

**Before each loading** one SSH call looks at `CurrentProject` and `InvocationID` and deletes `mpc-mate-test_[AutoSave]`: an AutoSave made during the
run would bring a dialog (T8). After loading, `CurrentProject` has to name the test project within 3 s.

**Groups.** Each starts on the freshly loaded project and ends with `save`; `after.xpj` is then fetched and compared. All notes of a clip differ in
pitch, start, length and velocity as far as the ranges allow, so that mixed-up values show.

| Group     | Does                                                                                                                                                                            | Compares                                                                                     |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Install   | `installAndReload` and a second reload, by the new script, before the first loading. With the test project open: 20 × `ping`, 20 × `state`, then `takeCopy`                     | identifier of the build; the copy can be read and has the four tracks                        |
| Write     | 8 notes on `Lead`, 256 on `Lead 2`, 8 on `DrmSynth`; the first two are timed                                                                                                    | exactly these three clips, every note                                                        |
| Copy      | 8 notes on `Lead`, scene 1; `save`; copy to `Lead 2`, scene 2, with two more notes                                                                                              | the copy has 10 notes; the original as in the first file                                     |
| Refuse    | a clip on `Lead`, scene 1; `save`; then an occupied slot, an unknown track, scene 99, `Drums`, a note 128, the same once more straight to the script (`sendCommand`), read-only | the code of each refusal; all clips of scenes and arrangement as in the first file           |
| Take back | write, take back, `save`; write, `change`, take back                                                                                                                            | first file without the clip; the second attempt refused with `history`, the clip still there |

`takeCopy` in Install is more than D4 asks: the script installed now makes the next safety copy, so it has to be able to. It refuses a copy made right after a
project was opened (007/D9), so the test waits 3 s before it.

**Cleaning up**, always, also after Ctrl+C: delete the folder of the test script and send `reload`, so that the app forgets it as well. If `reload` is
refused (a dialog), the report says that it stays loaded until the next reload or restart. Then `InvocationID` is compared for the last time.

**Report**

```
Safety copy: Internal > mpc-mate-safety > My Song 2026-12-29 21-05-33
Tested: script 1a2b3c4d, branch spec/048-write-on-every-track-type, with uncommitted changes

ok      Install
ok      Write
FAILED  Copy: Lead 2, scene 2: expected 10 notes, found 8 (project file: build/e2e/copy.xpj)
ok      Refuse
ok      Take back

ping 49 ms, state 49 ms · write 8 notes 90 ms, 256 notes 400 ms
1 of 5 groups failed. The tested script is still on the MPC; back to the one of main: npm run install-script in a checkout of main
The test project is open on the MPC.
```

With a median from 100 ms: `WARNING: the MPC answers slowly: ping 130 ms (usual: below 100 ms)`. `build/e2e/` is emptied at the start of each run.

**Exit code:** 0 all groups ok, also with a warning; 1 at least one group failed; 2 not started or ended early. Groups that did not run are listed as `not run`.

## Errors

| What happens                                               | Result                                                                                                     |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| No cable, port busy, no answer, playing, recording, dialog | not started, with the reason; nothing was written                                                          |
| The safety copy cannot be made or is not complete          | not started; the song is still open                                                                        |
| Install or reload fails, or another identifier reports     | Install `FAILED`, end, clean up                                                                            |
| `open` or `again` without an answer in 30 s                | end: "The MPC is probably asking something, look at its screen". The dialog is left for the user to answer |
| Another project is open, or the app was restarted          | end, nothing more is loaded or saved                                                                       |
| A group finds a difference or a wrong refusal              | `FAILED` with expected and found, the next group runs                                                      |
| A function throws in a group                               | the same; before the next group the look decides whether to go on                                          |

## Testing

**`npm test`, without an MPC**

- The run with `fakeMidi` and a made-up SSH, one test per row of the table above; that the safety copy comes before the first write; that cleaning up
  runs in every case; that `readOnly` of the user changes nothing.
- The shell scripts run for real in a temporary folder, as those of the install do: rotation with four copies, a foreign file, a copy saved again, the
  open one, a missing sample.
- `compare`: one note wrong in each of the four values, a note too many, a clip too many.
- `mpce2e.lua` with `lua5.4`: refuses while busy and with other tracks, `open` does not save, `again` saves before it loads.

**On the MPC, once per group: broken on purpose.** One line is changed, the run has to report this group as `FAILED`, the line is put back. The
result goes into "Outcome".

| Group     | Broken line                                                     |
| --------- | --------------------------------------------------------------- |
| Install   | `mpcmate.lua`: `reload` answers but does not switch the setting |
| Write     | `mpcmate.lua`: each note starts one pulse later                 |
| Copy      | `mpcmate.lua`: the added notes are left out                     |
| Refuse    | `mpcmate.lua`: the check of the type of the track is left out   |
| Take back | `mpcmate.lua`: the comparison with the undo list is left out    |

**Unknown, tried first in the build** (test project only, agreed with the user before). If one of the first two turns out differently, the build stops and asks:

1. Does the script of the test get its answer out over MIDI after `Load`? So far it only wrote to the journal.
2. Does the MPC ask again when something is changed **after** a copy? T9 shows only that the copy takes the mark away.
3. Does a renamed copy open with its samples, and is its folder visible under Internal? The SDK and the user guide say so, not tried.

## Tasks

- [ ] **1** `src/midi.ts`: kind of message; `mpce2e.lua` with its test
- [ ] **2** The three unknowns on the MPC, results into `requirements.md`
- [ ] **3** `device.ts`: look, safety copy, rotation, place and remove files (D3, D5, D9)
- [ ] **4** `run.ts`: order, early ends, cleaning up, settings (D1, D8, D11)
- [ ] **5** `compare.ts` and the five groups (D4)
- [ ] **6** Report, times, exit code (D7, D8)
- [ ] **7** First whole run on the MPC, then each group broken on purpose
- [ ] **8** `CONTRIBUTING.md` and `docs/workflow.md`: when it runs, who asks, what stays in `manual-test.md` (D6, D12); `docs/development.md`: the command;
      `docs/architecture.md`: the script of the test
