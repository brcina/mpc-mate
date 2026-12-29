# Trial tools of 040

A second script next to `mpcmate.lua` that runs one step per SysEx message and logs the result to the journal. Kept as the
template for the next device probe. Trial code: not part of `mpc-mate`, not covered by `npm test`.

| File           | What it does                                                                                 |
| -------------- | -------------------------------------------------------------------------------------------- |
| `mpcprobe.lua` | The steps of 040, one letter each (`F0 7D 70 <letter> [arguments] F7`), tag `[probe40]`.     |
| `mpcprobe.ini` | Registers the script on the USB MIDI port.                                                   |
| `mock.lua`     | Runs every step on the laptop against a fake `mpc`: `lua mock.lua mpcprobe.lua`.             |
| `reload.sh`    | Copies the script to the MPC and lets `mpc-mate` reload all scripts.                         |
| `send.sh`      | `send.sh "<letter> args"`: sends one step and appends the new journal lines to `output.txt`. |

**Run** (MPC on USB and Wi-Fi, `MPC_IP=<MPC-IP>` set; `send.sh` expects the MIDI port `hw:1,0,0`, see `amidi -l`):

1. Once: create `/nvme/MPC Documents/Devices/mpc-mate-probe/` on the MPC and copy `mpcprobe.ini` there.
2. `./reload.sh`, then `./send.sh "a"`. Steps that change something run only while track 1 is called `PROBE…`.

**Remove:** delete the folder `mpc-mate-probe` (and what the probe saved under `/tmp`), restart the app
(`systemctl restart acvs`, drops the unsaved project), check that only `mpc-mate` is loaded.
