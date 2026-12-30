# Trial tools for 056 T1 and T2

Trial code, not part of `mpc-mate`. Kept to measure the time of a write again.

| File       | What it does                                                                                                                |
| ---------- | --------------------------------------------------------------------------------------------------------------------------- |
| `build.sh` | `build.sh <dir>`: makes `mpct056.lua`/`.ini` from the script of `mpc-mate`: its own letters, 2048 notes, no longest length. |
| `run.ts`   | `node run.ts <dir> <step>`: safety copy, T1, T2, saved copy, removing clips, `take_back`. Writes to the track `Lead`.       |
| `clips.py` | `python3 -I clips.py <file.xpj>`: the clips of the clip matrix with their ends and notes.                                   |

**Run** (MPC on USB and Wi-Fi, only the test project `mpc-mate-test` open, scene 1 to 5 of `Lead` empty): `./build.sh <dir>`, copy both files to
`/nvme/MPC Documents/Devices/mpc-mate-t056/` on the MPC, `node src/cli.ts script reload`, then `MPC_IP=<MPC-IP> node run.ts <dir> t2 256 10`.

**Remove:** delete `/nvme/MPC Documents/Devices/mpc-mate-t056` on the MPC and `node src/cli.ts script reload`.
