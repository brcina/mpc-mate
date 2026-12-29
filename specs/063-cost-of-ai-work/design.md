# 063 Design

How [requirements.md](requirements.md) is built. **Status:** approved 2026-12-29

## Chosen way

```mermaid
flowchart LR
    B["npm run backlog<br/>take, give back"] --> H[("holds.jsonl<br/>who held which card when")]
    E["End of a conversation<br/>(hook)"] --> G["give-back.ts"] --> H
    L[("Logs of Claude Code<br/>do not last")] --> C["cost.py"] --> S[("calls.jsonl<br/>one line per call, kept")]
    H --> R["Cost per spec and step"]
    K[("Card<br/>history of its columns")] --> R
    S --> R
    R --> P["Alert, process log"]

    classDef ai fill:#cfe2ff,stroke:#3b6fb5,color:#000
    classDef result fill:#d4edda,stroke:#3c8a4e,color:#000
    class B,E,G,C ai
    class H,L,S,K,R,P result
```

- **Raw calls are kept, sums are not.** Each call of the model is saved once with its time and tokens. Every number is worked out from that. So a
  forgotten count, a card that came back or a deleted log need no special treatment: what was saved once stays, and nothing is counted twice.
- **The board command writes down who takes a card.** D4 assumed that this can be read from the logs. It can, but only by searching shell commands, and
  those also contain texts that merely mention such a command, or hide its result. The command itself knows for certain.
- **Not taken:** saving a sum per step (needs rules for incomplete logs and for cards that come back); a database (one text file is enough: about
  8,300 calls in the first month).

## Modules

In this repo, because everybody with a board can use it:

| File                   | Responsibility                                                                             |
| ---------------------- | ------------------------------------------------------------------------------------------ |
| `tools/specs/holds.ts` | The list of who held which card: add a line, find the cards a conversation still holds     |
| `tools/backlog.ts`     | As before; after a successful `task edit` that takes or gives back a card it adds a line   |
| `tools/give-back.ts`   | For the hook: gives back the cards of the conversation that has ended                      |
| `tools/specs/board.ts` | Stays the only file that knows Backlog.md; new: read the name on a card, take the name off |

In the folder above, outside this repo (D5):

| File                    | Responsibility                                                                                   |
| ----------------------- | ------------------------------------------------------------------------------------------------ |
| `tools/calls.py`        | Logs → `calls.jsonl`; prices; the only file that knows the format of the logs                    |
| `tools/cost.py`         | The commands below: assigns calls to spec and step, compares, prints                             |
| `tools/usage.py`        | Stays for what fills the conversations; takes prices and reading of calls from `calls.py`        |
| `.claude/settings.json` | Hook `SessionEnd` → `node "$CLAUDE_PROJECT_DIR/mpc-mate/tools/give-back.ts"`, timeout 30 seconds |

The hook works for conversations started in the folder above, which so far are all of them.

## Interfaces and data

**`holds.jsonl`**, next to the folder `backlog/` of the board:

```json
{ "at": "2026-12-29T17:01:24.255Z", "card": "063", "session": "40d79f78-…", "name": "@claude", "event": "take" }
```

- `event` is `take` or `give`. The conversation comes from `CLAUDE_CODE_SESSION_ID`. The variable is set in version 2.1.358 but not described in the
  documentation of hooks; without it no line is written, so a person at the terminal leaves none.
- A take is a `task edit <card>` with `-a` or `--assignee` that ended with exit code 0; giving back is one after which the card has no name, and
  also `task archive` or `task complete`. Every card of the command counts; the value of an option is never read as a card.

**`give-back.ts`** reads `session_id` from the input of the hook. A card is given back only if its last line in `holds.jsonl` is a take by this
conversation and the card still carries that name. It asks Backlog.md for the code and repeats the command with it. The column is not touched. It does
nothing if the input has an `agent_id`.

**`usage/read.jsonl`** says when the log of each conversation was last read.

**`usage/calls.jsonl`**, one line per call, sorted by time:

```json
{
  "id": "msg_…",
  "at": "…",
  "start": "…",
  "sessions": ["…"],
  "agent": null,
  "model": "opus-5-6",
  "tokens": [12, 0, 900, 151000, 420]
}
```

- `tokens`: input, written to the cache for 5 minutes, for 1 hour, read from the cache, output. Dollars are worked out when printing, so a price
  added later also counts for old calls.
- `sessions`: all conversations whose logs contain the call (265 of 8,284 calls stand in more than one).
- `agent`: the run, or null. `start`: for an agent the time of the command that started it (`toolUseId` in its `.meta.json`), for an agent started by
  an agent the start of the outer one, without a `toolUseId` its own first line; otherwise the time of the call.
- Reading again adds calls, sessions and higher token counts, and never removes anything.

**Assigning a call:**

1. Card: the last take by one of its `sessions` before `start`, if that card was not given back in between. Otherwise "no spec".
2. Step: the column of that card at `start`, from `workflow_history` in the file of the card, also in `completed/` and `archive/tasks/`. Before the
   first entry it is the `from` of that entry; without entries the current column. Ready and Done are shown if something falls into them, but
   never raise an alert.

A conversation that starts agents for two cards takes the first card, starts its agent, then takes the second. An agent does not take a card itself.

**Commands** (`python3 tools/cost.py …`); each reads the logs first:

| Command                     | When                           | Prints                                                                        |
| --------------------------- | ------------------------------ | ----------------------------------------------------------------------------- |
| `step 063`                  | before the card is moved on    | cost and runs per step so far, share of "no spec", alerts                     |
| `answer 063 Build "…"`      | after an alert                 | nothing; saves the neutral summary                                            |
| `log 063`                   | for the process log            | the table with one row per column, "Who" and "Result" empty, answers below it |
| `period 2026-12-30 [until]` | after three specs, or any time | average context per call without agents, share of "no spec", total, parts     |

**Alert.** `step` checks the current column and every earlier one that has not been checked since the card last came to it, or has grown since and raised no
alert. A check is saved in
`usage/checks.jsonl` (`spec`, `step`, `stay`, `usd`, `usual`, `alert`, `answer`), so the same stay is never reported twice. The average is taken
from the last ten other specs whose card is not in that column now. The script prints the first two sentences of the alert and, for the likely reason,
the facts: runs with their names and cost, number of calls, longest context. The assistant words the reason and asks.

**Not measured.** A stretch of `holds.jsonl` without any saved call, whose log is gone and was not read after the stretch had ended, makes the step `not measured`. A step that began before
the first line of `holds.jsonl` is marked `incomplete`. Neither goes into an average.

## Errors

- **Unknown price:** the model is named at the end of every output, with the number of its calls; the sum says "without …".
- **A line in a log that cannot be read** is skipped, as today; the last line of a running conversation is often half written.
- **`holds.jsonl` cannot be written:** the command of the board has worked already, so it only prints a warning.
- **Card, board or spec not found:** one sentence, exit code 1, nothing saved.
- **Hook:** an error is shown and does not hold up the end of the conversation. After a crash, or if the terminal is closed, it may not run (the
  documentation does not say); then the user releases the card (D10).
- **Files are replaced in one go** (written aside, then renamed), under a lock, because two conversations may count at the same time.

A small gap stays: if the user releases a card and another conversation takes it under the same name in the moment the hook runs, the hook could
take it away. The code of Backlog.md does not protect against this.

## Testing

- **`holds.ts`, `give-back.ts`** (`npm test`, real Backlog.md in a temporary folder, as in 046): take, refused take, give back, `--take-over`; only the own
  card is released, the column stays; a card released by hand and taken by another conversation stays held; no variable, no line.
- **`calls.py`, `cost.py`** (`python3 -m unittest` in `tools/`, invented logs, cards and `holds.jsonl`): one test per acceptance criterion on
  counting and on the alert, with its limits: two and three values, exactly twice, below 2 dollars, eleven values.
- **Parts and total:** specs, steps and "no spec" add up to the total, in the tests and with the real logs.
- **`usage.py`** prints the same for 2026-11-28 to 2026-12-28 before and after the change.
- **By hand:** `/clear`, leaving, closing the terminal, the browser. The assistant does most of it alone, see [manual-test.md](manual-test.md).

## Tasks

Starts when 046 is merged.

- [x] `holds.ts`, `backlog.ts`, `board.ts` with tests
- [x] `give-back.ts` with tests; hook in the folder above
- [x] `calls.py` with tests; `usage.py` uses it, output compared
- [x] `cost.py`: `step`, `log`, `period` with tests
- [x] `cost.py`: alert, `checks.jsonl`, `answer` with tests
- [x] Rules in `AGENTS.md` and `CONTRIBUTING.md`: count before moving a card, ask after an alert and save the answer, give the card back and take it
      again, take the card before starting an agent, cause of a missed finding, check after three specs, the script is not part of this repo
- [x] Template of `review.md`: cause under "Missed"; `docs/process-log.md`: new form of the table; `docs/workflow.md`: counting and giving back
- [x] First entry in the process log with the cost per step of a real spec
