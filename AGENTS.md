# AGENTS.md

Notes for AI assistants working on `mpc-mate`. What the project is: [README.md](README.md).
Conventions and repo rules: [CONTRIBUTING.md](CONTRIBUTING.md). The workflow lies in [docs/process/](docs/process/): read the file for your step,
[board.md](docs/process/board.md) (cards, columns), [spec.md](docs/process/spec.md) (idea to "Ready") or [build.md](docs/process/build.md) (build to merge).
All of them apply in full.
An `AGENTS.md` in a parent folder outside this repo (personal working rules, e.g. conversation language)
applies as well, if present; for anything about this repo, this file, `CONTRIBUTING.md` and `docs/process/` take precedence.

## Starting a task

1. The board: `npm run backlog -- task list --plain`. Which spec, which step. Take its card first (`npm run backlog -- task edit <number> -a @name`, yours only with exit code 0); the
   rules for several agents are in "The board" in [board.md](docs/process/board.md#the-board). Without a board: [ROADMAP.md](ROADMAP.md).
2. `specs/NNN-title/intent.md` (plain words, for the user) and `specs/NNN-title/requirements.md`: goal, decisions, acceptance criteria. Binding; a chat history is not.
3. `specs/NNN-title/design.md` if it exists: modules, tasks.
4. ADRs in [docs/adr/](docs/adr/README.md) for architecture, [docs/xpj-format.md](docs/xpj-format.md) for the file format.

What to do next is the column the card lies in: [The columns](docs/process/board.md#the-columns). Read the section linked there,
not the whole process.

- **New spec:** `npm run new-spec -- short-title` (add `bug`, `improvement` or `research` if it is not a feature), never look for the next number by hand
  or from the board or another overview. It also puts the card on the board. An idea without a spec has no number and no card, it is a line in `BACKLOG.md`.
- **After the approved intent work and decide alone** ([when the user is asked](docs/process/spec.md#when-the-user-is-asked)).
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

- Moving a card counts the cost of the step by itself; if it prints an alert, do what it says.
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
