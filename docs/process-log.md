# Process log

What each step of the [workflow](../CONTRIBUTING.md#workflow) brings, one entry per spec, so that the workflow gets better
with facts: which step needs the user, which one can an AI do alone, which one finds nothing. The rules for writing and
reading it are in [build.md](process/build.md#process-log).

The table of a step has one row per column of the board, "Intent" to "Pull request", with what the step brought next to what it cost:
dollars at fixed list prices and the number of runs of agents, printed by `tools/cost.py log NNN` ([063](../specs/063-cost-of-ai-work/)).
The dollars are a weight for comparing, not a bill. `not measured` means the logs were gone, `incomplete` that the step began before
it was counted. Below the table: the answers to alerts and the share of work that belongs to no spec. Reviews by agents are named in the
row of their step. Steps after the entry was written are added on `main` after the merge.

**Could have been found in** is the column that counts: the earliest step in which the finding could have come up.

## Changes to the workflow so far

| Date       | Change                                                                                                                                  | Reason                                                                |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| 2026-11-29 | Spec check and AI review, first as a trial over three pull requests, kept                                                               | found real bugs that the tests had missed                             |
| 2026-12-05 | Requirements review after the grill phase                                                                                               | 17 real findings in a spec that had just been grilled (015)           |
| 2026-12-11 | Requirements review with Sonnet instead of Opus                                                                                         | thorough enough, fewer tokens                                         |
| 2026-12-11 | No second full AI review after the review fixes                                                                                         | fixes that only tidy up need none                                     |
| 2026-12-12 | Specs on `main`, a pull request only for the build                                                                                      | two rounds per spec were too much for one person                      |
| 2026-12-20 | A fix is reviewed again only where a mistake is costly                                                                                  | for the rest the tests are enough                                     |
| 2026-12-20 | Ideas are challenged first, Definition of Ready                                                                                         | settle whether something is worth it before it is specified           |
| 2026-12-26 | Process log; rules for the repo stand in the repo; branches are squashed before the pull request                                        | decide with facts; many small commits made history hard to read       |
| 2026-12-29 | State of the specs on a board; a spec in Ready is built without a "build it" of its own; the AI decides whether a code review is needed | two agents could take the same spec; ready specs waited for a word    |
| 2026-12-30 | The user only at intent and merge; end-to-end test instead of the manual test, its checks written first                                 | too much time between idea and merge                                  |
| 2026-12-31 | One spec review after the end-to-end checks replaces the requirements review and the spec check                                         | one look at the whole spec with its checks instead of two before      |
| 2027-01-01 | Work goes to `develop`, the pull request is the release to `main` ([ADR 0015](adr/0015-develop-branch-pr-for-release.md))               | a whole run per spec held the MPC long, its pull request added a wait |
| 2027-01-01 | Grill in blocks: save to the files, then clear the conversation                                                                         | everything said is read again at every further question               |

The first look at the log is due after three specs, counted from 041.

## 041 Script install (2026-12-26, PR #26)

A small spec, built in one part. [Requirements](../specs/041-script-install/requirements.md)

| Step                            | Who      | Result                                      | Cost                    |
| ------------------------------- | -------- | ------------------------------------------- | ----------------------- |
| Idea                            | user, AI | 3 findings of the user, concept turned over | 3 rounds                |
| Requirements review, spec check | –        | left out (small spec)                       | –                       |
| Build                           | AI       | done, tests green                           | not measured            |
| AI review                       | Opus     | 4 findings, 4 real                          | 95,000 tokens, 1 minute |
| Manual test                     | AI, user | no error                                    | 2 runs                  |
| Code review                     | user     | no comments                                 | not measured            |

| #   | Finding                                                               | Found by      | Step             | Kind          | Could have been found in                            |
| --- | --------------------------------------------------------------------- | ------------- | ---------------- | ------------- | --------------------------------------------------- |
| 1   | Installing must not build: a user of a release has nothing to build   | user          | idea             | wrong concept | the follow-up the idea came from                    |
| 2   | Two topics in one spec                                                | user          | idea             | scope         | idea: the AI saw it and left it                     |
| 3   | Job story hard to understand                                          | user          | idea             | wording       | writing the intent                                  |
| 4   | Hint for a missing script names no command and a section that is gone | AI review     | review           | wrong message | build: hold all messages against the decision       |
| 5   | Hint names an option the command does not have                        | AI review     | review           | wrong message | build, like 4                                       |
| 6   | The new test cannot find 4 and 5                                      | AI review     | review           | test gap      | build                                               |
| 7   | A warning is no longer tested                                         | AI review     | review           | test gap      | build: go through deleted tests one by one          |
| 8   | The fix for 4 broke a decision of 004                                 | existing test | after the review | broken rule   | review: hold a proposed fix against older decisions |
| 9   | Commands missing in `architecture.md`                                 | AI            | before the merge | docs          | earlier specs                                       |
| 10  | Questions of 040 forgotten in the device test                         | AI            | after the merge  | forgotten     | writing the manual test                             |

One spec proves nothing. First impression: the user was needed for the idea, which no code review would have corrected;
all findings in the code came from the AI review and the tests.

## 046 Backlog board (2026-12-29)

Workflow only, no change to the tool. Built in one go at the wish of the user, who looks at the result. [Requirements](../specs/046-backlog-board/requirements.md)

| Step                                     | Who      | Result                                                 | Cost                      |
| ---------------------------------------- | -------- | ------------------------------------------------------ | ------------------------- |
| Idea, with a trial in a throwaway folder | user, AI | 4 findings of the user, place of the board turned over | many short rounds         |
| Requirements review, spec check          | –        | left out                                               | –                         |
| Build                                    | AI       | done, tests green                                      | not measured              |
| AI review                                | Opus     | 12 findings, 12 real                                   | 124,000 tokens, 3 minutes |
| Manual test                              | user, AI | 4 findings, all 6 tests passed                         | not measured              |
| AI review of the changes since then      | Opus     | 6 findings, 6 real (2 important)                       | 112,000 tokens, 3 minutes |
| Code review                              | user     | left out, see below                                    | –                         |

| #   | Finding                                                                      | Found by      | Step          | Kind          | Could have been found in                                       |
| --- | ---------------------------------------------------------------------------- | ------------- | ------------- | ------------- | -------------------------------------------------------------- |
| 1   | A board in the repo has one state per branch                                 | user          | idea          | wrong concept | the trial: the AI saw the conflict and only made a rule for it |
| 2   | Mere ideas do not belong on the board                                        | user          | idea          | scope         | idea                                                           |
| 3   | Others must be able to read the state                                        | user          | idea          | gap           | the change of the place                                        |
| 4   | Others must be able to make a board from the overview                        | user          | idea          | gap           | like 3                                                         |
| 5   | A lost board could not be made again, though promised                        | AI review     | review        | bug           | requirements review                                            |
| 6   | Giving back a card needed an option the rules forbid                         | AI review, AI | review        | contradiction | trying every documented command                                |
| 7   | The same number twice from two worktrees                                     | AI review     | review        | bug           | requirements review                                            |
| 8   | An error left half a board                                                   | AI review     | review        | bug           | build                                                          |
| 9   | A board inside the public repo was possible                                  | AI review     | review        | gap           | requirements review                                            |
| 10  | Seven smaller ones: way back from parked, kind and title of a card, wording  | AI review     | review        | gaps, docs    | build                                                          |
| 11  | Not clear which card is next: only the order in a column was settled         | user          | manual test   | gap           | requirements                                                   |
| 12  | The card links to a folder that cannot be opened                             | user, AI      | manual test   | bug           | build: click the link once                                     |
| 13  | Files open in vi, which the browser cannot start                             | user          | manual test   | bug           | build, like 12                                                 |
| 14  | The rules do not say how to see waiting cards as text                        | two agents    | manual test   | gap           | the trial with two agents                                      |
| 15  | The documented command for a moved card is refused, even for its holder      | AI review     | second review | contradiction | trying every documented command, like 6                        |
| 16  | The board in use runs a script from the worktree, which goes after the merge | AI review     | second review | gap           | build                                                          |
| 17  | Four smaller ones: a faulty card stops the links of all, wrong message, docs | AI review     | second review | bug, docs     | build                                                          |

The code review was left out for this spec, on the recommendation of the AI and by decision of the user: the code is only tooling for the workflow and
never touches the MPC, both important findings of the second review were in rules and setup, and what the first review missed came up in use,
not by reading. From now on the assistant decides this itself (D18).

During the second review the reviewer wrote three cards into the real board and made a worktree by mistake: its trial folder had not been created, and the
commands ran in the project instead. Everything was removed again.

## 064 Lua reference for firmware 3.11 (2026-12-29, PR #29)

Docs and tools only, nothing runs on the MPC. [Requirements](../specs/064-lua-reference-3.11/requirements.md)

| Step         | Who      | Result                                                                    | Cost         |
| ------------ | -------- | ------------------------------------------------------------------------- | ------------ |
| Intent       | user, AI | approved; 030 dropped, as the SDK gives its list                          | not measured |
| Requirements | user, AI | D3 to D6                                                                  | not measured |
| Design       | AI       | design and manual test                                                    | $0.44        |
| Ready        | AI       | Definition of Ready met                                                   | $0.05        |
| Build        | AI       | done, tests green                                                         | $1.03, 1 run |
| AI review    | Opus     | 2 important and 7 small findings, all fixed                               | $1.84, 1 run |
| Manual test  | user, AI | all 4 tests passed                                                        | $0.41        |
| Code review  | AI       | left out: docs and laptop tools only, easy to take back, covered by tests | –            |
| Pull request | user     | merged, PR #29                                                            | $0.02        |

No spec: 52% of $28.05 since 2026-12-29.

| #   | Finding                                                             | Found by  | Step      | Kind      | Could have been found in                    |
| --- | ------------------------------------------------------------------- | --------- | --------- | --------- | ------------------------------------------- |
| 1   | A changed page of the SDK was read halfway                          | AI review | AI review | bug       | build: change each special case of the page |
| 2   | `SetCurrentTrack` showed in its row what a test contradicts         | AI review | AI review | wrong doc | build: hold the row against D4              |
| 3   | Seven smaller ones: stack traces, wording, docs, names of arguments | AI review | AI review | docs      | build                                       |

## 038 End-to-end tests on the device (2026-12-29)

`npm run e2e` tries writing, copying, refusing and taking back on the real MPC, with a safety copy of the open project first.
[Requirements](../specs/038-e2e-on-device/requirements.md)

| Step         | Who      | Result                                                                                                           | Cost          |
| ------------ | -------- | ---------------------------------------------------------------------------------------------------------------- | ------------- |
| Intent       | user, AI | approved, adjusted once with D12                                                                                 | not measured  |
| Requirements | user, AI | D1 to D13, nine device tests; requirements review 14 findings, 13 real                                           | not measured  |
| Design       | AI, user | design and manual test                                                                                           | not measured  |
| Ready        | AI       | Definition of Ready met                                                                                          | $6.63, 1 run  |
| Build        | AI       | spec check nothing blocking; code, tests, first runs on the MPC, each group broken once; one gap found and fixed | $2.73, 1 run  |
| AI review    | Opus     | build: 3 important and 7 small; fixes: 2 important and 3 small                                                   | $5.70, 2 runs |
| Manual test  | AI, user | passed; only the steps that need the user were tried                                                             | not measured  |
| Code review  | user     | needed, as the code writes and deletes on the MPC; nothing to change, one follow-up                              | not measured  |
| Pull request | user     | –                                                                                                                | –             |

No spec: 42% of $57.96 since 2026-12-29.

| #   | Finding                                                                   | Found by     | Step      | Kind            | Could have been found in               |
| --- | ------------------------------------------------------------------------- | ------------ | --------- | --------------- | -------------------------------------- |
| 1   | A script that cannot reload itself passed Install                         | AI, on MPC   | Build     | gap in a test   | design: who does the reload?           |
| 2   | A new safety copy could be deleted when the clock of the MPC was set back | AI review    | AI review | data loss       | design: a clock that cannot be trusted |
| 3   | Ctrl+C cut off the cleaning up                                            | AI review    | AI review | bug             | build: a test with a terminal signal   |
| 4   | The project file of a failed group did not show the failure               | AI review    | AI review | misleading      | build: open the file of a broken run   |
| 5   | A fix kept the wrong copies one run later                                 | short review | AI review | broken by a fix | review fix                             |
| 6   | A copy the user had saved again could be deleted                          | short review | AI review | data loss       | first AI review                        |

## 052 Preset category (2026-12-30)

The category of each instrument preset is read from the names of the preset files on the MPC.
[Requirements](../specs/052-preset-category/requirements.md)

| Step         | Who      | Result                                                                                       | Cost                      |
| ------------ | -------- | -------------------------------------------------------------------------------------------- | ------------------------- |
| Intent       | user, AI | approved, changed twice and approved again                                                   | not measured              |
| Requirements | user, AI | D1 to D9, device tests; requirements review 13 findings, 12 real                             | $7.06, 1 run (incomplete) |
| Design       | AI, user | design and manual test                                                                       | $1.88                     |
| E2E checks   | AI       | no new check: `npm run e2e` cannot check categories                                          | $0.17, 1 run              |
| Build        | AI       | spec check no open question; code and tests                                                  | $0.70                     |
| AI review    | Opus     | build: no important and 4 small findings, all fixed; 2 dropped                               | $1.79, 1 run              |
| Manual test  | user     | left out by the user                                                                         | not measured              |
| Code review  | AI       | left out: only reads on the MPC, easy to take back, covered by tests and a run on the device | –                         |
| Pull request | user     | –                                                                                            | –                         |

No spec: 46% of $110.37 since 2026-12-29.

| #   | Finding                                                                 | Found by   | Step         | Kind          | Could have been found in               |
| --- | ----------------------------------------------------------------------- | ---------- | ------------ | ------------- | -------------------------------------- |
| 1   | Homage has categories, against the older statement that it has none     | AI, on MPC | Requirements | wrong doc     | intent: look at the preset folders     |
| 2   | A hyphen in the name of a user's preset was read as a category          | AI review  | AI review    | wrong output  | build: a test with a hyphen            |
| 3   | The instructions explained `probably …` only for one of its two cases   | AI review  | AI review    | docs          | build: hold the text against D7 and D8 |
| 4   | Five behaviours could be broken without a test of the spec noticing     | AI review  | AI review    | gap in a test | build: break each behaviour once       |
| 5   | The new module was missing in two diagrams although the task was ticked | AI review  | AI review    | docs          | build                                  |

## 065 End-to-end test: screen, sound, script interface (2026-12-30)

The end-to-end test sees and operates the screen of the MPC, hears what it plays and calls its script interface.
[Requirements](../specs/065-e2e-screenshot/requirements.md)

| Step         | Who  | Result                                                                                       | Cost         |
| ------------ | ---- | -------------------------------------------------------------------------------------------- | ------------ |
| E2E checks   | AI   | three new groups and a run with a wrong password, failing                                    | not measured |
| Build        | AI   | five parts; on the MPC found that a key without release is held                              | not measured |
| AI review    | Opus | one review per part: no important and 31 small findings, all fixed; 18 dropped               | not measured |
| Whole run    | AI   | not passed: group Screen fails at times; a too tight limit and a too short wait found, fixed | not measured |
| Code review  | user | needed (screen of the MPC with password, taps; a new pattern); approved without comments     | –            |
| Pull request | user | –                                                                                            | –            |

| #   | Finding                                                         | Found by   | Step      | Kind          | Could have been found in                  |
| --- | --------------------------------------------------------------- | ---------- | --------- | ------------- | ----------------------------------------- |
| 1   | The MPC holds a key without release and drops the next press    | AI, on MPC | Build     | wrong output  | research: type a word with a double press |
| 2   | Several safety rules of operating had no test that noticed      | AI review  | AI review | gap in a test | build: break each rule once               |
| 3   | The limit for the end of a sound after the stop was too tight   | AI, on MPC | Whole run | wrong limit   | review fix: run it on the MPC             |
| 4   | Writing many notes can take longer than the wait for the answer | AI, on MPC | Whole run | wrong output  | part 5, where it showed first             |
| 5   | The first tap on the menu button sometimes has no effect (open) | AI, on MPC | Build     | flaky check   | not clear, cause unknown                  |

## 048 Write on every track type (2026-12-30)

Clips and copies on drum, keygroup, plugin, MIDI and CV tracks, drum notes by pad.
[Requirements](../specs/048-write-on-every-track-type/requirements.md)

| Step                   | Who      | Result                                                                                   | Cost                       |
| ---------------------- | -------- | ---------------------------------------------------------------------------------------- | -------------------------- |
| Intent                 | user, AI | approved                                                                                 | not measured               |
| Requirements           | user, AI | D1 to D17, device tests                                                                  | not measured               |
| AI requirements review | AI       | 8 findings, 8 real                                                                       | not measured               |
| Design                 | AI       | design, three parts                                                                      | not measured               |
| E2E checks             | AI       | a group for writing per track type, more in the groups Write, Copy, Refuse and Take back | $9.22, 3 runs (incomplete) |
| Build                  | AI, user | spec check nothing to change; code and tests; conversation met; 8 of 9 groups on the MPC | $2.77                      |
| AI review              | Opus     | build: 1 important and 5 small findings, all fixed; 4 dropped                            | $2.68, 1 run               |
| Code review            | user     | needed: the script now writes into songs on five track types instead of one              | –                          |
| Pull request           | user     | –                                                                                        | –                          |

No spec: 48% of $229.02 since 2026-12-29.

| #   | Finding                                                                      | Found by   | Step      | Kind          | Could have been found in                    |
| --- | ---------------------------------------------------------------------------- | ---------- | --------- | ------------- | ------------------------------------------- |
| 1   | The end-to-end run ended at the question of the MPC about unsaved changes    | AI, on MPC | Build     | test setup    | E2E checks: load the project a second time  |
| 2   | The first tap on the menu button had no effect (known from 065, open)        | AI, on MPC | Build     | flaky check   | not clear, cause unknown                    |
| 3   | On a kit without clips the assistant could not see which sound lies on a pad | AI review  | AI review | missing case  | requirements: each view for an unplayed kit |
| 4   | Refusal texts and a copy within one track had no test that noticed           | AI review  | AI review | gap in a test | build: break each behaviour once            |
| 5   | Two different usual notes for the pads F13 to H16; a helper existed twice    | AI review  | AI review | wrong output  | build: one way per task                     |
| 6   | Two texts were not complete                                                  | AI review  | AI review | docs          | build: hold the texts against D12           |

## 056 Longer clips and more notes (2027-01-02)

Clips up to 40 000 beats, and writes with more notes, sent in parts (protocol 5).
[Requirements](../specs/056-longer-clips/requirements.md)

| Step        | Who      | Result                                                                                         | Cost           |
| ----------- | -------- | ---------------------------------------------------------------------------------------------- | -------------- |
| Intent      | user, AI | approved                                                                                       | $3.11, 1 run   |
| Spec        | AI       | requirements, design, spec review in 3 runs                                                    | $17.55         |
| E2E checks  | AI       | written and failing                                                                            | $2.93, 1 run   |
| Build       | AI       | length first, then four stages; on the MPC found that parts sent back to back are lost, fixed  | $5.48          |
| AI review   | Opus     | the length and one review per stage: no important and 28 small findings, fixed; 23 dropped     | $7.04          |
| Code review | user     | needed (what is written to the MPC, new patterns); two comments claimed more than was measured | $0.35 until it |

## What the AI review finds

Important, small, dropped and missed are explained in [build.md](process/build.md#findings-of-the-ai-review). Missed ones are added
when they come up, also after the merge.

| Spec | Review of              | Important | Small | Dropped | Missed                          |
| ---- | ---------------------- | --------- | ----- | ------- | ------------------------------- |
| 046  | the build              | ?         | ?     | 0       | 2 (12 and 13 in the list above) |
| 046  | the changes since then | 2         | 4     | 0       | 0                               |
| 064  | the build              | 2         | 7     | 0       | 0                               |
| 038  | the build              | 3         | 7     | 0       | 0                               |
| 038  | the changes since then | 2         | 3     | 0       | 0                               |
| 052  | the build              | 0         | 4     | 2       | 0                               |
| 065  | the build, by part     | 0         | 31    | 18      | 0                               |
| 048  | the build              | 1         | 5     | 4       | 0                               |
| 056  | the build, by part     | 0         | 28    | 23      | 0                               |

`?`: 12 real findings, not sorted by weight at the time.

## Reviews before 041

Collected from the commit messages on 2026-12-26, before the history was squashed. Real / findings; a second pair is a second
review; `?` means that the real ones were not counted, `–` that there was no such step or no number was written down (008 and
035 had reviews of the build without one).

| Spec                 | Requirements review | Spec check | Review of the build |
| -------------------- | ------------------- | ---------- | ------------------- |
| 012                  | –                   | 22 / 23    | 15 / 15             |
| 003                  | –                   | 28 / 40    | 15 / 15             |
| 004                  | –                   | 21 / 25    | 10 / 10             |
| 015                  | 17 / 20             | 11 / 19    | 8 / 8, 4 / 4        |
| 016                  | 17 / 17, 13 / 13    | 13 / 19    | 8 / 8, 6 / 6        |
| 017                  | 18 / 18, 16 / 16    | 27 / 29    | 9 / 9, 4 / 4        |
| 019                  | 14 / 14             | –          | 7 / 7               |
| 023                  | 11 / 11             | 10 / 10    | 5 / 5, 2 / 2        |
| 024                  | 9 / 9               | 10 / 10    | –                   |
| 025                  | –                   | –          | 14 / 16, 7 / 9      |
| 005                  | –                   | –          | 9 / 12, 1 / 1       |
| 028                  | 17 / 20             | –          | 19 / 25             |
| 026                  | –                   | –          | 2 / 2               |
| 007                  | 14 / 15             | 9 / 20     | 9 / 10              |
| 008                  | 20 / 35             | 11 / 21    | –                   |
| 037                  | 16 / 27             | 10 / 16    | ? / 14              |
| 009                  | ? / 18              | –          | ? / 10, 4 / 4       |
| 035                  | 23 / 25             | 20 / 20    | –                   |
| **Sum, without `?`** | 205 / 240           | 192 / 252  | 158 / 172           |

What stands out:

- **The review of the build has the least noise**, the spec check the most: about every fourth of its points was none.
- **A second review of the fixes found real bugs**: in 025 the fix for a byte order mark did not work in the build, and the
  test only looked at a part of it. Since 2026-12-20 it runs only where a mistake is costly.
- **The test on the device finds what no review sees**: the tune of the drum program (021), what the overview says about a
  track (008), what `ping` says when the script is silent (035).
- **"Real" was judged by the assistant itself**, so the numbers are rather too good.

## 063 Cost of AI work (2026-12-29)

Workflow only, no change to the tool; the script that counts is not part of this repo. The first spec with cost per step, counted only from
the build on. [Requirements](../specs/063-cost-of-ai-work/requirements.md)

| Step         | Who      | Result                                                                                                            | Cost                      |
| ------------ | -------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------- |
| Intent       | user, AI | before the count existed                                                                                          | –                         |
| Requirements | user, AI | before the count existed; requirements review 8 findings, 8 real                                                  | –                         |
| Design       | AI, user | before the count existed                                                                                          | –                         |
| Build        | AI       | spec check 13 open points, none blocking; code and tests. The AI review was started while the card still lay here | $1.58, 1 run (incomplete) |
| AI review    | Opus     | build: 4 important findings, fixed; fixes: no important one                                                       | $1.30, 1 run              |
| Manual test  | AI, user | passed: part A by the AI, part B by the user                                                                      | –                         |
| Code review  | AI       | left out: no music, MPC or rights concerned, easy to take back, covered by tests, manual test and two AI reviews  | –                         |
| Pull request | user     | –                                                                                                                 | –                         |

No spec: 43% of $5.06 since 2026-12-29.

| #   | Finding                                                            | Found by     | Step      | Kind            | Could have been found in                      |
| --- | ------------------------------------------------------------------ | ------------ | --------- | --------------- | --------------------------------------------- |
| 1   | A measured cost turned into "not measured" after a log was deleted | AI review    | AI review | wrong number    | design: when is something missing?            |
| 2   | An archived card kept the other cards held                         | AI review    | AI review | lock            | build: a test with two cards                  |
| 3   | The value of an option was noted as the card                       | AI review    | AI review | lock            | build: a test with another order of arguments |
| 4   | No alert for a step that grew after its count                      | AI review    | AI review | missed case     | design: held against the requirement          |
| 5   | The flag `--force` kept a take from being noted                    | short review | AI review | broken by a fix | review fix                                    |
