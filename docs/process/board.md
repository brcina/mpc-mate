# The board and the cost of a step

Part of the workflow of `mpc-mate`; the overview is in [CONTRIBUTING.md](../../CONTRIBUTING.md#workflow).

## The board

The state of every open spec lies on one [Backlog.md](https://github.com/MrLesk/Backlog.md) board, the only place for status
([ADR 0013](../adr/0013-state-on-a-board-outside-the-repo.md)). It lies outside this repo, so that there is one state and not one
per branch. The public overview in [ROADMAP.md](../../ROADMAP.md) is made from it.

```sh
npm run board -- <folder>                           # make a board of your own from ROADMAP.md, once; <folder> outside this repo
npm run backlog -- browser                          # open it, then /board
npm run backlog -- task list --plain                # the same as text, without the names
npm run backlog -- task view 62 --plain             # one card, with the name of who holds it
npm run backlog -- task edit 62 -a @build-062       # take a card, as @<step>-<number>
npm run backlog -- task edit 62 -s "AI review"      # move a card
npm run backlog -- task edit 62 --add-dep 40        # 062 waits for 040; --remove-dep takes it away
npm run backlog -- task edit 62 --clear-assignees   # give it back: refused at first, it prints a code
npm run backlog -- task edit 62 --clear-assignees --take-over <code>   # repeat it with the code
npm run new-card -- 034                             # a card for an idea that has a spec folder already
npm run roadmap                                     # write the open specs into ROADMAP.md, before each push of develop
```

A card lies in the column of the step that comes next; the top card of a column has priority.

**The card being worked on** stands at the top of its column and carries the name of who works on it. The assistant does
both as soon as it starts: `task edit 63 -a @build-063 --ordinal <smaller than the top card's>`. A task handed out by `tools/dispatch.sh`
already carries the name; then only the ordinal is set. After moving the card to another column the
name is still there, so only `task edit 63 --ordinal <…>`: with `-a` Backlog.md refuses even your own card. `task view 47 --plain` shows the
ordinal of a card; it cannot be negative.

**What is next?** Read the board from right to left, and each column from top to bottom: what is almost finished comes first.
Skip a card that waits for a spec that is not on `develop` yet. The columns do not show this; the page `/flow` does, and
`task view 47 --plain` under "Depends on".

A card links to `intent.md`, `decisions.md` and the results of its finished steps (`requirements.md`, `design.md`, `manual-test.md`, after the AI review `review.md`). The links follow shortly after
it is moved; `npm run card-links` sets them for all cards.

### The columns

| Column       | What has to be done                                            | Who                | The card moves on when                                                                                           | Details                                                                                            |
| ------------ | -------------------------------------------------------------- | ------------------ | ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Intent       | Write `intent.md`, rounds, check, short grill, read it         | user and assistant | the user has approved it                                                                                         | [Challenging an idea](spec.md#challenging-an-idea), [approving](spec.md#approving-the-intent)      |
| Requirements | Research, write the requirements                               | assistant          | every expectation can be met and has its criteria                                                                | [Research](spec.md#research), [writing specs](spec.md#writing-specs)                               |
| Design       | Write `design.md`                                              | assistant          | the Definition of Ready is met                                                                                   | [Definition of Ready](spec.md#definition-of-ready), [stages](build.md#stages)                      |
| E2E checks   | Free to build: take the top card, write the checks, run them   | assistant          | every acceptance criterion has a check or a reason why none can exist, and the new checks have failed on the MPC | [From Ready to the pull request](build.md#from-ready-to-the-pull-request)                          |
| Spec review  | Review by a separate agent, settle the findings                | assistant          | no important finding is open                                                                                     | [Spec review](spec.md#spec-review)                                                                 |
| Build        | Code and tests, per stage its end-to-end groups                | assistant          | the tasks are ticked off, the tests and the end-to-end groups of the stages pass                                 | [From Ready](build.md#from-ready-to-the-pull-request), [end-to-end test](build.md#end-to-end-test) |
| E2E          | The checks that failed in "E2E checks" run again               | assistant          | they pass                                                                                                        | [End-to-end test](build.md#end-to-end-test)                                                        |
| AI review    | Review by a separate agent, fix the findings                   | assistant          | the real findings are settled and `npm test` passes                                                              | [Review](build.md#review), [findings](build.md#findings-of-the-ai-review)                          |
| Code review  | Read the code, if [needed](build.md#is-the-code-review-needed) | user               | the comments are settled, or the reason for leaving it out is written down                                       | [Is it needed?](build.md#is-the-code-review-needed)                                                |
| Pull request | Merged into `develop`, waits for the release to `main`         | user               | the release pull request is merged                                                                               | [Review](build.md#review), steps 6 to 9; [process log](build.md#process-log)                       |
| Done         | `npm run roadmap`, then take the card off                      | assistant          | –                                                                                                                | –                                                                                                  |

A spec with little to design may skip the design, and a research that is already answered takes one line.

A [`small`](spec.md#small-changes) spec skips columns: Intent → E2E checks → Build → AI review. `tools/dispatch.sh` and `tools/report.sh`
do not know the kind yet and move it like any other.

**Rules when several agents work at the same time:**

- Take a card before doing anything for the spec, also before moving it. It is yours when `-a` has ended with exit code 0. If it is refused, it
  belongs to somebody else: take the next one. Backlog.md protects only the name, not the column. For a task that was handed out,
  `tools/dispatch.sh` has done this.
- A card of somebody else is released by the user only, also when its agent has stopped. So use `--take-over` only to give back your
  own card, or when the user says so.
- One agent, one card. Give it back when your step is finished and the next one is not yours.
- A conversation gives its card back when it ends, also before it hands the work over to another conversation; the next one takes it
  again, and so does a conversation that is continued. A hook at the end of a conversation runs `tools/give-back.ts`, which releases only
  the card this conversation took. After a crash it may not run; then the user releases the card.
- Take the card before starting an agent for the spec: the agent counts for the card held at that moment and the column
  it lies in. So move the card first and start the agent afterwards, not in the same step.
- [Handed out work](#handed-out-work) moves by its report. Without `tools/dispatch.sh`, move the card yourself when your step is finished.
- Look at your card before each new step. If somebody has moved it, stop and ask.
- Moving a card approves nothing: the tick in `intent.md` and the merge are up to the user, also [deleting in a song](spec.md#working-on-the-mpc-without-asking). To hold a spec back, the
  user drags it out of E2E checks.
- Change cards only with `npm run backlog` or in the browser, never a copy of the files.
- There is only one MPC: one agent at a time uses it.
- One conversation per card at a time: whoever hands out work does not start a second one for a card that is being worked on.

### Handed out work

`tools/dispatch.sh` gives a task to a session, `tools/report.sh <task> ok|offen|Fehler "<one sentence>"` ends it (user, 2027-01-02; scripts in the
folder of the board, not part of this repo). The name of a task is `<step>-<number>`.

| Step           | Starts only with the card in | `ok` moves it to        |
| -------------- | ---------------------------- | ----------------------- |
| `intent`       | Intent                       | Requirements            |
| `requirements` | Requirements                 | Design                  |
| `design`       | Design                       | E2E checks              |
| `e2e`          | E2E checks / E2E             | Spec review / AI review |
| `build`        | Build                        | E2E                     |
| `review`       | Spec review / AI review      | Build / Code review     |
| any other name | any column                   | nowhere                 |

- Only `ok` moves, and only if the card still lies where the task began. `offen` (something is left) and `Fehler` (stuck) only report. `SPALTE=…`
  moves a card by hand before the start, `SPALTE=-` leaves it.
- `dispatch.sh` puts the name on the card and refuses if another one is there; `report.sh` takes it off. A session that goes on after its report
  takes the card again and ends with `report.sh` again.
- **Stages:** the task counts for the card of the spec. `build` reports after each stage; the card moves when all stage cards are "Done".
- **Tidy-up and spec review:** the card lies in "Spec review" for both; `rewrite-<number>` moves nothing.
- **Design loop:** `design` reports `offen` while a load-bearing assumption is open, and `ok` when none is.
- **Review with findings:** the review reports `offen`; the task that settles them is also `review-<number>`. It reports `ok` when the column is
  done; after important findings of a spec review it reports `offen`, and the new review reports `ok`.
- **Intent:** `ok` only after the approval of the user.
- A watchdog without AI (`tools/waechter.py`) reports what was left lying: a name of a session that has ended, a resting task without a report,
  "Build" with all stages done, a ticked intent still in "Intent". It moves nothing.
- Code review, Pull request and Done have no task: who acts there moves the card.

### Who looks at the code

| Step                                                           | Who                                    | Model  | What of the code                                           |
| -------------------------------------------------------------- | -------------------------------------- | ------ | ---------------------------------------------------------- |
| Intent                                                         | user and assistant                     | Opus   | nothing                                                    |
| [Check before the approval](spec.md#check-before-the-approval) | own task, fresh context; not for a bug | Opus   | what it looks up itself                                    |
| Requirements                                                   | assistant                              | Sonnet | what the research needs                                    |
| Design                                                         | assistant                              | Sonnet | the modules the spec changes                               |
| E2E checks                                                     | assistant, does not build              | Sonnet | the end-to-end test; the checks come from the requirements |
| Spec review                                                    | agent, fresh context                   | Opus   | what it looks up itself                                    |
| Build                                                          | assistant, a session a stage           | Sonnet | writes it                                                  |
| E2E                                                            | assistant, fresh conversation          | –      | looks for the cause of a failure and fixes it              |
| [AI review](build.md#ai-review)                                | agent, fresh context                   | Opus   | the diff                                                   |
| Fixing its findings                                            | assistant                              | Sonnet | the places of the findings                                 |
| [Code review](build.md#code-review)                            | user, if needed                        | –      | the diff, in difit                                         |

Every step that reads TypeScript or Lua asks the language server for definitions and users
([reading only what is needed](../../AGENTS.md#reading-only-what-is-needed)).

### Handover and log

What the next conversation needs and what happened are written in two places (user, 2026-12-30).

- **Handover:** the notes of the card, replaced each time, not appended
  (`npm run backlog -- task edit 62 --notes $'State: …\nNext: …\nWaits for: …'`). Three lines that are understood without
  the log. An open question for the user belongs in them. A decision or a hint for a later step goes into the spec file
  that step reads, not onto the card.
  After the build, for the conversation that runs the [end-to-end test](build.md#end-to-end-test), up to about ten lines: which check belongs to which stage
  and commit, where to look first if it fails (file and function), what was unsure or built differently from the design. It does not describe the code.
- **Log:** `log/062.md` in the folder of the board, only appended, each entry with its date: what was done, the findings
  of a review in full, what went wrong. Nobody reads it to go on with the work, except the one who works in the findings;
  it is there to look back and improve the workflow. No new comments on the card.
- A card with comments and no notes dates from before this rule: its last comment is the handover.

### Check when a card goes on

When a card moves to a later column, `npm run backlog` looks at the files of the spec (`tools/specs/leaving.ts`, user, 2027-01-02). It costs no tokens and
does not judge the content, which the [spec review](spec.md#spec-review) does.

| What is wrong                                                                                       | What happens               |
| --------------------------------------------------------------------------------------------------- | -------------------------- |
| `intent.md` has no tick, or a question is still open in it                                          | the card stays where it is |
| a file of the finished step is [too long](spec.md#writing-specs)                                    | reported, the card moves   |
| the number of an expectation, criterion or decision is gone since the last step                     | reported, the card moves   |
| a decision replaced in this step is [longer than one line](spec.md#writing-specs)                   | reported, the card moves   |
| the [handover](#handover-and-log) is missing or older than the last step, also when a stage is done | reported, the card moves   |

`report.sh` shows the findings to the session that did the step, which knows the reasons; whoever else moves a card passes them on to it. It puts them right at once, without summarising what still holds. If a number is gone on purpose, or a file cannot be shorter without losing
something, it stays as it is. A card dragged in the browser is not checked.

A parked or dropped spec loses its card (`task archive 62`); if it is parked, its title goes back to the follow-ups, and
`task restore 62` brings the card back when it is taken up again. The part of `ROADMAP.md`
between the marks is never edited by hand, and changes there do not reach the board.

## Cost of a step

What is spent while a conversation holds a card counts for that spec, in the column where the card lies
([063](../../specs/063-cost-of-ai-work/)). `npm run backlog` notes who takes and gives back a card in `holds.jsonl`, next to the board,
and counts the step when a card is moved. It says something only after an alert (a step cost more than twice its usual amount,
weighted by price), and it only informs: nothing is asked and nothing stops. It counts tokens, new ones and those read from the cache
apart, and names the 5h and week limit, or says that a limit is unknown.

The script that counts, the saved numbers and the measurements are **not part of this repo**: they read the local logs of one computer.
Who has no `tools/cost.py` in the folder of the board has no count.

## Models

The model is chosen when a conversation or agent starts. Never switch in the middle: the whole conversation is then read again
at full price. No Haiku for a conversation, above 100,000 tokens it costs five times as much
([063/D3](../../specs/063-cost-of-ai-work/decisions.md)).

| Task                                                                     | Model  |
| ------------------------------------------------------------------------ | ------ |
| Challenging an idea, grill                                               | Opus   |
| [Check before the approval](spec.md#check-before-the-approval)           | Opus   |
| Writing requirements (user, 2026-12-30)                                  | Sonnet |
| [Tidy up before the spec review](spec.md#tidy-up-before-the-spec-review) | Sonnet |
| [Spec review](spec.md#spec-review), fresh context                        | Opus   |
| Design (user, 2026-12-31)                                                | Sonnet |
| Hard bugs                                                                | Opus   |
| End-to-end checks, in a fresh context that does not build                | Sonnet |
| Build                                                                    | Sonnet |
| Code review, fresh context                                               | Opus   |
| Settling and fixing review findings (user, 2026-12-30)                   | Sonnet |
| Board, status, docs, Git, small fixes                                    | Sonnet |
| Research on how the MPC behaves, in an agent                             | Sonnet |
| Other searching and summing up, in an agent                              | Haiku  |

A
code reviewer that is another and stronger model than the builder finds more (trial, 2026-11-29; numbers in the
[process log](../process-log.md#reviews-before-041)).
