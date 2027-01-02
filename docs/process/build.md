# The build phase

Part of the workflow of `mpc-mate`; the overview is in [CONTRIBUTING.md](../../CONTRIBUTING.md#workflow).

## From Ready to the pull request

The steps are: branch, end-to-end checks, spec review, build, end-to-end test, AI review, fixing findings,
code review, merge into `develop`. The user releases each step on its own (user, 2027-01-02): `control` names the next step and starts it on the
user's word. Within a step the assistant asks only in the [exceptions](spec.md#when-the-user-is-asked).
Each step is its own commit (checks, build, review fixes), so the history shows what changed.

**Which spec.** Next is the top card in E2E checks that nobody holds and that waits for nothing, once the
[Definition of Ready](spec.md#definition-of-ready) is checked and met. At most two specs are in the build (from the end-to-end checks to the code review). A spec in "Pull request" is on `develop`: whoever waits for it waits no longer.
If the definition is not met, the card goes back to the column where something is missing. A question for the user stops the
build of that spec. The build branch is called `spec/NNN-short-title`, starts at `develop`, each build has a git worktree of its own
(`npm install` there first).

**The end-to-end checks come before the code.** A separate agent writes them from `requirements.md` alone;
they then run on the MPC [before any code is written](#end-to-end-test) and must fail: this proves that they check what
the spec asks to implement (user, 2026-12-30). The build starts with unit tests (`npm test`, made-up MPC) that fail. A code
change is proven by `npm test`; in the stages the end-to-end groups of the changed parts run on the MPC, and before a release
[all of them](#end-to-end-test). The builder does not change a check to make it
pass: if it thinks one is wrong, it says why in `decisions.md`. A test that never failed proves nothing.

**Spec documents change on `develop` only**, in commits of their own, never together with code. When the spec review, the
build, a review or the test shows that requirements or design are wrong or incomplete, change them on `develop`, rebase the
branch and go on. A change the user would notice against the approved intent changes the intent first, which needs a new
approval ([approving](spec.md#approving-the-intent), also when none is needed).

**A hack is not built silently.** If the clean way of the design turns out not to work, or only a workaround would, the build of that spec
stops and the assistant asks the user, with what the workaround would cost later. If the user accepts it, it goes into `decisions.md` with the reason.

**A bug gets a test first**, in a spec as well as for a small fix or a finding of a review:

1. Write a test that shows the bug and see it fail, for the right reason. Without a failing test the cause is usually not understood yet.
2. Fix the cause until the test passes. The commit message or the outcome says that it failed before.
3. The test stays.

Exceptions, each with its reason in the spec or the commit message: a bug that shows only on the MPC becomes a check of the
end-to-end test (first see whether the answer of the MPC can be recorded and played back in a test); a bug that comes and goes
gets a test that forces the order of events or repeats it many times; where no behaviour changes (typing errors, docs) no
test is needed.

Only the record of the build is written on the branch: ticked criteria and "Outcome".

## Small changes

A [`small`](spec.md#small-changes) spec goes E2E checks → Build → AI review. What is said here about `requirements.md` and `design.md`
means `intent.md`; everything else of this page holds.

- **E2E checks:** written from `intent.md` alone by a session of its own; the new checks fail first.
- **Build:** one session, no stages. It runs the new checks until they pass, there is no column "E2E" for it. It ticks the lines and writes
  "Outcome" at the end of `intent.md`.
- **AI review:** always, whatever the size of the diff. It gets `intent.md` and the diff, and reads the new checks against _Expected_:
  no spec review has done that.
- **Code review:** [needed or not](#is-the-code-review-needed) as for every spec.
- A point of the criterion no longer holds: [way back](spec.md#small-changes).

## Stages

The design cuts a spec into stages that can be tested on their own (table "Stages" in `design.md`, user, 2026-12-30). A stage is
not a spec of its own: no files or pull request of its own.

- Each stage names its files, the acceptance criteria it meets and the check that proves them (`npm run e2e`, or `npm test`
  while the end-to-end test cannot check it). A stage without a check of its own belongs to another one.
- The stages are built in order, one commit each, with the tests green before the next one starts.
- A small spec is one stage. More than about five stages mean that the spec is too big.
- With more than one stage, each gets a card below the card of the spec, made with the design:
  `npm run backlog -- task create -p SPEC-051 "Hearing" --ac "AK14 sound from start to stop"`. It holds only what is needed to build
  the stage: one line per criterion with its number, the files, the check and the places to read (`-d`). The text of the spec
  is not copied: it is binding, and a copy goes stale.
- Each stage is built by a session of its own with a fresh context (user, 2027-01-02). It is given the card of the stage and
  reads the card of the spec for the whole picture. It takes the card of the spec, never that of a stage.
- A stage is done when its commit is made: tick its criteria, write the [handover](board.md#handover-and-log) on the card of the spec, move
  the card of the stage to "Done" and give the card of the spec back. Then the session reports to the one that hands out
  the work (`control`), which starts the next stage. It does not go on with the next stage itself.
- After the last stage the builder reports and stops; the report moves the card of the spec to "E2E" ([handed out work](board.md#handed-out-work)): the [end-to-end test](#end-to-end-test) is run by a fresh conversation.

## Review

Everything up to the user's review happens on the branch. One branch per spec, covering one coherent end-to-end function
(not artificially small). After the review it is merged into `develop` without a pull request; only the
[release](#release) from `develop` to `main` has one.

### Checks

1. `npm test`, `npm run typecheck`, `npm run format:check` and `npm run links` green: the same steps as the check on GitHub.

### AI review

2. AI review by a separate agent in a fresh context: it knows nothing of the conversation that wrote the code and
   gets only the diff, `requirements.md`, "Chosen way" and "Stages" of the design, and a short list of the
   standards that apply to this diff. It does not read `intent.md`,
   except for a [`small`](#small-changes) spec, which has nothing else. It looks up ADRs, glossary and other places only where it needs them, and does not
   run the tests again (step 1). One review for the whole spec; if the diff has more than about 400 changed lines without
   tests (a first guess), one review per [stage](#stages), each in a fresh context with only its commits and criteria.
   **No AI review** for a diff under about 50 changed lines without tests that writes nothing on the MPC, cannot delete
   data and touches no security, lock or open port; the reason goes into the process log and onto the card. It
   checks four things: does the code do what the spec asks, nothing missing, nothing extra; does it follow the
   standards; is it built the clean way the design chose, or did a hack slip in during the build. The last one is only the safety net, the way itself is settled in the
   design. The fourth: has every acceptance criterion an end-to-end check, or the reason why there can be none, and would the check fail if the criterion were not met. A finding that claims a bug comes with proof: a failing test or the steps that show it. Without proof it is a guess,
   which is checked first and not fixed on suspicion. Findings are fixed on the branch or answered, and each is
   written down in `review.md` ([below](#findings-of-the-ai-review)); deferred ones go into [BACKLOG.md](../../BACKLOG.md), with a title line under "Follow-ups" in `ROADMAP.md`.
3. No [end-to-end run](#end-to-end-test) for the fixes alone: `npm test` proves them until the full run before the release.
4. No second AI review after the review fixes, as a rule: the tests and step 1 are enough. One short review of a fix
   commit alone, by a separate agent as in step 2, only when the fix touches something that is costly to get wrong:
   security, a lock or an open port, data loss, or a write to the device. Not for every fix that changes logic, and
   never a review of a review fix. The commit message says which kind it was. The full review (step 2) runs again only
   after a larger change that is not a review fix. The assistant starts these on its own. Small findings that do not
   block the merge go into [BACKLOG.md](../../BACKLOG.md), with a title line in `ROADMAP.md`.

### Code review

5. If the code review is [needed](#is-the-code-review-needed), the user reviews the code locally with [difit](https://github.com/yoshiko-pg/difit) and hands the comments to the
   AI assistant, which fixes them on the branch. The review shows code only: the spec is ready before the build, so
   `specs/` and `ROADMAP.md` are left out. The assistant can start difit itself in the background: closing the browser
   tab ends difit, which then prints all comments for the assistant. Started by hand, "Copy All Prompt" copies them. No
   review comments on GitHub: the repo is public.

   ```sh
   git diff develop...spec/NNN-name -- . ':!specs' ':!ROADMAP.md' | difit    # the whole branch
   git diff <commit> spec/NNN-name -- . ':!specs' ':!ROADMAP.md' | difit  # only what changed since a commit
   ```

   What was settled about a comment is not shown to the user again: the assistant makes the change, runs the checks and
   goes on. Only a really large change, or one the user asks to see, gets another round in difit.

### Squash and merge into `develop`

6. The assistant tidies up the branch: rebased onto `develop` and squashed to a few commits, as a rule one per spec, or one
   per stage if it was built in stages. Review fixes go into the commit they belong to. The check is the same as for
   `develop` ("Conventions"): the content is the same before and after. The same commit round completes "Outcome" and adds the
   entry in the [process log](#process-log).
7. Right after the user's code review, or after the AI review if the code review was left out, the assistant merges with
   `--ff-only` and pushes `develop`, without asking. Only when `npm test` and the checks of step 1 pass, the end-to-end
   groups of the changed parts have passed, the assistant has [looked at their pictures](#end-to-end-test) and every
   acceptance criterion is ticked, or named as not verified with the reason.
   The card moves to "Pull request" and waits there for the release.

### Release

8. A release is one pull request from `develop` to `main`, opened when the user asks for it. Before it, `npm test` and the
   whole [end-to-end test](#end-to-end-test) pass on the code of `develop`; code that changed since that run needs a new one.
   A failure is fixed on `develop`. Description: what it delivers and the links to the specs; no checklist, no review
   findings. The template `.github/pull_request_template.md` gives the sections (what changes, side effects, expectations,
   decisions the user would notice, tested, left out), so that the user sees at the merge what they accept.
9. `test` runs on the pull request. The user merges, with **Create a merge commit** (rebase would make `develop` differ from
   `main`). An AI assistant never merges into `main`. Afterwards `develop` takes over `main` with `--ff-only`, and the cards
   of the release move to "Done".

Work without a spec (docs, tooling) takes the same steps; the end-to-end test is left out where nothing can be tried.

### Is the code review needed?

The assistant decides after the AI review and does not ask. The user reads the code when it

- can damage music or the MPC, concerns access or rights, or is hard to take back,
- is the first of a new pattern, or differs from the design,
- is not covered by tests and the end-to-end test,
- or when the assistant has doubts.

Otherwise the code review is left out: the assistant writes the reason into the process log and in one sentence onto the card, moves the card on and
merges into `develop`. The user can still read the code in the release pull request, and that merge stays with the user.

### Findings of the AI review

`specs/NNN-title/review.md` (template: `specs/_template/review.md`) lets the user follow a finding without reading code, and shows over time
whether the review is worth it. The assistant sorts the findings:

| Kind      | Meaning                                                     | What is written down                                                         |
| --------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------- |
| important | Would have caused trouble in use, and there is proof        | How to see it, what happens, what should happen, what it leads to, the proof |
| small     | True, but hardly matters: wording, docs, a gap in a test    | One sentence                                                                 |
| dropped   | Wrong, or a matter of taste                                 | One sentence and the reason                                                  |
| missed    | Found later, although it could be seen in the code reviewed | One sentence, who found it, and whether saving could be the cause            |

Saving could be the cause when a decision was lost with a new conversation, a place was not read, or a weaker model did the work
([063/D9](../../specs/063-cost-of-ai-work/decisions.md)); the assistant judges this, the user can object.

Without proof a finding is never important. The file is committed on `develop` like the rest of the spec, before the card moves to
Code review, so that the card can link to it. The numbers and the important findings, in one
sentence each, go into the [log of the card](board.md#handover-and-log), not into the conversation; the
file is not opened for the user. The assistant asks in the conversation only if a fix changes behaviour or architecture. The user can ask to see a
finding: the assistant then runs its test without and with the fix. The file is public: neutral summaries only, like the process log.

### End-to-end test

`npm run e2e` checks on the real MPC, without anything being pressed on it, whether the expectations are met
([038](../../specs/038-e2e-on-device/)). It takes the place of a test by hand (user, 2026-12-30). `npm test` does not start it.

- **What runs** (user, 2026-12-30):
  - **In the stages:** only the groups that check the parts that were changed,
    `npm run e2e -- --only "Screen,Take back"`, Install runs with them.
  - **Before a release:** everything, all unit tests (`npm test`) and the whole end-to-end test (`npm run e2e`).
- **When:** first in "E2E checks", on the branch that holds the new checks and no code of the spec: every
  new check fails, and for the reason the spec gives, not because of the setup. A check that passes there proves nothing and
  is rewritten, unless its criterion asks that something stays as it is; that reason goes into `decisions.md`.
  Every single new check also runs in this step: one failure must not keep the checks behind it from running (collect the
  failures and report all). What can only be measured once the code exists is listed in `decisions.md`, not counted as
  failed (user, 2027-01-01). Then in the
  stages, then in the column "E2E" after the build the checks that failed before, which now pass, and before the release
  everything.
- **Who:** the assistant, without asking (user, 2026-12-30). In the column "E2E" a conversation of its own (`e2e-056`), not the one that built (user, 2027-01-02): it starts from
  the [handover](board.md#handover-and-log), looks for the cause of a failure, fixes it and finishes the step. In 056 the run after the build took 43 % of all tokens read. The user can start it by hand at any time.
- **Once per computer:** the password of the MPC's screen, in `MPC_SCREEN_PASSWORD` or as `MPC_SCREEN_PASSWORD=…` in `.env` of the
  repo (a worktree also takes the one of the main folder). `node tools/e2e/whole.ts` checks from outside what one run cannot: a
  wrong password, the password in the output, the pictures and a clean `git status`.
- **What it does on the MPC:** it first saves a safety copy of the open project to `Internal > mpc-mate-safety`, then loads
  its own test project, which stays open at the end. The tested script stays installed; the report names it.
- **New behaviour:** every spec adds its checks ([how to write one](../../tools/e2e/README.md)). Today the test covers install, writing, copying, refusing, taking back, the
  screen, sound and the script interface ([065](../../specs/065-e2e-screenshot/)).
- **The test cannot check it yet:** when an expectation needs it, the framework is extended first and then the spec goes on
  (user, 2026-12-30). This is part of the spec, in commits of its own, before its checks are written. "Not verified" is left
  for what no extension could check, such as the feel of a control or whether something sounds good, with the reason.
- **The screen:** what is shown on the MPC is checked with a picture, which the assistant reads itself, without comparing
  pixels. A group (`tools/e2e/groups.ts`) opens the screen with `operate.show`, taps and drags only areas named in the map
  (`tools/e2e/views.ts`; a new screen or menu gets its entry there, with what closes it) and asks
  `ask(screen, area, question)`. The report names the pictures with their questions. The assistant looks at every one and
  answers its question in "Outcome" (yes or no, date): before the merge into `develop` those of the groups of the changed
  parts, before a release those of the whole run. A "no" counts like a failed check.
- **Sound:** `operate.record` records while the check launches a clip; level, starts, end and gaps come back as numbers
  (`tools/e2e/sound.ts`), and the check compares them. Notes closer than 0.3 s count as one, and the time from the launch to
  the start is only good to 0.5 s.
- **The script interface:** a check calls an entry of `tools/e2e/calls.json` with `mpc(path, …)`. A new function is tried on
  the device first and goes on the list with where it was proven. The last group compares all names of the SDK with
  `tools/e2e/interface.json`; `npm run e2e -- --renew-interface` renews that file, on purpose only.
- **Outcome:** for each expectation the check or screenshot that proves it, or "not verified" and why. Never reported as met
  without one of the two. The assistant writes it into "Outcome" of `requirements.md`, with the date, and ticks the criteria.

### Manual test

There is none for a new spec. Specs that had a `manual-test.md` before 2026-12-30 finish with it: the user and the assistant
go through it together, and the file is not changed while testing.

### Process log

The workflow is meant to get better all the time, with facts instead of impressions. [docs/process-log.md](../process-log.md)
holds one entry per spec: what each step brought and cost, and who found what, in which step, and where it could have been
found earlier.

- **Writing:** the assistant, once per spec, right before the merge into `develop`, briefly. It takes the findings from
  `review.md`, the commit messages, the outcome and single entries of `decisions.md`, searched ([archive](spec.md#decisions-are-an-archive)), and examines nothing again. What comes up after the merge is added on `develop`.
- **AI review:** the numbers from `review.md` go into the table [What the AI review finds](../process-log.md#what-the-ai-review-finds). Important
  findings and few missed ones speak for the review, not many findings.
- **Reading:** after every three specs the assistant goes through the log with the user and proposes at most one change to
  the workflow. The change and its reason go into the log, the rule into this file. If two such looks change nothing, the
  log is dropped.
- **Public:** entries are neutral summaries. Comments of the user in their own words, their time and anything personal stay out.

- **Cost:** `python3 tools/cost.py log 063`, run in the folder of the board, prints the table with the cost per step.
- **After three specs** whose build started on 2026-12-30 or later are finished, check once and write the result into "Outcome" of 063:
  is the average context per call below 130,000 tokens (`python3 tools/cost.py period 2026-12-30`), and were on average at most two
  findings per spec missed? An important missed finding that saving could have caused changes or takes back that rule at once.

Introduced with 041 (2026-12-26).

### Merge rule

GitHub ruleset on `main`: no force pushes, no deletion. `main` holds the released state and gets changes only through the
[release](#release) pull request, merged only when the check `test` (type check, tests, Markdown format) is green.
Everything else goes to `develop`: specs, roadmap and docs directly, code after the review. GitHub does not check
`develop`, so the [checks](#checks) run locally before every push. Whether the end-to-end test is done is not checked by
GitHub either: step 8 is the safeguard.

Branches are rebased and merged into `develop` with `--ff-only`, without a merge commit.
