# AGENTS.md

Notes for AI assistants working on `mpc-mate`. What the project is: [README.md](README.md).
Workflow, conventions and repo rules: [CONTRIBUTING.md](CONTRIBUTING.md). They apply in full.
An `AGENTS.md` in a parent folder outside this repo (personal working rules, e.g. conversation language)
applies as well, if present; for anything about this repo, this file and `CONTRIBUTING.md` take precedence.

## Starting a task

1. The board: `npm run backlog -- task list --plain`. Which spec, which step. Take its card first (`npm run backlog -- task edit <number> -a @name`, yours only with exit code 0); the
   rules for several agents are in "The board" in [CONTRIBUTING.md](CONTRIBUTING.md#the-board). Without a board: [ROADMAP.md](ROADMAP.md).
2. `specs/NNN-title/intent.md` (plain words, for the user) and `specs/NNN-title/requirements.md`: goal, decisions, acceptance criteria. Binding; a chat history is not.
3. `specs/NNN-title/design.md` if it exists: modules, tasks.
4. ADRs in [docs/adr/](docs/adr/README.md) for architecture, [docs/xpj-format.md](docs/xpj-format.md) for the file format.

What to do depends on the phase:

- **New spec:** `npm run new-spec -- short-title` (add `bug`, `improvement` or `research` if it is not a feature), never look for the next number by hand
  or from the board or another overview. It also puts the card on the board. An idea without a spec has no number and no card, it is a line in `FOLLOW-UPS.md`.
- **Intent:** first challenge the idea with the user ("Challenging an idea" in `CONTRIBUTING.md`: why, gain, another clean way that costs less,
  doing nothing, worth) and write `intent.md`; commit it, open it and wait: the user reads and approves the file (ticks its box), or parks or drops the idea.
  Nothing is written from it before ("Approving the intent" in `CONTRIBUTING.md`). A bug with an obvious aim gets the
  short `intent-bug.md` and no challenge. Then run the grill phase with the user, including the device checks
  (`CONTRIBUTING.md`); record the outcome in `requirements.md`, on `main`, and decisions of a new spec in
  `decisions.md`. Then start the requirements review (`CONTRIBUTING.md`), settle its findings with the
  user, and only then hand the file over to the user to read.
- **Requirements** finished: write `design.md` and `manual-test.md`, on `main`, and hand them over in the same way.
- **Handing over a spec file:** commit, then open it for the user. When they are finished, `git diff` shows their edits.
  Answer every `> ?` line, work it into the text in English and commit without it. Repeat while the user
  keeps editing ("Editing a spec" in `CONTRIBUTING.md`).
- **A question that reading cannot settle**, in either phase: "Research" in `CONTRIBUTING.md`. Trial code lives on
  `research/NNN-…`, raw output is saved at once. It is finished when every step of the list there is done.
- **Ready** (Definition of Ready met, `CONTRIBUTING.md`): report it as a short list with the acceptance criteria and
  non-goals, move the card to Ready and give it back. It may then be built without asking again.
- **Ready → Build:** once the user has said that work goes on, take the top card in Ready that waits for nothing, and after its build the next one
  ("Building" in `CONTRIBUTING.md`, at most two specs in the build). Check the Definition of Ready, create the branch `spec/NNN-…` from `main`, run the spec check with a small model, then build
  (models: see `CONTRIBUTING.md`), tick off the tasks. A bug gets a failing test before its fix; if only a hack would work, stop and ask
  ("From build to manual test" in `CONTRIBUTING.md`).
- **Review:** run the AI review from `CONTRIBUTING.md` (a separate agent with only diff, spec and standards, e.g. a
  code-review skill), sort the findings into `review.md` on `main` ("Findings of the AI review" in `CONTRIBUTING.md`), fix them (a short review of a fix commit only for security, locks, data loss or device writes, step 4 in
  `CONTRIBUTING.md`), then hand
  `manual-test.md` over to the user. After the manual test (gone through together): write the result into "Outcome", tick the acceptance
  criteria, decide whether the user has to read the code ("Is the code review needed?" in `CONTRIBUTING.md`). If not, do not ask: write down the
  reason, go on and open the pull request. Otherwise start difit for the user's review, and ask before opening the pull request.
  Comments from the reviews never go onto GitHub; the process log holds neutral summaries only. Never merge.
- **Before the pull request:** write the entry in [docs/process-log.md](docs/process-log.md) ("Process log" in `CONTRIBUTING.md`),
  then rebase the branch and squash it to a few commits, before the first push (step 6 there).
- The spec changes during the build: commit it on `main`, apart from the code (`CONTRIBUTING.md` says when the user
  approves first).
- **Each step ends on the board:** move the card to the column of the next step. Before each new step look whether the user has moved it.

## Reading only what is needed

Everything read stays in the conversation and is read again at every step ([063](specs/063-cost-of-ai-work/decisions.md)).

- **A new conversation per spec or topic.** Propose it when something is finished; before that, everything decided is in the files.
- **Search first, then read only that place**, and more only if it is not enough; the same for the output of commands. Read as a whole: the
  spec that is being built, and code that is being rebuilt. Larger questions about the SDK or the manuals go to a research agent.
- **Read nothing twice** that is already in the conversation and has not changed.
- **Where something is defined and who uses it:** ask the language server (tool `LSP`, for TypeScript and Lua) if it is installed, not a text
  search. Run `cd` into this repo first, also for a worktree: from a folder above that ignores it in Git, the tool hides all uses and says "Nothing
  was found elsewhere". How the parts fit together: [docs/architecture.md](docs/architecture.md).

## Cost and the card

- Before moving a card, count the step; after an alert ask the user and save the answer ("Cost of a step" in `CONTRIBUTING.md`).
- Give the card back when the conversation ends or hands the work over, and take it again when it goes on. Take it before starting an agent.

## Working with the user

- Before a push of `main`: `npm run roadmap`, and commit `ROADMAP.md` if it has changed.
- Before the user pushes `main` with more than a few unpushed commits, squash them by topic ("Conventions" in
  `CONTRIBUTING.md`) and say so; do not wait to be asked.
- Commits carry only the human author, without co-author or "Generated with" lines.
- Agree on any command that writes on the device with the user first.
- When the workflow or the way the parts talk to each other changes, update the diagrams in `docs/workflow.md` or
  `docs/architecture.md` in the same commit ("Diagrams" in `CONTRIBUTING.md`).
