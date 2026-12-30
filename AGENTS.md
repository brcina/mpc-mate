# AGENTS.md

Notes for AI assistants working on `mpc-mate`. What the project is: [README.md](README.md).
Conventions and repo rules: [CONTRIBUTING.md](CONTRIBUTING.md). The workflow lies in [docs/process/](docs/process/): read the file for your step,
[board.md](docs/process/board.md) (cards, cost), [spec.md](docs/process/spec.md) (idea to "Ready") or [build.md](docs/process/build.md) (build to merge).
All of them apply in full.
An `AGENTS.md` in a parent folder outside this repo (personal working rules, e.g. conversation language)
applies as well, if present; for anything about this repo, this file, `CONTRIBUTING.md` and `docs/process/` take precedence.

## Starting a task

1. The board: `npm run backlog -- task list --plain`. Which spec, which step. Take its card first (`npm run backlog -- task edit <number> -a @name`, yours only with exit code 0); the
   rules for several agents are in "The board" in [board.md](docs/process/board.md#the-board). Without a board: [ROADMAP.md](ROADMAP.md).
2. `specs/NNN-title/intent.md` (plain words, for the user) and `specs/NNN-title/requirements.md`: goal, decisions, acceptance criteria. Binding; a chat history is not.
3. `specs/NNN-title/design.md` if it exists: modules, tasks.
4. ADRs in [docs/adr/](docs/adr/README.md) for architecture, [docs/xpj-format.md](docs/xpj-format.md) for the file format.

What to do depends on the phase:

- **New spec:** `npm run new-spec -- short-title` (add `bug`, `improvement` or `research` if it is not a feature), never look for the next number by hand
  or from the board or another overview. It also puts the card on the board. An idea without a spec has no number and no card, it is a line in `BACKLOG.md`.
- **Intent**, the only step with the user before the merge: read code and SDK, challenge the idea and grill the user
  ("Challenging an idea" in `docs/process/spec.md`), write `intent.md` with numbered expectations, commit it, open it and wait:
  the user approves it (ticks its box), or parks or drops the idea. A bug with an obvious aim gets the short `intent-bug.md`.
- **From here on work and decide alone.** Ask only if an expectation cannot be met or only in another way, or if songs, the
  MPC or rights are at risk or something is hard to take back. Decisions go into `decisions.md` with the reason.
- **Research:** can every expectation be met and checked? On the laptop and on the MPC ("Research" and "Working on the MPC
  without asking" in `docs/process/spec.md`).
- **Requirements and design:** criteria that each say how the end-to-end test checks them, the requirements review by a
  separate agent (column "AI requirements review"), then `design.md`, all on `main`, without handing the files over.
- **Handing over a spec file**, when the user asks for it: commit, open it, afterwards `git diff`, answer every `> ?` line
  ("Editing a spec" in `docs/process/spec.md`).
- **Ready** (Definition of Ready met, `docs/process/spec.md`): report it as a short list with the acceptance criteria,
  non-goals and the decisions the user would notice, move the card to E2E checks and go on.
- **Build:** take the top card in E2E checks that waits for nothing ("Building" in `docs/process/board.md`, at most two specs in the
  build). Create the branch `spec/NNN-…` from `main`, run the spec check with a small model, have a separate agent write the
  end-to-end checks, then build with unit tests that fail first; at the end run the end-to-end test once, after the user's yes
  ("End-to-end test" in `docs/process/build.md`; models there too). A bug gets a failing test
  before its fix.
- **Review:** AI review by a separate agent ("Review" in `docs/process/build.md`, also when it is per stage or left out), findings into `review.md` on `main`, fix
  them with `npm test` (no new end-to-end run without asking), write the proof for each expectation into "Outcome", decide whether the user has to read the
  code ("Is the code review needed?"). If not, do not ask: write down the reason and open the pull request. Otherwise start
  difit, and ask before opening the pull request. Comments from the reviews never go onto GitHub. Never merge.
- **Before the pull request:** write the entry in [docs/process-log.md](docs/process-log.md) ("Process log" in `docs/process/build.md`),
  then rebase the branch and squash it to a few commits, before the first push (step 6 there).
- The spec changes during the build: commit it on `main`, apart from the code (`docs/process/build.md` says when the user
  approves first).
- **Each step ends on the board:** move the card to the column of the next step. Before each new step look whether the user has moved it.
  Before a hold or a `/clear`, write what comes next and what it waits for as a comment on the card
  (`npm run backlog -- task edit <number> --comment "…" --author claude`).

## Reading only what is needed

Everything read stays in the conversation and is read again at every step ([063](specs/063-cost-of-ai-work/decisions.md)).

- **A new conversation per spec or topic.** Propose it when something is finished; before that, everything decided is in the files.
- **Search first, then read only that place**, and more only if it is not enough; the same for the output of commands. Read as a whole: the
  spec that is being built, and code that is being rebuilt. Larger questions about the SDK or the manuals go to a research agent.
- **Read nothing twice** that is already in the conversation and has not changed.
- **Where something is defined and who uses it:** ask the language server (tool `LSP`, for TypeScript and Lua) if it is installed, not a text
  search. For a large file, take its outline first (`documentSymbol`), then read the lines you need.
  Run `cd` into this repo first, also for a worktree: from a folder above that ignores it in Git, the tool hides all uses and says "Nothing
  was found elsewhere". How the parts fit together: [docs/architecture.md](docs/architecture.md).

## Cost and the card

- Before moving a card, count the step; after an alert ask the user and save the answer ("Cost of a step" in `docs/process/board.md`).
- Give the card back when the conversation ends or hands the work over, and take it again when it goes on. Take it before starting an agent.

## Working with the user

- Before a push of `main`: `npm run roadmap`, and commit `ROADMAP.md` if it has changed.
- Before the user pushes `main` with more than a few unpushed commits, squash them by topic ("Conventions" in
  `CONTRIBUTING.md`) and say so; do not wait to be asked.
- Commits carry only the human author, without co-author or "Generated with" lines.
- On the MPC, research and tests write only as "Working on the MPC without asking" in `docs/process/spec.md` allows; anything
  else is agreed with the user first.
- When the workflow or the way the parts talk to each other changes, update the diagrams in `docs/workflow.md` or
  `docs/architecture.md` in the same commit ("Diagrams" in `CONTRIBUTING.md`).
