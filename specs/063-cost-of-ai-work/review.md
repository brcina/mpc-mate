# 063 Cost of AI work: AI review

What a second AI found in the code. The kinds are explained in "Findings of the AI review" in `CONTRIBUTING.md`.

| Date       | Model | Reviewed                   | Important | Small | Dropped | Missed |
| ---------- | ----- | -------------------------- | --------- | ----- | ------- | ------ |
| 2026-12-29 | Opus  | the build, with the script | 4         | 3     | 1       | 0      |
| 2026-12-29 | Opus  | the fixes                  | 0         | 4     | 0       | 0      |

## Important

### 1. A measured cost turned into "not measured"

- **How to see it:** a conversation holds a card without a call in one column, the step is counted, then its log is deleted.
- **What happens:** the step shows `not measured` although other calls of it are saved, and it drops out of the average.
- **What should happen:** what was saved stays.
- **What it leads to:** after Claude Code has deleted old logs, numbers disappear and alerts go missing.
- **Proof:** `test_a_hold_without_calls_is_measured_once_its_log_was_read`
- **Settled:** each count remembers which logs it has read; only a stretch never read after its end is not measured.

### 2. An archived card kept the other cards of a conversation held

- **How to see it:** take a card, archive it without giving it back, take another one, end the conversation.
- **What happens:** the hook stops at the archived card; the other card keeps the name.
- **What should happen:** every card of the conversation is free.
- **What it leads to:** the next conversation is refused the card.
- **Proof:** `D10: a card taken off the board is given back, and does not keep the others held`
- **Settled:** archiving counts as giving back, and an error on one card does not stop the others.

### 3. The value of an option was noted as the card

- **How to see it:** `task edit --ordinal 1 3 -a @name`.
- **What happens:** card 001 is noted instead of 003; at the end the hook releases 001, which another conversation may hold.
- **What should happen:** every card of the command is noted, and nothing else.
- **What it leads to:** a card of another conversation is released, and its work counts as "no spec".
- **Proof:** ``D4: the value of an option is not taken for a card, and `tasks` counts like `task` ``
- **Settled:** values of options are skipped, all cards of a command are noted, `tasks` counts like `task`.

### 4. No alert for a step that grew after its count

- **How to see it:** count a step, spend more in it, move the card in the browser, count again.
- **What happens:** the earlier step shows the higher cost, without an alert.
- **What should happen:** the whole number of the step is compared.
- **What it leads to:** an expensive step goes unnoticed.
- **Proof:** `test_an_earlier_step_that_grew_after_its_count_is_reported`
- **Settled:** an earlier step that has grown and raised no alert is compared again.

## Small

- The hook compares only the name: a card released and taken again under the same name without a note would be released ([FOLLOW-UPS](../../FOLLOW-UPS.md)).
- A line of a saved file that cannot be read is dropped at the next count without a word.
- Fixes: the flag `--force` before the card number kept a take from being noted, and a log appearing while the logs were read counted as
  read. Both fixed.
- Fixes: archive and restore, and a late alert after a few cents of growth, are rare and stay ([FOLLOW-UPS](../../FOLLOW-UPS.md)).
- The first entry in the process log with the cost of a real spec is still to come.

## Dropped

- "The new diagram in `workflow.md` separates a sentence from its diagram": the sentence follows the diagram it belongs to.

## Missed
