# 064 Lua reference for firmware 3.11: AI review

What a second AI found in the code. The kinds are explained in "Findings of the AI review" in `CONTRIBUTING.md`.
All findings are fixed (commit "064: fixes for the findings of the AI review").

| Date       | Model | Reviewed       | Important | Small | Dropped | Missed |
| ---------- | ----- | -------------- | --------- | ----- | ------- | ------ |
| 2026-12-29 | Opus  | build, eab321d | 2         | 7     | 0       | 0      |

## Important

### 1. A changed page of the SDK is read halfway

- **How to see it:** change the wording or layout of one line of a copy of the page, then run `npm run lua-sdk` on it.
- **What happens:** the command ends well and writes `sdk.json` with members missing or in the wrong table.
- **What should happen:** it names the line and writes nothing (R3).
- **What it leads to:** wrong entries in the reference after an update of the SDK.
- **Proof:** "064/R3: a page that has changed its wording or layout is not read halfway" fails (commit 5efd9c4).
- **Settled:** fixed in `sdk.ts`: each of these cases is now an error that names the line. The A8 test counts a table and its
  `[i]` separately. The test of the proof passes, and the real page is read as before.

### 2. `SetCurrentTrack` shows what a test contradicts

- **How to see it:** the row of `SetCurrentTrack` in `mpc.tracks`.
- **What happens:** `SetCurrentTrack(trackName: string)`, from the SDK alone, marked `seen, program, SDK, tested`; the test
  that it takes the number stands far below.
- **What should happen:** the test comes first (D4, E3).
- **What it leads to:** a script gives the name where a number is wanted.
- **Proof:** `reference.md` of eab321d, the row and the line under "Tested".
- **Settled:** fixed: the description in `notes.json` says that in a test it took the number over all tracks.

## Small

All fixed:

1. The introduction says that where the program gives no type, the one shown is the SDK's.
2. `lua-sdk` prints an error without a stack trace; a test runs the command.
3. The reason for `mpc.force.qlinks[i]` in `design.md` is corrected; the table stays uncopied.
4. `State` of `clipProperties` refers to `sceneProperties[i]` for the values.
5. The follow-up "Lua reference still lists the names of 3.10" is settled, 030 is dropped.
6. `join.ts` is in `docs/development.md`, the header comments carry no `064`, `joinFunction` takes the sources.
7. `sameCall` compares the names of the arguments; its new test fails without the change.

## Dropped

None.

## Missed

None so far.
