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
npm run backlog -- task edit 62 -a @name            # take a card
npm run backlog -- task edit 62 -s "AI review"      # move a card
npm run backlog -- task edit 62 --add-dep 40        # 062 waits for 040; --remove-dep takes it away
npm run backlog -- task edit 62 --clear-assignees   # give it back: refused at first, it prints a code
npm run backlog -- task edit 62 --clear-assignees --take-over <code>   # repeat it with the code
npm run new-card -- 034                             # a card for an idea that has a spec folder already
npm run roadmap                                     # write the open specs into ROADMAP.md, before each push of main
```

A card lies in the column of the step that comes next; the top card of a column has priority.

**The card being worked on** stands at the top of its column and carries the name of who works on it. The assistant does
both as soon as it starts: `task edit 63 -a @name --ordinal <smaller than the top card's>`. After moving the card to another column the
name is still there, so only `task edit 63 --ordinal <…>`: with `-a` Backlog.md refuses even your own card. `task view 47 --plain` shows the
ordinal of a card; it cannot be negative.

**What is next?** Read the board from right to left, and each column from top to bottom: what is almost finished comes first.
Skip a card that waits for another open spec. The columns do not show this; the page `/flow` does, and
`task view 47 --plain` under "Depends on".

A card links to `intent.md`, `decisions.md` and the results of its finished steps (`requirements.md`, `design.md`, `manual-test.md`, after the AI review `review.md`). The links follow shortly after
it is moved; `npm run card-links` sets them for all cards.

| Column                 | What has to be done                                                            | Who                | The card moves on when                                                     |
| ---------------------- | ------------------------------------------------------------------------------ | ------------------ | -------------------------------------------------------------------------- |
| Intent                 | Grill, write `intent.md`, read it                                              | user and assistant | the user has approved it                                                   |
| Requirements           | Research, write the requirements                                               | assistant          | every expectation can be met and has its criteria                          |
| AI requirements review | [Review](spec.md#requirements-review) by a separate agent, settle the findings | assistant          | the real findings are settled                                              |
| Design                 | Write `design.md`                                                              | assistant          | the Definition of Ready is met                                             |
| E2E checks             | Free to build: take the top card, write the end-to-end checks                  | assistant          | the checks are written and fail                                            |
| Build                  | Code and tests                                                                 | assistant          | the tasks are ticked off and the tests pass                                |
| AI review              | Review by a separate agent, fix the findings, run the end-to-end test          | assistant          | the real findings are settled and the test has passed                      |
| Code review            | Read the code, if [needed](build.md#is-the-code-review-needed)                 | user               | the comments are settled, or the reason for leaving it out is written down |
| Pull request           | Check on GitHub, merge                                                         | user               | it is merged                                                               |
| Done                   | `npm run roadmap`, then take the card off                                      | assistant          | –                                                                          |

**Rules when several agents work at the same time:**

- Take a card before doing anything for the spec, also before moving it. It is yours when `-a` has ended with exit code 0. If it is refused, it
  belongs to somebody else: take the next one. Backlog.md protects only the name, not the column.
- A card of somebody else is released by the user only, also when its agent has stopped. So use `--take-over` only to give back your
  own card, or when the user says so.
- One agent, one card. Give it back when your step is finished and the next one is not yours.
- A conversation gives its card back when it ends, also before it hands the work over to another conversation; the next one takes it
  again, and so does a conversation that is continued. A hook at the end of a conversation runs `tools/give-back.ts`, which releases only
  the card this conversation took. After a crash it may not run; then the user releases the card.
- Take the card before starting an agent for the spec: the agent counts for the card held at that moment and the column
  it lies in. So move the card first and start the agent afterwards, not in the same step.
- Look at your card before each new step. If somebody has moved it, stop and ask.
- **Building:** an agent takes the top card in E2E checks that nobody holds and that waits for nothing, without a word of the user, checks that the
  [Definition of Ready](spec.md#definition-of-ready) is met, and builds it up to the pull request. Then it gives the card back
  and takes the next one, until E2E checks is empty or two specs are in the build. If the definition is not met, the card goes back
  to the column where something is missing. A question for the user stops the build of that spec.
- Moving a card approves nothing: the tick in `intent.md` and the merge are up to the user, also a [write to a song](spec.md#working-on-the-mpc-without-asking). To hold a spec back, the
  user drags it out of E2E checks.
- Change cards only with `npm run backlog` or in the browser, never a copy of the files.
- At most two specs in the build, from the end-to-end checks to the pull request. Each build has a git worktree of its own (`npm install` there first).
- There is only one MPC: one agent at a time uses it.

A parked or dropped spec loses its card (`task archive 62`); if it is parked, its title goes back to the follow-ups, and
`task restore 62` brings the card back when it is taken up again. The part of `ROADMAP.md`
between the marks is never edited by hand, and changes there do not reach the board.

## Cost of a step

What is spent while a conversation holds a card counts for that spec, in the column where the card lies
([063](../../specs/063-cost-of-ai-work/)). `npm run backlog` notes who takes and gives back a card in `holds.jsonl`, next to the board.

The script that counts, the saved numbers and the measurements are **not part of this repo**: they read the local logs of one computer.
Who has no `tools/cost.py` in the folder of the board leaves these steps out.

- **Before moving a card**, count: `python3 tools/cost.py step 063`, run in the folder of the board. A step whose count was forgotten is
  counted at the next one, the last ones after the merge, before the card is taken off.
- **After an alert** (a step cost more than twice its usual amount), tell the user the step, the cost, the usual cost and the likely reason,
  ask whether it was worth it, and save the answer as a neutral summary: `python3 tools/cost.py answer 063 Build "…"`. Nothing is stopped.
  Without an alert, say nothing about cost.
- **Process log:** `python3 tools/cost.py log 063` prints the table with the cost per step.
- **After three specs** whose build started on 2026-12-30 or later are finished, check once and write the result into "Outcome" of 063:
  is the average context per call below 130,000 tokens (`python3 tools/cost.py period 2026-12-30`), and were on average at most two
  findings per spec missed? An important missed finding that saving could have caused changes or takes back that rule at once.
