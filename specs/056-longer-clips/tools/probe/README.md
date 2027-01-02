# Trial tools for 056 T3, T4, T5, T7, T8, T9, T10, T11

Trial code, not part of `mpc-mate`. Results: [device/](../../device/).

| File                                 | What it does                                                                                                                |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| `mpct056.lua`                        | The script: one SysEx message is one call, a list of `op:arg:arg` words (`ops` in the file).                                |
| `trial.sh`                           | `install`, `send "<ops>" [seconds]`, `remove`. Needs `MPC_HOST`; only with `mpc-mate-test` open.                            |
| `pattern.py`                         | Builds the `.mpcpattern` files of T3 and T5.                                                                                |
| `from_clip.py`                       | A `.mpcpattern` from the events of a saved clip (T7).                                                                       |
| `compare.py`                         | Events and settings of clips of a saved copy (T3, T7).                                                                      |
| `whole.py`                           | Every value that differs between two saved copies (T4).                                                                     |
| `parts.sh`                           | Notes over SysEx in parts of 256 (T5).                                                                                      |
| `many.sh`                            | One T5 run by file.                                                                                                         |
| `count.py`                           | Notes of the clips of the track `Lead` in one scene.                                                                        |
| `t9.ts`                              | T9: the text of a large request in pieces, read with one `load`; writes nothing.                                            |
| `mpct10.lua`, `mpct10.ini`, `t10.ts` | T10: writes in one message against a check sum; installed by hand in `Devices/mpc-mate-t10`, removed after. Writes nothing. |

The screen (clip settings for T7) was operated with `tools/e2e/screen.ts`.
| `t11.ts`, `t11.py`, `t11diff.py` | T11: the message of T10 sent in chunks with `DRAIN`, against `mpct10.lua`; compares the changed bytes. Writes nothing. |
