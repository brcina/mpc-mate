# 063 Cost of AI work

**Area:** workflow, no change to the tool or the device · **Depends on:** 046 (the board) · **Design:** [design.md](design.md)

## Goal

The work with the AI costs clearly less without getting worse, and for each finished spec it is visible what each step cost and what it
brought. Why: [intent.md](intent.md).

## Expectations

The result of [intent.md](intent.md), taken apart: what the user can try and answer with yes or no.

- **E1** For a finished spec I see in the process log what each step cost, next to what it brought.
- **E2** I am told when a step cost more than twice its average, with the likely reason, and my answer is written down.
- **E3** As long as a step costs the usual amount, I hear nothing about it.
- **E4** I see how much of the work could not be assigned to any spec.
- **E5** After three finished specs I see whether a call of the model reads less than 130,000 tokens on average.
- **E6** After three finished specs I see whether more mistakes slip through the review than before, and whether saving could be the cause.

## Open questions

None. Settled in D4 to D10.

## Requirements

Decisions, with reasons: [decisions.md](decisions.md).

"Step" means a column of the board from Intent to Pull request. One answer of the model is a "call".

### In place already

The habits for reading (D1) and the list of models (D3) are in `AGENTS.md` and `CONTRIBUTING.md`. The language server (D2) is in use
since 2026-12-29, tried with one TypeScript and one Lua file. Its first answer for TypeScript lacked the uses in the tests, a later one was
complete: right after the start an answer may have gaps.
Uses are only found from inside this repo: from the folder above, whose Git ignores this one, all 29 uses of a function were hidden. `AGENTS.md`
says so.

### Counting a step

- The cost of a step is everything spent while the assistant held the card of the spec and the card lay in that column, in dollars at the fixed
  list prices of 2026-12-29 (D4, D5). Agents count for the stretch of conversation that started them.
- The column comes from the history of the card, so a move by the user in the browser counts as well. It has to be readable after the card is
  taken off the board.
- There is one number per spec and step. If a card comes back to a column, for example from Manual test to Build, both stretches are added up
  and the number is replaced.
- A call that stands in several logs counts once. Conversations at the same time are added up.
- Work without a card is "no spec". Its share is shown with every count (D4).
- A model without a price is named in the output, never counted as zero without a word.
- The assistant counts before it moves the card on, and the number is saved, because the local logs do not last (D6). What comes after that count
  in the same step (the alert, the answer, the move) is added at the next count.
- A step that was not counted is made up for at the next one, the last ones after the merge, before the card is taken off. If its logs are
  gone, the process log says `not measured`. A saved number is never replaced by one from incomplete logs.
- Every count also saves the figures of the period: the average context per call, the share of "no spec" and the total.
- Work before the board is not split by spec and step.

### Giving the card back

- A conversation gives its card back when it ends, also before it hands the work over to another conversation; the next one takes it again (D10).
- If a conversation ends with a card still held, also on `/clear`, a hook gives it back. It releases only the card this conversation took, never
  one of another conversation, and does not change the column.
- A conversation that is continued takes the card again before it goes on.

### Alert

- A step is compared with the average of the last ten values of the same step from other specs (D7).
- The assistant tells the user if there are at least three such values, the step cost more than twice their average, and it cost at least 2 dollars:

  ```text
  063, Requirements: $14.00, usually $6.00. Likely reason: three research agents. Was it worth it?
  ```

- Compared is the whole number of the step, also when the card came back. A step raises an alert again only if the card came back to it. Steps
  that are still open are not part of an average.
- The answer goes into the process log as a neutral summary. Nothing is stopped or held back.

### Where the numbers stand

- **Process log (public):** per spec and step the dollars and the number of runs of agents, in the column "Cost", and the share of "no spec". No times, no
  content of conversations (D5).
- The table of a new entry has one row per column of the board, "Intent" instead of "Idea"; what a step brought stands next to its cost. Reviews
  by agents are named in the row of their step. The steps after the entry was written are added on `main` after the merge. Older entries stay as
  they are.
- **Outside this repo:** the script that counts, the saved numbers and the measurements per period (D5). Somebody who checks out this project does not
  get them, and `CONTRIBUTING.md` says so.

### Does it work?

Checked once, after three specs whose build started on 2026-12-30 or later are finished, and written into "Outcome". It does not hold back the merge.

- **Cost:** the average context per call in conversations, without agents, is below 130,000 tokens, over all work since 2026-12-30 (D8). It is read together with the cost per step.
- **Quality:** on average at most two missed findings per spec (D9).
- Each finding under "Missed" in `review.md` says whether saving could be the cause. An important one with such a cause changes or takes
  back the rule at once (D9).

**Non-goals**

- A weaker model for the code review.
- A hard limit that stops the work.
- The exact bill, and any other currency.
- Splitting the work before the board by spec and step.
- Counting after every answer with a hook.
- A second review to find what nobody noticed.

## Acceptance criteria

- [x] For a spec whose card was held through at least two columns, the count shows the cost of each of these steps and the runs of agents (D4, D5).
- [x] A conversation in which two cards were held one after the other is split between the two specs (D4).
- [x] After `/clear` and after leaving Claude Code the card of this conversation is free and in the same column; a card held by another
      conversation stays held (D10).
- [x] Two conversations that take the same card one after the other both count for the spec (D4, D10).
- [x] An agent counts for the spec and step in which it was started (D4).
- [x] A card that came back to a column has one number for it, the sum of both stretches (D4).
- [x] A card moved by the user in the browser is counted by the column it lies in (D4).
- [x] A model without a price is named in the output (D5).
- [x] Work without a card appears as "no spec", with its share (D4).
- [x] The parts add up to the total of the same period (D4).
- [x] A saved number is still there when the logs it came from are gone, and a count from incomplete logs does not
      replace it (D6).
- [x] A step whose count was forgotten is counted at the next one; without logs it says `not measured` (D6).
- [x] The average context per call since 2026-12-30 can be shown, also for days whose logs are gone (D6, D8).
- [x] With three earlier values, a step at more than twice their average and at least 2 dollars is reported; with two values, at exactly twice the
      average, or below 2 dollars it is not (D7).
- [x] The value of the step itself is not part of the average, and only the last ten others are (D7).
- [x] The alert names the step, its cost, the usual cost and a likely reason (D6).
- [x] The rules to count before moving a card, to ask the user and write down the answer, to write the cause to a missed finding, and to check
      cost and quality after three specs stand where the assistant reads them (D6,
      D9).
- [x] The process log has an entry with the cost per step of a real spec next to what each step brought (D5).

## Outcome

2026-12-29: every step of [manual-test.md](manual-test.md) passed, the automated tests are green. The criteria on counting and on the alert
rest on the tests of the script, which is not part of this repo.

- The hook was tried with its script given to the trial conversations: in the folder above it points to `main`, so it works only after the
  merge and does nothing until then.
- After a move, the first count can lack the new column: the call that counts is not in the log yet. It is added at the next count.
- An agent started in the same step as the move counts for the old column. Rule added: move first, then start.
- Changed after the AI review ([design.md](design.md)): which logs were read is saved, archiving a card gives it back, every card of a command is
  noted, an earlier step that grew is compared again.
- The entry of 063 in the process log is incomplete: the count started during its build.
- The check of cost and quality follows after three specs (see "Does it work?").
