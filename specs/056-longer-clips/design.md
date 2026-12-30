# 056 Design

How [requirements.md](requirements.md) is built. **Status:** ready 2026-12-30

## Chosen way

The way of a write stays. Two numbers change (longest clip, protocol), one refusal gets its own text, and the texts follow the numbers.

```mermaid
flowchart TD
  ask["write_clip or --beats"] --> tool{"Tool: whole number,<br/>1 to 40 000 beats?"}
  tool -- no --> refused["Refused, nothing sent:<br/>40 000 is the longest length tried"]
  tool -- yes --> proto{"Script: same<br/>protocol number?"}
  proto -- no --> old["Refused:<br/>script is outdated"]
  proto -- yes --> range{"Script: 1 to<br/>40 000 beats?"}
  range -- no --> invalid["Refused: malformed"]
  range -- yes --> set["Create the clip,<br/>set clip end and loop end"]
  set -- "the MPC raises an error" --> back["Clip removed,<br/>answer: The MPC says …"]
  set -- ok --> done["Written"]

  classDef ai fill:#3b82f6,stroke:#1e3a8a,color:#fff
  classDef device fill:#22c55e,stroke:#14532d,color:#000
  classDef side fill:#9ca3af,stroke:#374151,color:#000
  class ask,tool ai
  class proto,range,set,done device
  class refused,old,invalid,back side
```

**Why this way is clean:** the limit was only a number of ours, so the number is changed where it is checked, without a second way for long clips.
The script already compares the protocol before it looks at the request, and already removes the clip when a call fails; both are only used.

**Considered:**

- No longest length at all: above 40 000 beats nothing is measured, and the script could not see that the MPC shortened a clip (D4).
- The tool sends its limit along and the script checks against that: the script would no longer protect the MPC from a wrong tool.
- The protocol stays at 4 and "malformed" is read as "outdated" for more than 64 beats, as [048](../048-write-on-every-track-type/design.md) does for its track types:
  that guesses the cause from the request, and D5 has decided for the number. What it costs is under "The protocol goes to 5".

## Modules

| File                                         | Change                                                                                                                                      |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/write.ts`                               | `MAX_BEATS` 40 000; more than that gets a refusal of its own, apart from "must be a whole number"                                           |
| `src/mpc/mpcmate.lua`                        | the longest length as a named constant next to `MAX_NOTES`; `VERSION` 5                                                                     |
| `src/channel.ts`                             | `PROTOCOL` 5                                                                                                                                |
| `src/cli.ts`                                 | help of `--beats` from `MAX_BEATS` instead of a typed 64                                                                                    |
| `src/mcp.ts`                                 | description of `write_clip`: the time (the length comes from `MAX_BEATS` already)                                                           |
| `docs/usage.md`, `README.md`                 | length and time of a write; `docs/assistant-interface.md` is generated (`npm run docs`); the number 4 in the `docs/architecture.md` diagram |
| `tools/e2e/groups.ts`, `report.ts`, `run.ts` | group "Long clips", its time in the report, the text for a script of another protocol                                                       |

The next change of the longest length touches `MAX_BEATS` and the constant in the script; a test keeps the two equal, as one already does for the protocol.
ADR 0012 also says "well under a second"; it stays, as a record of its day.

## Interfaces and data

**Longest length:** 40 000 beats are 38 400 000 pulses (960 per beat).

**Texts:**

- Above the limit: `the longest clip is 40000 beats, the longest length tried on the MPC`. For 0, 1.5 and the like the text of today stays, with 40000.
- Time in `write_clip` and usage: `Usually answers within a second; with many notes it takes a few seconds (256 notes: about 3).` The README says it for commands in general:
  well under a second, except a write with many notes.

### The protocol goes to 5

An installed script of protocol 4 refuses **every** command of the new tool except `ping`, also reading the state, the copy of the open project and the reload.
The answer is "script is outdated" with the command to install it, as today. As the reload is refused too, `script install` copies the files and then says to switch
Unverified Controller Scripts off and on once, or to use `--restart`.

**The end-to-end run** needs a script of protocol 5 on the MPC before it starts, because it takes its safety copy before it installs. The script of `main` is of no
use here. So, once before the run, the tool of `main` (protocol 4) installs the script of the branch; the running script accepts its reload, and the open project stays open:

```sh
npm run build-script                                              # in the worktree of 056
node src/cli.ts script install <worktree>/build/mpcmate.lua       # in the checkout of main, before 056 is merged
```

The message of `run.ts` for a script that does not fit names this case as well. From then on a branch with protocol 4 no longer reaches the MPC until it is rebased.

## Errors

| Case                                   | Who notices | What the user reads                                                       |
| -------------------------------------- | ----------- | ------------------------------------------------------------------------- |
| more than 40 000 beats                 | tool        | the longest length tried on the MPC, nothing sent                         |
| the same, straight to the script       | script      | malformed; nothing changed                                                |
| script of protocol 4                   | script      | script is outdated, and how to install the current one                    |
| the MPC raises an error for the length | script      | "Not written: … the clip was taken out again … The MPC says: …", as today |
| more than 256 notes                    | tool        | at most 256 notes in one clip, as today                                   |
| no answer within 5 s                   | tool        | may have been written after all, as today; nothing is repeated            |

## Testing

`npm test`, failing first:

- `test/write.test.ts`: 40 000 beats are planned as 38 400 000 pulses; 0, 1.5 and 40 001 are refused and the port is never opened; 40 001 names 40000; a note ending
  after beat 128 of 128 is refused (AK7). An answer `refused outdated` to 128 beats reads "script is outdated" (AK9).
- `test/lua/mpcmate_test.lua`, made-up MPC: 40 000 beats are written, 40 001 refused without a call to the MPC (AK7); a request of 128 beats with protocol 4 is
  "outdated", not "invalid", without a call (AK9); an error in `SetClipEnd` and one in `SetClipLoopEnd`: slot empty, other clips the same, the error in the answer (AK4).
- `test/mpcmate.test.ts`: the longest length in the script equals `MAX_BEATS`.
- `test/mcp.test.ts` and the help of `write`: 40000 is there, "1 to 64" and "well under a second" are not (AK8).
- Made-up answers with "4" (`pong 4`, `ready 4`) become 5 where the test compares them with the tool.

**End-to-end**, group "Long clips" behind "Write". The sequence of the test project is 16 beats long; the group reads that from the saved file and fails if it is not
shorter than 128 beats, so that AK2 proves something.

| Slot            | Clip                                                       | Criterion |
| --------------- | ---------------------------------------------------------- | --------- |
| Lead, scene 1   | 128 beats, a note in the first and one in the last beat    | AK1       |
| Lead, scene 2   | 128 beats, notes only in the first 32                      | AK2       |
| Lead, scene 3   | 40 000 beats, a note in the first and one in the last beat | AK3       |
| Lead 2, scene 1 | 128 beats, 256 notes; at most 5 s, the time in the report  | AK5       |
| Lead 2, scene 2 | 257 notes: refused, the text names 256, project unchanged  | AK6       |

One saved copy after the first four, one after the refusal. Clip end, loop end and notes are compared by `compare.ts`; the comparison of lengths comes from 048.
`test/e2e-mpc.ts` (made-up MPC) keeps the lengths too, and `test/e2e.test.ts` shows that the group fails for a clip that is too short.

**Not verified:** how a clip of this length looks on the screen and plays (T1 did not look at it either); no expectation asks for it.

## What depends on other specs

- **[048](../048-write-on-every-track-type/design.md) first.** It is about to be built, changes the same places in `write.ts`, `mpcmate.lua`, `mcp.ts` and `groups.ts`, and its
  branch already compares clip end and loop end. Built side by side, the comparison would be made twice, and after the run of 056 the branch of 048 could no longer reach the
  script on the MPC. The card waits for it.
- **[066](../066-take-back-full-history/requirements.md)** changes other functions of the script (history, take back). No conflict in what they do; whoever comes second rebases, and
  its end-to-end run needs the protocol number of `main`.
- **[049](../049-change-notes-in-clips/requirements.md)** takes over 40 000 beats if it is built after this one.

## Stages

One stage: all files above, AK1 to AK9, proven by `npm test` and the group "Long clips".
