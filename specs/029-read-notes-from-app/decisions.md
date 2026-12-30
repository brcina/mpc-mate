# 029 Read notes from the running app: decisions

Older points are in [requirements.md](requirements.md) ("Facts", "Direction").

## Before the requirements (2026-12-30)

Found when the requirements were to be written. Nothing here is decided. Read in the specs, nothing tried on the MPC (it was in use).

- **The approval does not hold:** the intent was from 2026-12-29 and had no numbered expectations
  ([spec.md](../../docs/process/spec.md#approving-the-intent)), and the requirements were neither written nor reviewed. It now has E1 to E6.
  The card goes back to Intent, the requirements follow after the approval.

**Challenged again: the gain has become smaller**

- **Seeing that something changed no longer needs this spec.** The number of undo steps tells it, tried on 3.11.0.12
  ([040](../040-lua-api-probe/requirements.md), Q4). It includes undone steps, so an Undo alone does not show.
  [047](../047-reading-undisturbed/intent.md) can save only after a change with that, without waiting for the answer here.
- **Changing notes no longer needs the bridge:** [049](../049-change-notes-in-clips/requirements.md) does it through a file that the MPC loads.
- **What is left:** the newest notes while the music plays, and no blocked screen after a change (about 1 s for 47 MB,
  [007](../007-message-channel-to-script/requirements.md)).
- **The bridge could hardly be used even if it works:** [ADR 0004](../../docs/adr/0004-write-only-to-new-clips.md) forbids patching the
  app, and [ADR 0014](../../docs/adr/0014-change-clips-the-user-names.md) has confirmed that on 2026-12-30. On the Live III its
  profile for 3.11 has never been run, and a fault takes the app down.
- **Memory from outside patches nothing** and has been done before: the salt was read from the running app this way
  ([005](../005-script-signing/requirements.md), D2). But ADR 0004 also says "only the official script API". Using it in the tool needs an ADR as well.

**Proposals, for the user to decide**

1. Try only the memory from outside; leave the bridge out. If the memory fails, the answer is "no, not in a way we would use".
2. A limit for the memory: if after two sessions on the MPC the notes of one clip are not found, the answer is "no".
3. 047 no longer waits for 029, and 029 comes after it or is parked. Changes "029 first" (user, 2026-12-29).

**Trials on the MPC, planned only**

In a throwaway project, one agent at a time. How the answer is recognised:

| Nr. | Trial                                                                           | Answer is yes if                                                     | For    |
| --- | ------------------------------------------------------------------------------- | -------------------------------------------------------------------- | ------ |
| T1  | Compare the build ID of the app with the profile `gen2-3.11.0.12` of the bridge | they are equal; otherwise its addresses are of no use                | E1     |
| T2  | Find project, tracks and clips in `/proc/<pid>/mem`, reading only               | a clip with known, unusual notes is found again after an app restart | E1     |
| T3  | Read a drum and a plugin track, then save a copy                                | position, note, velocity and length are equal for every note         | E2     |
| T4  | The same while the MPC plays, many times in a row                               | no read differs from the copy, the user notices nothing              | E3     |
| T5  | Measure all clips of a large project, next to the copy of today                 | a number for each                                                    | E4     |
| T6  | Bridge, only if proposal 1 is declined and after a yes to the restarts          | `hello` says ready, T3 to T5 hold, nothing is left after removing it | E1, E5 |

T2 needs a restart of the app, which only the user allows. T4 needs the user to listen.
