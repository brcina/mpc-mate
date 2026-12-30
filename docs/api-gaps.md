# What the Lua API of the MPC does not offer

Functions we would like to build and cannot, or only by a detour, because the official script API has nothing for them.
Checked against the SDK for MPC 3.11 and the program of 3.10.1.12. For every new MPC version: look here first, an entry may
have become possible. The list is also the source for requests to inMusic.

| Wanted                                        | What is missing                                                                          | What we do instead                                                                                                    | Since      |
| --------------------------------------------- | ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ---------- |
| Rename a scene                                | No `SetRowName`; the name is read-only (`sceneProperties[row].Name`, tried on 3.11.0.12) | The clips carry the name of the scene ([045](../specs/045-tidy-clips-and-scenes/requirements.md))                     | 2026-12-29 |
| Set the follow action of a scene              | No function; colour and tempo of a scene can be set                                      | Nothing, not needed so far                                                                                            | 2026-12-29 |
| Read the notes of a clip                      | `events` has writers and `GetSize()`, no function returns notes                          | Save a copy of the project and read the file ([ADR 0009](adr/0009-read-the-open-project-from-a-copy.md))              | 2026-12-11 |
| Change or delete single notes the user played | Follows from the line above: the functions want the string of the event                  | A changed copy in an empty slot ([follow-up](../specs/049-change-notes-in-clips/decisions.md#device-test))            | 2026-12-29 |
| Know which project is open                    | `mpc.project` has neither name nor path                                                  | Read it over SSH                                                                                                      | 2026-12-25 |
| Category of a preset                          | Only the name of the preset                                                              | File names on the MPC, for some plugins ([follow-up](../specs/052-preset-category/requirements.md#preset-categories)) | 2026-12-20 |
| Read, write or delete a file                  | `mpc.filesystem` holds only `Help`, unlike the SDK (tried on 3.11.0.12); no `os` library | Over SSH                                                                                                              | 2026-12-29 |
| Tune of a pad or layer                        | `currentInstrument` has index, pan and volume only                                       | Read it from the copy                                                                                                 | 2026-12-25 |
