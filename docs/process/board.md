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

### The columns

| Column                 | What has to be done                                            | Who                | The card moves on when                                                                                           | Details                                                                                            |
| ---------------------- | -------------------------------------------------------------- | ------------------ | ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Intent                 | Grill, write `intent.md`, read it                              | user and assistant | the user has approved it                                                                                         | [Challenging an idea](spec.md#challenging-an-idea), [approving](spec.md#approving-the-intent)      |
| Requirements           | Research, write the requirements                               | assistant          | every expectation can be met and has its criteria                                                                | [Research](spec.md#research), [writing specs](spec.md#writing-specs)                               |
| AI requirements review | Review by a separate agent, settle the findings                | assistant          | the real findings are settled                                                                                    | [Requirements review](spec.md#requirements-review)                                                 |
| Design                 | Write `design.md`                                              | assistant          | the Definition of Ready is met                                                                                   | [Definition of Ready](spec.md#definition-of-ready), [stages](build.md#stages)                      |
| E2E checks             | Free to build: take the top card, write the checks, run them   | assistant          | every acceptance criterion has a check or a reason why none can exist, and the new checks have failed on the MPC | [From Ready to the pull request](build.md#from-ready-to-the-pull-request)                          |
| Build                  | Code and tests, per stage its end-to-end groups                | assistant          | the tasks are ticked off, the tests and the end-to-end test pass                                                 | [From Ready](build.md#from-ready-to-the-pull-request), [end-to-end test](build.md#end-to-end-test) |
| E2E                    | The checks that failed in "E2E checks" run again               | assistant          | they pass                                                                                                        | [End-to-end test](build.md#end-to-end-test)                                                        |
| AI review              | Review by a separate agent, fix the findings                   | assistant          | the real findings are settled and `npm test` passes                                                              | [Review](build.md#review), [findings](build.md#findings-of-the-ai-review)                          |
| Code review            | Read the code, if [needed](build.md#is-the-code-review-needed) | user               | the comments are settled, or the reason for leaving it out is written down                                       | [Is it needed?](build.md#is-the-code-review-needed)                                                |
| Pull request           | Check on GitHub, merge                                         | user               | it is merged                                                                                                     | [Review](build.md#review), steps 6 to 8; [process log](build.md#process-log)                       |
| Done                   | `npm run roadmap`, then take the card off                      | assistant          | –                                                                                                                | –                                                                                                  |

A small spec may skip the design, and a research that is already answered takes one line.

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
- Moving a card approves nothing: the tick in `intent.md` and the merge are up to the user, also a [write to a song](spec.md#working-on-the-mpc-without-asking). To hold a spec back, the
  user drags it out of E2E checks.
- Change cards only with `npm run backlog` or in the browser, never a copy of the files.
- There is only one MPC: one agent at a time uses it.
- One conversation per card at a time: whoever hands out work does not start a second one for a card that is being worked on.

### Handover and log

What the next conversation needs and what happened are written in two places (user, 2026-12-30).

- **Handover:** the notes of the card, replaced each time, not appended
  (`npm run backlog -- task edit 62 --notes $'State: …\nNext: …\nWaits for: …'`). Three lines that are understood without
  the log. An open question for the user belongs in them. A decision or a hint for a later step goes into the spec file
  that step reads, not onto the card.
- **Log:** `log/062.md` in the folder of the board, only appended, each entry with its date: what was done, the findings
  of a review in full, what went wrong. Nobody reads it to go on with the work, except the one who works in the findings;
  it is there to look back and improve the workflow. No new comments on the card.
- A card with comments and no notes dates from before this rule: its last comment is the handover.

A parked or dropped spec loses its card (`task archive 62`); if it is parked, its title goes back to the follow-ups, and
`task restore 62` brings the card back when it is taken up again. The part of `ROADMAP.md`
between the marks is never edited by hand, and changes there do not reach the board.

## Cost of a step

What is spent while a conversation holds a card counts for that spec, in the column where the card lies
([063](../../specs/063-cost-of-ai-work/)). `npm run backlog` notes who takes and gives back a card in `holds.jsonl`, next to the board,
and counts the step when a card is moved. It says something only after an alert (a step cost more than twice its usual amount),
together with what to do then.

The script that counts, the saved numbers and the measurements are **not part of this repo**: they read the local logs of one computer.
Who has no `tools/cost.py` in the folder of the board has no count.

## Models

The model is chosen when a conversation or agent starts. Never switch in the middle: the whole conversation is then read again
at full price. No Haiku for a conversation, above 100,000 tokens it costs five times as much
([063/D3](../../specs/063-cost-of-ai-work/decisions.md)).

| Task                                                              | Model  |
| ----------------------------------------------------------------- | ------ |
| Challenging an idea, grill                                        | Opus   |
| Writing requirements (user, 2026-12-30)                           | Sonnet |
| [Requirements review](spec.md#requirements-review), fresh context | Opus   |
| Design, hard bugs                                                 | Opus   |
| Spec check before the build (`requirements.md`, `design.md`)      | Haiku  |
| End-to-end checks, in a fresh context that does not build         | Sonnet |
| Build                                                             | Sonnet |
| Code review, fresh context                                        | Opus   |
| Settling and fixing review findings (user, 2026-12-30)            | Sonnet |
| Board, status, docs, Git, small fixes                             | Sonnet |
| Research on how the MPC behaves, in an agent                      | Sonnet |
| Other searching and summing up, in an agent                       | Haiku  |

The spec check lists what is unclear: a weaker model fills fewer gaps with its own assumptions, so ambiguities surface. A
code reviewer that is another and stronger model than the builder finds more (trial, 2026-11-29; numbers in the
[process log](../process-log.md#reviews-before-041)).
