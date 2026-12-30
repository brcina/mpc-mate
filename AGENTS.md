# AGENTS.md

Notes for AI assistants working on `mpc-mate`. What the project is: [README.md](README.md).
Conventions and repo rules: [CONTRIBUTING.md](CONTRIBUTING.md). The workflow lies in [docs/process/](docs/process/): read the file for your step,
[board.md](docs/process/board.md) (cards, columns), [spec.md](docs/process/spec.md) (idea to "Ready") or [build.md](docs/process/build.md) (build to merge).
All of them apply in full.
An `AGENTS.md` in a parent folder outside this repo (personal working rules, e.g. conversation language)
applies as well, if present; for anything about this repo, this file, `CONTRIBUTING.md` and `docs/process/` take precedence.

## Starting a task

Before doing anything for a spec, read and follow [Starting a task](docs/process/board.md#starting-a-task).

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
