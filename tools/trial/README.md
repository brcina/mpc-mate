# Trial on the MPC: template

A second script next to `mpcmate.lua` that runs one step per SysEx message and logs the result to the journal. Copy it
instead of building a probe again. Trial code: not part of `mpc-mate`, not covered by `npm test`. Rules:
[research](../../docs/process/spec.md#research), [working without asking](../../docs/process/spec.md#working-on-the-mpc-without-asking).

| File           | What it does                                                            |
| -------------- | ----------------------------------------------------------------------- |
| `mpcprobe.lua` | The steps: `info` (reads only), `copy <path>`, `tempo <bpm>` (example). |
| `mpcprobe.ini` | Registers the script on USB MIDI port 1.                                |
| `trial.sh`     | `install`, `send "<step> [arguments]"...`, `remove`.                    |

## Run

Needs: the MPC on USB (MIDI) and on the network (SSH), `amidi`, `MPC_HOST=root@<MPC-IP>`, the test project `mpc-mate-test` open.

1. On the branch `research/NNN-short-title`: copy this folder to `specs/NNN-short-title/tools/` and replace the steps in
   `mpcprobe.lua`. A step that changes something goes into `CHANGING`, too.
2. Check the syntax: `luac5.4 -p mpcprobe.lua`.
3. `./trial.sh install`: copies both files and lets the app load all scripts again. The open project stays open. Expect
   `[probe] ready`.
4. `./trial.sh send "tempo 131" info`: saves a safety copy to `/nvme/mpc-mate-safety/` first, then sends the steps. Every line
   of the probe is printed and appended to `output.txt` next to the script.
5. `./trial.sh remove`: deletes the device folder, reloads, lists the folders left. The safety copies stay on the MPC.

`MIDI_PORT=hw:x,y,z` if the port found with `amidi -l` is the wrong one.

## Traps

- A step must not contain the bytes `0A`, `0D`, `27` (`'`) or `5C` (`\`): the message is lost
  ([Lua scripts](../../docs/lua-api/README.md#traps)).
- Read a change back in a step of its own. Two writes to `mpc.project.BPM` in one step: the step read back the second
  value, the MPC kept the first (seen once, firmware 3.11.0.12, 2027-01-01).
- What a script saved elsewhere on the MPC (`copy <path>`, files in `/tmp`) is not removed by `remove`.
- The journal does not survive a restart of the MPC: keep `output.txt`. It may hold names of songs and tracks, so read it
  before it goes into a spec folder.

- A script has no `io` library (firmware 3.11.0.12): what a step needs comes with the message.

## More

- Screenshots and taps: `tools/e2e/screen.ts`, as used in `tools/e2e/`.
- Earlier probes with more steps: [040](../../specs/040-lua-api-probe/tools/README.md) (values of unknown kind, mock for
  the laptop), [056](../../specs/056-longer-clips/tools/README.md) (answers over MIDI instead of the journal).
