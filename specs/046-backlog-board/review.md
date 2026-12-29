# 046 Backlog board: AI review

What a second AI found in the code. The kinds are explained in "Findings of the AI review" in `CONTRIBUTING.md`.

| Date       | Model | Reviewed                                    | Important | Small | Dropped | Missed |
| ---------- | ----- | ------------------------------------------- | --------- | ----- | ------- | ------ |
| 2026-12-29 | Opus  | the build (8b3f052)                         | ?         | ?     | 0       | 2      |
| 2026-12-29 | Opus  | the changes since then (dcff2ba to 18409c4) | 2         | 4     | 0       | 0      |

`?`: 12 findings, all real and fixed in dcff2ba, but not sorted by weight at the time. The process log names them.

## Important

### 1. The command for a card in work is refused after the card has been moved

- **How to see it:** take a card with `task edit 3 -a @one --ordinal 500`, move it with `-s Build`, then repeat the first command with another ordinal,
  as the rules said
- **What happens:** Backlog.md refuses it, although the card belongs to the same agent, and the card does not move to the top
- **What should happen:** the card stands at the top of its new column and keeps the name
- **What it leads to:** by the rule beside it, a refused card belongs to somebody else. An agent would leave its own card at every change of column
- **Proof:** the steps above on a board for trying out: exit code 1, "No changes were applied". With `--ordinal` alone: exit code 0
- **Settled:** the rule in `CONTRIBUTING.md` now says to give the name only when taking the card

### 2. The board in use needs the worktree of this spec

- **How to see it:** `onStatusChange` in the `backlog/config.yml` of the board leads to `tools/card-links.ts` in the worktree
- **What happens:** once the worktree is removed after the merge, cards can still be moved, but their links stay as they were
- **What should happen:** the links follow the card
- **What it leads to:** cards without links to the results, and the command still ends with exit code 0
- **Proof:** on a board for trying out, with the script taken away: the card was moved and kept its old links
- **Settled:** a step for after the merge, written down under "Outcome" in `requirements.md`. New boards get the right path. Until then it is open

## Small

- One faulty card, for example made in the browser without a kind, stopped the links of all cards without a message. Fixed, with a test that failed before.
- A spec folder with another name in an older worktree was reported as two folders in one place. The message now names both paths, with a test that failed before.
- `design.md` did not mention the links of the cards and the search for a spec folder in two places. Added.
- D14 to D17 stand only on the branch, although spec files change on `main`. Left as it is: they describe rules that are on the branch too and arrive with the merge.

## Dropped

None.

## Missed

- The card linked to a folder, which cannot be opened. Found by the user and the AI in the manual test.
- Files opened in vi, which the browser cannot start. Found by the user in the manual test.
