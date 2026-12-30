# Contributing

How work on `mpc-mate` is organised: from an idea to merged code. Why it works this way:
[ADR 0007](docs/adr/0007-spec-driven-workflow.md), [ADR 0008](docs/adr/0008-spec-on-main-pr-for-build.md).

## Setup

```sh
nvm use             # Node 24 (.nvmrc)
npm install
npm test            # node:test, synthetic tests and real projects from test/fixtures/
npm run typecheck   # tsc, type check only (noEmit)
npm run format      # Prettier over all Markdown files
```

**Test data:** real projects the tests refer to live in `test/fixtures/` and are committed, so CI tests against them
too. They are songs of the maintainer, published with their consent. `samples/` is git-ignored: put your own `.xpj`
files there to try things out.

## Workflow

Spec-driven development: every piece of work starts as an idea, becomes requirements, then a design, then code.
The same as pictures, to get the overview first: [docs/workflow.md](docs/workflow.md).

The user takes part twice: in the [intent](docs/process/spec.md#approving-the-intent) and in the merge. In between the
assistant works and decides alone and asks only [as an exception](docs/process/spec.md#when-the-user-is-asked).

- **Spec phase, on `main`, without a pull request.** From the intent on, spec files are written and committed only in the
  main working folder, never on a branch or in a worktree of their own: the board has to find the folder of every card.
  Conversations that work there at the same time commit only their own files.
- **Build phase, on a branch, one pull request.**

| Phase            | What happens                                                                                                                                                                                                                                                                                                                                                | Where    | Result                             |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ---------------------------------- |
| **Idea**         | A line in `BACKLOG.md`, no card.                                                                                                                                                                                                                                                                                                                            | `main`   | –                                  |
| **Intent**       | `npm run new-spec -- short-title` (add `bug`, `improvement` or `research` if it is not a feature) creates the folder and the card. The assistant [challenges the idea and grills](docs/process/spec.md#challenging-an-idea) the user and writes `intent.md`; the user [approves it](docs/process/spec.md#approving-the-intent), or parks or drops the idea. | `main`   | `intent.md`, a card                |
| **Requirements** | [Research](docs/process/spec.md#research): can every expectation be met? Then criteria and decisions, and the [requirements review](docs/process/spec.md#requirements-review).                                                                                                                                                                              | `main`   | `requirements.md`, `decisions.md`  |
| **Design**       | The technical plan. The spec is checked against the [Definition of Ready](docs/process/spec.md#definition-of-ready).                                                                                                                                                                                                                                        | `main`   | `design.md`, ending with the tasks |
| **Build**        | First the end-to-end checks, which fail, then code and tests until they pass.                                                                                                                                                                                                                                                                               | a branch | Code, tests                        |
| **Review**       | AI review, [end-to-end test](docs/process/build.md#end-to-end-test), code review if [needed](docs/process/build.md#is-the-code-review-needed). See [Review](docs/process/build.md#review).                                                                                                                                                                  | a branch | Pull request, merged by the user   |
| **Done**         | Merged. "Outcome" is in the spec already; the card is moved to "Done".                                                                                                                                                                                                                                                                                      | `main`   | –                                  |

The build branch is called `spec/NNN-short-title`. A spec on `main` is not necessarily ready: only its card says so. On the board
the phase Review has the columns AI review, Code review and
Pull request.

Shortcuts are fine: small pieces of work may skip the design, and a research that is already answered takes one line.

### Which file when

Read the file for the step you are at, not all of them.

| Step                               | File                                           |
| ---------------------------------- | ---------------------------------------------- |
| Taking, moving, giving back a card | [docs/process/board.md](docs/process/board.md) |
| Idea, intent, research, spec       | [docs/process/spec.md](docs/process/spec.md)   |
| Build, review, end-to-end test     | [docs/process/build.md](docs/process/build.md) |

### Where things live

| What         | Where                                                              | Holds                                                                                                                                                                                          |
| ------------ | ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Board        | outside the repo, see [The board](docs/process/board.md#the-board) | One card per open spec: column, order, who works on it. The only place for status.                                                                                                             |
| Roadmap      | [ROADMAP.md](ROADMAP.md)                                           | The open specs, made from the board; finished specs; titles of the follow-ups.                                                                                                                 |
| Follow-ups   | [BACKLOG.md](BACKLOG.md)                                           | Text of everything without a spec: ideas, small fixes, untested cases. The titles are in the roadmap.                                                                                          |
| Intent       | `specs/NNN-title/intent.md`                                        | _Why_, for the person: one page without technical terms. Motivation, the numbered expectations, what is not included, effort (small, medium, large). The name is our own, not from a standard. |
| Requirements | `specs/NNN-title/requirements.md`                                  | _What and why_: goal, non-goals, user-visible behaviour, acceptance criteria. No implementation.                                                                                               |
| Decisions    | `specs/NNN-title/decisions.md`                                     | Decisions of this spec with reasons (D1, D2, …, never renumbered). Specs before 040 keep them in `requirements.md`.                                                                            |
| Design       | `specs/NNN-title/design.md`                                        | _How_: modules, interfaces, data formats, errors, testing, tasks.                                                                                                                              |
| Trial tools  | `specs/NNN-title/tools/`                                           | Scripts of a [research](docs/process/spec.md#research) that will be used again, with a `README.md`. Not part of the tool, not covered by `npm test`.                                           |
| ADR          | [docs/adr/](docs/adr/README.md)                                    | A decision that outlives a single spec.                                                                                                                                                        |
| Glossary     | [GLOSSARY.md](GLOSSARY.md)                                         | Fixed terms.                                                                                                                                                                                   |
| Workflow     | [docs/workflow.md](docs/workflow.md)                               | This workflow as diagrams. The rules are here, not there.                                                                                                                                      |
| Process log  | [docs/process-log.md](docs/process-log.md)                         | What each step of the workflow brought, per spec, and what was changed because of it.                                                                                                          |
| Research     | [docs/research.md](docs/research.md)                               | Research, rejected paths, device findings.                                                                                                                                                     |
| API gaps     | [docs/api-gaps.md](docs/api-gaps.md)                               | What we cannot build because the Lua API lacks it, and what we do instead.                                                                                                                     |
| Format       | [docs/xpj-format.md](docs/xpj-format.md)                           | The `.xpj` file format, verified on the device.                                                                                                                                                |

**Requirements or design?** Whatever a user sees or decides (commands, output, messages, configuration) is a
requirement. How it is built (modules, algorithms, commands on the device, cache file layout) is design.

## Conventions

- **Language:** everything in the repo is English: code, comments, docs, file names, commit messages. The CLI's text
  output is English since spec 012 (004/D3).
- **File names** are lower case with hyphens; standard names such as `README.md` keep their form.
- **One way per task.** No fallback, no automatic choice between two ways, no second script, unless the user asks for it.
  When designing, first ask what can be left out. Only what the user really said is recorded as their decision.
  Introduced with 035: an invented fallback over SSH had to be taken out again.
- **Commits are squashed before the push.** Unpushed commits on `main` (spec and docs work) are squashed by topic when
  there are more than a few: one commit per topic, in the original order, the message names the topic. No backup branch:
  note the old `HEAD` hash first and check that `git diff <old hash> HEAD` is empty (the reflog keeps the old commits).
  Commits on a build branch stay separate (build, review fixes) until the review is over, then they are squashed before the
  pull request, see [Review](docs/process/build.md#review).
- **TypeScript** with erasable syntax only (`erasableSyntaxOnly`, [ADR 0002](docs/adr/0002-typescript-node-no-build.md)):
  no `enum`, no parameter properties, imports with a `.ts` extension.
- **Dependencies** (ADR 0002), each with its purpose:
  - `commander`: CLI commands, options and help;
  - `@modelcontextprotocol/server` and the `zod` it requires: MCP server and tool input schemas (spec 004);
  - `backlog.md`, for development only: the board (spec 046). The version is fixed, as its files and output change quickly.
- **Terms** as in the [glossary](GLOSSARY.md). Scenes and tracks are numbered from 1 for the user, from 0 in code;
  note names with C3 = 60.
- **Song content** means audible notes only (`audibleNotes()`, [ADR 0003](docs/adr/0003-audible-notes-only.md)).
- **Docs** are written for the reader of the repo, impersonal, not as a dialogue. Markdown is formatted with
  Prettier: `npm run format` (CI-style check: `npm run format:check`).
- **Diagrams** are Mermaid in the Markdown file, no other tool: text for the assistant, a picture for the reader, no
  build step. Flowchart for a process, sequence diagram for who talks to whom, state diagram for phases, one context
  picture for the architecture ([docs/architecture.md](docs/architecture.md)). Small: under about 15 nodes, otherwise
  two diagrams. Colours as in [docs/workflow.md](docs/workflow.md): orange the user, blue the AI assistant, green a
  result or what runs on the MPC, grey planned or set aside. A change to the workflow updates `docs/workflow.md`, a
  change to how the parts talk to each other updates `docs/architecture.md`, in the same commit. Structurizr, PlantUML
  and D2 were looked at and not taken (too heavy for this size); Excalidraw files are not text.
- **Comments and function docs in code**: short, one sentence, only where the why is not obvious. No references to
  the docs from code.
- **Done** means the check on GitHub is green, the pull request is merged after the reviews and the end-to-end test,
  and the card is in "Done".

## Public repo

Everything committed is public.

- Docs and code use placeholders (`<MPC-IP>`, `/media/<drive>`). Real IPs, network names, device identifiers and
  paths belong in local, ignored files (`.env*`, `*.local.json`).
- Own songs stay in `samples/` (ignored); only the test projects in `test/fixtures/` are committed.
- Akai binaries are never committed (a salt for signing scripts, from before MPC 3.11, was kept out too: [ADR 0005](docs/adr/0005-signing-salt-stays-local.md), superseded).

## Working on the device

The MPC is accessed over SSH as `root` (developer mode). It runs a BusyBox userland: `head -n 40`, `stat -c %Y`
instead of GNU options; `find -newermt`, `nice`, `timeout` and `grep -b` are missing (instead of `-newermt`: `touch -d` a
reference file and `find -newer`). Never hide `stderr`: in 006 a refused option looked like "no new files". The root filesystem is read-only. `.xpj` files are never modified over SSH
([ADR 0001](docs/adr/0001-read-xpj-over-ssh.md)); a new script is loaded by `script install`, without
a restart once a script of `mpc-mate` runs.

How a Lua function behaves is looked up in [docs/lua-api/](docs/lua-api/README.md) before it is tried on the device. Saving is expensive for
the MPC: `project.Save` is never called regularly, and never while it plays.
