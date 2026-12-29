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

It has two halves:

- **Spec phase, on `main`, without a pull request.** The spec is text; the user reads and edits it in a Markdown editor
  until the spec is [ready](#definition-of-ready). From the intent on, spec files are written and committed only in the main working folder,
  never on a branch or in a worktree of their own: the board has to find the folder of every card. Conversations that work there at the
  same time commit only their own files.
- **Build phase, on a branch, one pull request.** The AI assistant builds on its own; the user comes back in for the
  manual test, the code review if [needed](#is-the-code-review-needed), and the merge.

| Phase            | What happens                                                                                                                                                                                                                                                                                                                                                                                                                                      | Where    | Result                                                    |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | --------------------------------------------------------- |
| **Idea**         | A line in `FOLLOW-UPS.md`, no card.                                                                                                                                                                                                                                                                                                                                                                                                               | `main`   | –                                                         |
| **Intent**       | The idea is taken up: `npm run new-spec -- short-title` (add `bug`, `improvement` or `research` if it is not a feature) creates `specs/NNN-short-title/` from the template with the next free number (never reused) and puts its card on [the board](#the-board). The assistant [challenges the idea](#challenging-an-idea) and writes `intent.md`; the user reads the file and [approves it](#approving-the-intent), or parks or drops the idea. | `main`   | `intent.md`, a card                                       |
| **Requirements** | Grill phase against `intent.md`: work through the open questions until nothing essential is left open. Then the requirements review (below). The user may [read and edit](#editing-a-spec); the spec is then checked against the [Definition of Ready](#definition-of-ready).                                                                                                                                                                     | `main`   | `requirements.md`: what and why                           |
| **Design**       | Derive the technical plan and the [manual test](#manual-test) from the finished requirements. The user may [read and edit](#editing-a-spec).                                                                                                                                                                                                                                                                                                      | `main`   | `design.md`: how, ending with the tasks; `manual-test.md` |
| **Ready**        | The [Definition of Ready](#definition-of-ready) is met: the spec is free to build. An agent takes the top card once the user has said that work goes on; no "build it" for each spec.                                                                                                                                                                                                                                                             | –        | –                                                         |
| **Build**        | Code and tests against requirements and design, tasks ticked off                                                                                                                                                                                                                                                                                                                                                                                  | a branch | Code, tests                                               |
| **Review**       | See [Review](#review)                                                                                                                                                                                                                                                                                                                                                                                                                             | a branch | Pull request, merged by the user                          |
| **Done**         | Merged. Findings under "Outcome" and deviations are in the spec already, written before the pull request; the card is moved to "Done"                                                                                                                                                                                                                                                                                                             | `main`   | –                                                         |

The build branch is called `spec/NNN-short-title`. A spec on `main` is not necessarily ready: only its card says so. On the board
the phase Review has four columns, one per step.

Shortcuts are fine: small pieces of work may skip the design, pure probes need no long grill phase.

### The board

The state of every open spec lies on one [Backlog.md](https://github.com/MrLesk/Backlog.md) board, the only place for status
([ADR 0013](docs/adr/0013-state-on-a-board-outside-the-repo.md)). It lies outside this repo, so that there is one state and not one
per branch. The public overview in [ROADMAP.md](ROADMAP.md) is made from it.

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

| Column       | What has to be done                                    | Who                | The card moves on when                                                     |
| ------------ | ------------------------------------------------------ | ------------------ | -------------------------------------------------------------------------- |
| Intent       | Write `intent.md`, read it                             | user and assistant | the user has approved it                                                   |
| Requirements | Settle the open questions, requirements review         | user and assistant | no question is open                                                        |
| Design       | Write `design.md` and `manual-test.md`                 | assistant          | the Definition of Ready is met                                             |
| Ready        | Free to build: take the top card                       | assistant          | an agent has taken it                                                      |
| Build        | Code and tests                                         | assistant          | the tasks are ticked off and the tests pass                                |
| AI review    | Review by a separate agent, fix the findings           | assistant          | the real findings are settled                                              |
| Manual test  | Go through `manual-test.md`                            | user and assistant | it has passed; with an error back to Build                                 |
| Code review  | Read the code, if [needed](#is-the-code-review-needed) | user               | the comments are settled, or the reason for leaving it out is written down |
| Pull request | Check on GitHub, merge                                 | user               | it is merged                                                               |
| Done         | `npm run roadmap`, then take the card off              | assistant          | –                                                                          |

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
- **Building:** the user says once that work goes on. Each agent then takes the top card in Ready that waits for nothing, checks that the
  [Definition of Ready](#definition-of-ready) is met, and builds it up to Manual test. There it gives the card back and takes the next one, until
  Ready is empty or two specs are in the build. If the definition is not met, the card goes back to the column where something is
  missing. A question for the user stops the build of that spec.
- Moving a card approves nothing: the tick in `intent.md` and the merge are up to the user, also a write to the MPC. To hold a spec back, the
  user drags it out of Ready.
- Change cards only with `npm run backlog` or in the browser, never a copy of the files.
- At most two specs between Build and Pull request. Each build has a git worktree of its own (`npm install` there first).
- There is only one MPC: one agent at a time uses it.

A parked or dropped spec loses its card (`task archive 62`); if it is parked, its title goes back to the follow-ups, and
`task restore 62` brings the card back when it is taken up again. The part of `ROADMAP.md`
between the marks is never edited by hand, and changes there do not reach the board.

### Cost of a step

What is spent while a conversation holds a card counts for that spec, in the column where the card lies
([063](specs/063-cost-of-ai-work/)). `npm run backlog` notes who takes and gives back a card in `holds.jsonl`, next to the board.

The script that counts, the saved numbers and the measurements are **not part of this repo**: they read the local logs of one computer.
Who has no `tools/cost.py` in the folder of the board leaves these steps out.

- **Before moving a card**, count: `python3 tools/cost.py step 063`, run in the folder of the board. A step whose count was forgotten is
  counted at the next one, the last ones after the merge, before the card is taken off.
- **After an alert** (a step cost more than twice its usual amount), tell the user the step, the cost, the usual cost and the likely reason,
  ask whether it was worth it, and save the answer as a neutral summary: `python3 tools/cost.py answer 063 Build "…"`. Nothing is stopped.
  Without an alert, say nothing about cost.
- **Process log:** `python3 tools/cost.py log 063` prints the table with the cost per step.
- **After three specs** whose build started on 2026-12-30 or later are finished, check once and write the result into "Outcome" of 063:
  is the average context per call below 130,000 tokens (`python3 tools/cost.py period 2026-12-30`), and were on average at most two
  findings per spec missed? An important missed finding that saving could have caused changes or takes back that rule at once.

### Challenging an idea

The Intent phase is not a form to fill in: the assistant argues with the user before anything is written down. Questions,
the answers in short go into `decisions.md` ("Challenge"), what the user wants and expects into `intent.md`:

1. **Why?** What is missing or wanted, in everyday words?
2. **What do we gain?** What is different afterwards for the user?
3. **Is there another clean way that costs less?** Something that exists already, a smaller step, a setting? Clean means: it solves the cause,
   fits the architecture and need not be redone later. A hack is not a cheaper way, its cost only comes later. If only a hack is
   cheaper, the assistant says so and names what it would cost later.
4. **What if we do nothing?** What does it cost, and how soon?
5. **Is it worth it, and does it fit?** Effort against gain, and conflicts with other specs.

The result is a verdict by the user:

| Verdict  | Meaning                                                                                                      |
| -------- | ------------------------------------------------------------------------------------------------------------ |
| approved | `intent.md` read and approved by the user; the card moves to Requirements, the grill phase may start         |
| parked   | Good, but not now; the reason is in `intent.md`, the card is taken off the board                             |
| dropped  | Not worth it; the folder stays as a record, with the reason, so it is not asked again; the card is taken off |

**Kinds.** Every spec has a kind in `intent.md`: _feature_ and _improvement_ are challenged as above; _research_ names
its question and when it is answered ([Research](#research)). A **bug whose aim is obvious** is not challenged: its
`intent.md` has three short parts (_Now_, _Expected_, _Must stay_, from the template `intent-bug.md`) and, once
the user has approved it, goes to requirements. A bug that is small and not urgent is not a spec but a line in [FOLLOW-UPS.md](FOLLOW-UPS.md), like
anything else parked on the side; several of them may later be collected in one spec, as in
[020](specs/020-cleanup-v1.1/).

### Three levels

Each file goes one level of abstraction down and follows from the one above (user, 2026-12-29):

| File              | Question                                | Written for                       | Example (045)                                                                             |
| ----------------- | --------------------------------------- | --------------------------------- | ----------------------------------------------------------------------------------------- |
| `intent.md`       | What do we want, what do we expect?     | The user, without technical terms | "My song is tidy again, and nothing of my music is lost."                                 |
| `requirements.md` | What exactly does it do, in every case? | User and assistant                | "Before the first change there is a safety copy; if saving it fails, nothing is changed." |
| `design.md`       | How is it built?                        | Who builds it                     | Modules, commands to the script, file names                                               |

The intent is where user and assistant agree on what is wanted. If a lower level shows that an expectation cannot be met or has to
change, the intent is changed first and approved again. What the user would notice is asked in plain words, also when it
comes up in the requirements.

### Approving the intent

The user reads and approves every `intent.md`, also the short one of a bug, before anything else is written from it: requirements,
design, manual test and code all follow from this page. The assistant commits the file, opens it for the user and waits.
The page says two things in everyday words: what we want (motivation) and what we expect (result, about two sentences). The
result is taken apart in `requirements.md`, into numbered expectations (E1, E2, …) that the user can try; each has at least
one acceptance criterion and a step in `manual-test.md`.
A yes in the conversation to single points is not the approval; the user has to have seen the finished page.

**The box.** Every `intent.md` has the line `- [ ] Approved by the user` below its kind. The user ticks it in the editor and saves; that is the
approval. The assistant ticks it only when the user clearly approves the page in the conversation, or closes the page opened for approval
without changing it (user, 2026-12-29; closed within a few seconds, the assistant asks). It then adds the date, commits,
and moves the card to Requirements. Before it asks for an approval, it looks at the boxes in the files (`git diff` shows a new tick).
If the intent changes later in something the user would notice, the assistant removes the tick, says what has changed, and the user
approves it again. Specs that were done before 2026-12-29 have no box.

Introduced on 2026-12-29: the intent of 045 had been marked as confirmed, and requirements were written from it, before the
user had read it.

### Editing a spec

Requirements, design and manual test go back and forth as files, one round at a time, for as long as the user wants to read and edit them:

1. The assistant writes the file, commits it on `main` and opens it for the user. The commit comes first, so that
   `git diff` shows exactly what the user changes afterwards.
2. The user edits the text directly, in any language. A question or note that is not text for the spec gets a line of
   its own that starts with `> ?`.
3. When the user says they are finished, the assistant reads the diff, answers every `> ?` line, works the result into
   the text in English, removes the line and commits. The repo is public, so a `> ?` line is never committed.

Apart from the [intent](#approving-the-intent), the user does not have to approve each file. The card moves to Ready when the
[Definition of Ready](#definition-of-ready) is met; from then on it may be built without asking again.

### Definition of Ready

A spec is ready when all of this is true. Nobody asks the user again before the build, so the assistant checks it strictly and reports it as
a short list (met or not), with the acceptance criteria and the non-goals, when it moves the card to Ready:

1. `intent.md` is approved by the user (box ticked).
2. Every open question from the grill phase is decided. "We do not need this" is a decision: it goes into the spec as a
   non-goal or a follow-up and does not hold the spec back.
3. The requirements review has run and its findings are sorted (real or noise, real ones settled).
4. Every acceptance criterion can be tested and traces to a decision.
5. `design.md` covers every criterion, `manual-test.md` as well, and every expectation (E1, E2, …) is tried there.
   Under "Chosen way" it says why this way is clean, not a hack, and what else was considered.
6. Questions about the device are checked on the device, or marked `unknown`.
7. No conflict with other specs.
8. The user has read "Chosen way" in `design.md` if the spec brings new parts, a new dependency, a new format of stored data, another way of
   talking to the MPC, or a new or changed ADR. The assistant says which of these applies. Otherwise intent and requirements are
   enough. The user never has to read the whole design: the spec check holds it against the requirements.

### Research

An optional side trip from the requirements or the design, for a question that thinking and reading cannot settle
("can the MPC do this at all?", "does this way work?"). Elsewhere this is called a spike.

1. **The question first.** `requirements.md` says what should be found out, and how the answer will be recognised.
2. **The cheapest source first:** the official SDK (`../refs/mpc-sdk`), then manuals and the web, then a trial on the laptop,
   the device last.
3. **Trial code lives on a branch `research/NNN-short-title`**, not on `main`.
4. **Raw output is saved off the device right away.** The journal of the MPC does not survive a restart; the API dump of
   006 was lost that way. What may be public goes into
   the spec folder on `main`, not only on the branch; the rest stays in a local, ignored folder.

**Research is finished when the question is answered, not when code works.** "It does not work" is an answer too. It ends
without a pull request, with these steps:

- [ ] The answer is in the spec on `main`, with date, firmware and how it was found out. What matters beyond the spec is
      in the document it belongs to ([docs/research.md](docs/research.md), the file format, the Lua API reference).
- [ ] What was not tried is named, and is an open question in the spec that needs it.
- [ ] If other specs wait for the answer: a recommendation for them, and their texts are adjusted.
- [ ] The device is as it was before: scripts removed, checked after a restart. Test files left on it are listed for the
      user.
- [ ] The few scripts that will be used again are in `specs/NNN-short-title/tools/`, with a `README.md`: what each
      does, what it is kept for, how to run and remove it. They stay trial code: what becomes
      part of the tool is made again in the build, with tests and review.
- [ ] The branch gets the local tag `archive/NNN-short-title` (with `-2` if taken) and is deleted with its worktree, without asking:
      the tag keeps every commit.
- [ ] The card of a research with a spec of its own is in "Done".

Then the requirements or the design go on where they stopped. If several specs wait for the same answer, the research gets
a spec of its own, without design and build (example: [006](specs/006-probe-exporter-save/requirements.md)).

### Device checks in the grill phase

The most common form of [research](#research): a look at the device, usually without code.

Decisions that rest on how the device behaves and that matter (what a setting does, how values combine, what is shown
where) are checked on the real device during the grill phase, before the spec is ready. Not every decision: the
elementary and important ones, where a wrong guess would cost a rebuild; the rest is marked `unknown` or a follow-up.
The file only shows what is stored, not how the MPC applies it. Use values that can be told apart (3 and 12, not 3 and
3), say what should be heard or seen, and read the saved file afterwards. Results go into `requirements.md` with date;
a check that is left out is marked there as not checked.

What the documentation answers is not checked on the device: the official SDK (`refs/mpc-sdk`), the manuals
(`refs/manuals`), then the web, in that order. Only what they leave open or
contradict is checked, and only if it is elementary or important. A documented answer goes into `requirements.md` with
its source.

The assistant does the check on its own as far as it can: read the file, read the device over SSH, run a script. The
user is asked only for what cannot be automated (hearing, seeing, pressing). Once the
[end-to-end tests on the device](specs/038-e2e-on-device/) exist, more of this runs without the user.

Introduced with 015 (2026-12-05): a conclusion drawn from one save (keygroup transpose a copy of the track value)
was wrong; the device showed two levels that add up.

Before a device check, look the behaviour up: the official SDK (`../refs/mpc-sdk`: Lua API, file formats, plugins and
presets; it describes MPC 3.11, the device may run an older version) and the official MPC user guide first, then other
books and the web, each
answer with its source (page or URL). The device check then covers what the sources leave open, and always which
stored value means which setting, since manuals describe the screen, not the file. Manuals and books are not part
of this repo (copyright); the spec names the version used. Introduced with 017 (2026-12-06): the manual settled mute
groups and trigger modes, the device showed that warp did not act as the manual reads.

### Unknown stays visible

What a spec does not resolve is marked in the output (`length unknown`, `trigger mode 5 unknown`), not left out or
guessed, and gets a [follow-up](FOLLOW-UPS.md). A missing field reads as "nothing there"; a marked one lets the
assistant say it does not know. Introduced with 017 (2026-12-06).

### Requirements review

After the grill phase and before the spec is ready, a separate agent reviews `requirements.md` in a fresh context
(Sonnet). It knows nothing of the grill conversation and gets only the spec, the specs it touches, the findings that
started it, the file format, the current code and the sample projects. It looks for contradictions (inside the spec,
with other specs, with today's behaviour), gaps (cases no decision covers), criteria that cannot be tested or do not
trace to a decision, wrong facts, and implementation detail. It changes nothing. The assistant sorts the findings
into real and noise, settles with the user what needs a decision, writes the rest into the spec, and records the count
in the commit message. Small specs may skip it (shortcuts above).

Introduced with 015 (2026-12-05): 20 findings, 17 real, on a spec that had just been grilled together.

### From build to manual test

Once the build is started, the AI assistant works on its own until the manual test: branch, spec check, build, AI
review, fixing findings, checking the tests. It asks only if something would be written on a device, or if the spec has
to change (below). Each step is its own commit (build, review fixes), so the history shows what changed. The user comes
back in at the manual test.

**Spec documents change on `main` only**, in commits of their own, never together with code. When the spec check, the
build, a review or the manual test shows that requirements, design or manual test are wrong or incomplete, change them
on `main`, rebase the branch and go on. How much the user has to approve depends on what changes:

- **Something the user would notice** (a decision, an acceptance criterion, what a command does or prints, a step or
  expectation of the manual test): the build pauses until the user [approves](#editing-a-spec).
- **Internals** of `design.md` or a small improvement already settled in the conversation: the assistant commits it and
  names it before the code review. In doubt it asks.

**A hack is not built silently.** If the clean way of the design turns out not to work, or only a workaround would, the build of that spec
stops and the assistant asks the user, with what the workaround would cost later. If the user accepts it, it goes into `decisions.md` with the reason.

**A bug gets a test first**, in a spec as well as for a small fix or a finding of a review:

1. Write a test that shows the bug and see it fail, for the right reason. Without a failing test the cause is usually not understood yet.
2. Fix the cause until the test passes. The commit message or the outcome says that it failed before.
3. The test stays.

Exceptions, each with its reason in the spec or the commit message: a bug that shows only on the MPC becomes a step of the manual test (first
check whether the answer of the MPC can be recorded and played back in a test); a bug that comes and goes gets a test that forces the order of events or
repeats it many times; where no behaviour changes (typing errors, docs) no test is needed.

Only the record of the build is written on the branch: ticked tasks, ticked criteria and "Outcome".

### Review

Everything up to the user's review happens on the branch. The pull request is opened last, when the work is finished,
so it is not a place for work in progress. One pull request per spec, covering one coherent end-to-end function (not
artificially small).

1. `npm test`, `npm run typecheck`, `npm run format:check` and `npm run links` green: the same steps as the check on GitHub.
2. AI review by a separate agent in a fresh context: it knows nothing of the conversation that wrote the code and
   gets only the branch diff, the spec (requirements, design) and the standards (this file, ADRs, glossary). It
   checks three things: does the code do what the spec asks, nothing missing, nothing extra; does it follow the
   standards; is it built the clean way the design chose, or did a hack slip in during the build. The last one is only the safety net, the way itself is settled in the
   design. A finding that claims a bug comes with proof: a failing test or the steps that show it. Without proof it is a guess,
   which is checked first and not fixed on suspicion. Findings are fixed on the branch or answered, and each is
   written down in `review.md` ([below](#findings-of-the-ai-review)); deferred ones go into [FOLLOW-UPS.md](FOLLOW-UPS.md), with a title line under "Follow-ups" in `ROADMAP.md`.
3. If the build changes the script or the writing to the MPC, the [end-to-end test](#end-to-end-test) on the device, right before the
   manual test. Then the manual test along `specs/NNN-title/manual-test.md` (see [below](#manual-test)).
4. No second AI review after the review fixes, as a rule: the tests and step 1 are enough. One short review of a fix
   commit alone, by a separate agent as in step 2, only when the fix touches something that is costly to get wrong:
   security, a lock or an open port, data loss, or a write to the device. Not for every fix that changes logic, and
   never a review of a review fix. The commit message says which kind it was. The full review (step 2) runs again only
   after a larger change that is not a review fix. The assistant starts these on its own. Small findings that do not
   block the merge go into [FOLLOW-UPS.md](FOLLOW-UPS.md), with a title line in `ROADMAP.md`.
5. If the code review is [needed](#is-the-code-review-needed), the user reviews the code locally with [difit](https://github.com/yoshiko-pg/difit) and hands the comments to the
   AI assistant, which fixes them on the branch. The review shows code only: the spec is ready before the build, so
   `specs/` and `ROADMAP.md` are left out. The assistant can start difit itself in the background: closing the browser
   tab ends difit, which then prints all comments for the assistant. Started by hand, "Copy All Prompt" copies them. No
   review comments on GitHub: the repo is public.

   ```sh
   git diff main...spec/NNN-name -- . ':!specs' ':!ROADMAP.md' | difit    # the whole branch
   git diff <commit> spec/NNN-name -- . ':!specs' ':!ROADMAP.md' | difit  # only what changed since a commit
   ```

   What was settled about a comment is not shown to the user again: the assistant makes the change, runs the checks and
   goes on. Only a really large change, or one the user asks to see, gets another round in difit.

6. Before the first push the assistant tidies up the branch: rebased onto `main` and squashed to a few commits, as a rule one
   per spec, or one per part if it was built in parts. Review fixes go into the commit they belong to. The check is the same
   as for `main` ("Conventions"): the content is the same before and after. What the reviews found is in the
   [process log](#process-log) by then.

   Pull request, after asking the user; if the code review was left out, the assistant pushes the branch and opens it without asking. Only when every step of `manual-test.md` has passed and every acceptance
   criterion is ticked; what does not apply is named with the reason. If the code has changed since the
   [end-to-end test](#end-to-end-test), it runs again first. The same commit round fills in "Outcome"
   and the entry in the [process log](#process-log).
   Description: what it delivers in one sentence and the link to the spec; no checklist, no review findings. The
   template `.github/pull_request_template.md` gives the sections (what changes, side effects, tested, left out).
   The review has already happened; the pull request is the gate (`test`) and the summary with a number to point to.

7. `test` runs on the pull request. If it fails, the fix goes onto the branch and the user looks at that difference
   in difit.
8. The user merges, with **Rebase and merge**: the commits of the pull request land on `main` as they are. An AI assistant
   never merges.

Work without a spec (docs, tooling) takes the same steps; the manual test is left out where nothing can be tried.

#### Is the code review needed?

The assistant decides after the manual test and does not ask. The user reads the code when it

- can damage music or the MPC, concerns access or rights, or is hard to take back,
- is the first of a new pattern, or differs from the approved design,
- is not covered by tests and the manual test,
- or when the assistant has doubts.

Otherwise the code review is left out: the assistant writes the reason into the process log and in one sentence onto the card, moves the card on and
opens the pull request. The user can still read the code there, and the merge stays with the user.

#### Findings of the AI review

`specs/NNN-title/review.md` (template: `specs/_template/review.md`) lets the user follow a finding without reading code, and shows over time
whether the review is worth it. The assistant sorts the findings:

| Kind      | Meaning                                                     | What is written down                                                         |
| --------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------- |
| important | Would have caused trouble in use, and there is proof        | How to see it, what happens, what should happen, what it leads to, the proof |
| small     | True, but hardly matters: wording, docs, a gap in a test    | One sentence                                                                 |
| dropped   | Wrong, or a matter of taste                                 | One sentence and the reason                                                  |
| missed    | Found later, although it could be seen in the code reviewed | One sentence, who found it, and whether saving could be the cause            |

Saving could be the cause when a decision was lost with a new conversation, a place was not read, or a weaker model did the work
([063/D9](specs/063-cost-of-ai-work/decisions.md)); the assistant judges this, the user can object.

Without proof a finding is never important. The file is committed on `main` like the rest of the spec, before the card moves to
Manual test, so that the card can link to it. The numbers and the important findings, in one
sentence each, go onto the card as a comment (`npm run backlog -- task edit 62 --comment "…" --author claude`), not into the conversation; the
file is not opened for the user. The assistant asks in the conversation only if a fix changes behaviour or architecture. The user can ask to see a
finding: the assistant then runs its test without and with the fix. The file is public: neutral summaries only, like the process log.

#### End-to-end test

`npm run e2e` tries writing, refusing and taking back on the real MPC, without AI and without anything being pressed on it
([038](specs/038-e2e-on-device/)). `npm test` does not start it.

- **When:** in every build that changes the script or the writing to the MPC, right before the manual test, and again before
  the pull request only if the code has changed since.
- **Who:** the assistant, which asks each time whether the MPC is free. The user can start it by hand at any time.
- **What it does on the MPC:** it first saves a safety copy of the open project to `Internal > mpc-mate-safety`, then loads
  its own test project, which stays open at the end. The tested script stays installed; the report names it.
- **Report:** if every group is `ok`, the assistant says so in one sentence.
- **New behaviour:** a spec that changes the script or the writing to the MPC adds its checks to this test. Its `manual-test.md`
  keeps only what needs the user: hearing, seeing, judging, pressing something on the MPC, the cable. What the test checks is
  not tried by hand in addition, also when it is new.

#### Manual test

`manual-test.md` is written for a person (template: `specs/_template/manual-test.md`): what to do, what should be seen,
in plain words. It belongs to the spec phase: written together with the design, on `main`, part of the Definition of Ready. Without
this test a spec is not Done. Code it finds wrong is fixed on the branch; a wrong step or expectation goes back to the
spec phase.

It is a procedure, not a to-do list: the user and the AI assistant go through it together, and the file is not changed
while testing.

- The user says what can be judged by looking: the answer, the screen, the device.
- What cannot be seen (tool calls, what was loaded, read-only checks on the device) the AI assistant checks itself. It
  reads conversation logs only with the user's permission.
- The assistant writes the result into "Outcome" of `requirements.md`: the date and that every step passed, or what did
  not and why, such as `MPC off: not testable on this trip`. Then it ticks the acceptance criteria from the results.

#### Process log

The workflow is meant to get better all the time, with facts instead of impressions. [docs/process-log.md](docs/process-log.md)
holds one entry per spec: what each step brought and cost, and who found what, in which step, and where it could have been
found earlier.

- **Writing:** the assistant, once per spec, right before the pull request, briefly. It takes the findings from
  `review.md`, the commit messages, the outcome and `decisions.md` and examines nothing again. What comes up after the merge is added on `main`.
- **AI review:** the numbers from `review.md` go into the table [What the AI review finds](docs/process-log.md#what-the-ai-review-finds). Important
  findings and few missed ones speak for the review, not many findings.
- **Reading:** after every three specs the assistant goes through the log with the user and proposes at most one change to
  the workflow. The change and its reason go into the log, the rule into this file. If two such looks change nothing, the
  log is dropped.
- **Public:** entries are neutral summaries. Comments of the user in their own words, their time and anything personal stay out.

Introduced with 041 (2026-12-26).

#### Models

Kept after a trial over three pull requests (2026-11-29): a reviewer that is a different and stronger
model finds more than the same model reviewing itself (models favour their own output); a weaker reviewer adds
little.

The numbers per spec are in the [process log](docs/process-log.md#reviews-before-041).

The review found real bugs the tests had missed in every pull request; the spec check is noisier but cheap to sort
and catches contradictions between stacked specs before the build.

- **Requirements review** after the grill phase with Sonnet, in a fresh context ([above](#requirements-review)).
- **Spec check** before the build: a small model (Haiku) reads `requirements.md` and `design.md` and lists what is
  unclear, no code. A weaker model fills fewer gaps with its own assumptions, so ambiguities surface.
- **Build** with Sonnet.
- **Review** with Opus, in a fresh context.
- **Searching and summing up** (many files, web pages, long outputs) with Haiku, in an agent, so that only the answer enters the conversation.
- **The conversation itself**, chosen when it starts: Opus for challenging an idea, the grill phase, design and hard bugs; Sonnet for the board,
  status, docs, Git, the manual test and small fixes. Never switch in the middle: the whole conversation is then read again at full price. No
  Haiku here, above 100,000 tokens it costs five times as much ([063/D3](specs/063-cost-of-ai-work/decisions.md)).

#### Merge rule

GitHub ruleset on `main`: no force pushes, no deletion. Direct pushes are allowed (one-person project, changed
2026-12-11). Code goes through a pull request, one per spec, merged only when the check `test` (type check, tests,
Markdown format) is green. Everything without code (specs until they are ready, roadmap, docs) goes straight to `main`; `test` runs on
every push to `main` as well, so a red check shows up there. Whether the manual test is done is not checked by GitHub:
step 6 is the safeguard.

Local branches without a pull request are rebased and merged with `--ff-only`, without a merge commit.

### Where things live

| What         | Where                                         | Holds                                                                                                                                                                                            |
| ------------ | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Board        | outside the repo, see [The board](#the-board) | One card per open spec: column, order, who works on it. The only place for status.                                                                                                               |
| Roadmap      | [ROADMAP.md](ROADMAP.md)                      | The open specs, made from the board; finished specs; titles of the follow-ups.                                                                                                                   |
| Follow-ups   | [FOLLOW-UPS.md](FOLLOW-UPS.md)                | Text of everything without a spec: ideas, small fixes, untested cases. The titles are in the roadmap.                                                                                            |
| Intent       | `specs/NNN-title/intent.md`                   | _Why_, for the person: one page without technical terms. Motivation, the result in two sentences, what is not included, effort (small, medium, large). The name is our own, not from a standard. |
| Requirements | `specs/NNN-title/requirements.md`             | _What and why_: goal, non-goals, user-visible behaviour, acceptance criteria. No implementation.                                                                                                 |
| Decisions    | `specs/NNN-title/decisions.md`                | Decisions of this spec with reasons (D1, D2, …, never renumbered). Specs before 040 keep them in `requirements.md`.                                                                              |
| Design       | `specs/NNN-title/design.md`                   | _How_: modules, interfaces, data formats, errors, testing, tasks.                                                                                                                                |
| Trial tools  | `specs/NNN-title/tools/`                      | Scripts of a [research](#research) that will be used again, with a `README.md`. Not part of the tool, not covered by `npm test`.                                                                 |
| Manual test  | `specs/NNN-title/manual-test.md`              | What to try by hand, step by step.                                                                                                                                                               |
| ADR          | [docs/adr/](docs/adr/README.md)               | A decision that outlives a single spec.                                                                                                                                                          |
| Glossary     | [GLOSSARY.md](GLOSSARY.md)                    | Fixed terms.                                                                                                                                                                                     |
| Workflow     | [docs/workflow.md](docs/workflow.md)          | This workflow as diagrams. The rules are here, not there.                                                                                                                                        |
| Process log  | [docs/process-log.md](docs/process-log.md)    | What each step of the workflow brought, per spec, and what was changed because of it.                                                                                                            |
| Research     | [docs/research.md](docs/research.md)          | Research, rejected paths, device findings.                                                                                                                                                       |
| API gaps     | [docs/api-gaps.md](docs/api-gaps.md)          | What we cannot build because the Lua API lacks it, and what we do instead.                                                                                                                       |
| Format       | [docs/xpj-format.md](docs/xpj-format.md)      | The `.xpj` file format, verified on the device.                                                                                                                                                  |

**Requirements or design?** Whatever a user sees or decides (commands, output, messages, configuration) is a
requirement. How it is built (modules, algorithms, commands on the device, cache file layout) is design.

### Writing specs

- Decisions are numbered `D1`, `D2` … and referred to as `003/D2` from designs, tests and other specs, not from code
  comments.
- Every decision says _why_. Decisions that outlive the spec become an ADR; the spec links it (`→ ADR 0004`).
  New terms go into the glossary.
- Concrete rather than prose: syntax, output examples, messages, acceptance criteria. Tests refer to the decision or
  criterion they check.
- A spec is a snapshot of one piece of work. A later spec that changes earlier behaviour says so ("changes 003/D9").
  The current behaviour of the whole tool is described by the README, `--help` and the tests.

### ADRs

- Format after Michael Nygard: Status · Context · Decision · Consequences. Template: `docs/adr/_template.md`.
- File name `NNNN-short-title.md`; numbers are never reused.
- Status `Proposed` → `Accepted` → possibly `Superseded by NNNN`. Old ADRs are superseded, not deleted.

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
  pull request, see [Review](#review).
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
- **Done** means the check on GitHub is green, the pull request is merged after the user's review and
  manual test, and the card is in "Done".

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
