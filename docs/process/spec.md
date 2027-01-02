# The spec phase

Part of the workflow of `mpc-mate`; the overview is in [CONTRIBUTING.md](../../CONTRIBUTING.md#workflow).

The user takes part in one step, the [intent](#approving-the-intent), and then only
[releases each step](build.md#from-ready-to-the-pull-request). Within a step the assistant works alone and decides what is open. It comes back to the user [only as an exception](#when-the-user-is-asked)
(user, 2026-12-30).

## Challenging an idea

The Intent phase is not a form to fill in. The assistant writes a [draft](#the-intent-in-rounds) from what the user says and argues with the
user about it. It searches neither code, SDK, specs nor ADRs: everything read in this conversation is read again in every round (user,
2027-01-02). What can be done, how big it is and what it conflicts with, the [check](#check-before-the-approval) answers. The answers go in short into `decisions.md` ("Challenge"), what the user wants and expects into `intent.md`:

1. **Why?** What is missing or wanted, in everyday words?
2. **What do we gain?** What is different afterwards for the user?
3. **Is there another clean way that costs less?** Something that exists already, a smaller step, a setting? Clean means: it solves the cause,
   fits the architecture and need not be redone later. A hack is not a cheaper way, its cost only comes later. If only a hack is
   cheaper, the assistant says so and names what it would cost later.
4. **What if we do nothing?** What does it cost, and how soon?
5. **Is it worth it, and does it fit?** Effort against gain, and conflicts with other specs, both from the [check](#check-before-the-approval).
6. **One spec or several?** [New spec or stage](#new-spec-or-stage), asked for every expectation. The answer stands in
   `intent.md`, "One spec or several", so the user approves it with the page. Parts are split here: later it costs new
   intents and moved decisions (user, 2027-01-02).

The result is a verdict by the user:

| Verdict  | Meaning                                                                                                           |
| -------- | ----------------------------------------------------------------------------------------------------------------- |
| approved | `intent.md` read and approved by the user; the card moves to Requirements ([`small`](#small-changes): E2E checks) |
| parked   | Good, but not now; the reason is in `intent.md`, the card is taken off the board                                  |
| dropped  | Not worth it; the folder stays as a record, with the reason, so it is not asked again; the card is taken off      |

### The intent in rounds

The user need not think everything through beforehand, but reacts to something concrete (user, 2027-01-02). This holds for every kind of spec, also a bug:

1. The user says roughly what is wanted, best as a use of it ("I say X, then Y happens"). Not a must: nothing has to be thought through first.
2. The assistant writes `intent.md` at once, with "How it works" and with what is still open under "Open questions".
3. The user reacts, the assistant changes the page, as often as the user likes. What is technically unsure is [tried on the MPC](#research) in between.
4. When the way fits, the page gets the [check](#check-before-the-approval) (every kind but a bug).
5. Then the assistant asks about the cases the page does not answer yet (the grill, below), and only those. It gets the lines of the check.
6. No question is open: "Open questions" goes, and the user [approves](#approving-the-intent). Only now come requirements and design, which are expensive to change.

**"How it works"** is a small picture of the course of events, what the user notices when using it ("saves first") and what does not work ("only the
last write"). Technical details that the user does not notice stay in the design. If the design changes something that stands here, the intent is approved again.

What the user notices only when using the result becomes a small spec of its own; the finished one is not opened again.

Introduced because the way of 066 was planned three times: the user saw it only in the finished design.

### Check before the approval

After the rounds and before the grill, a task of its own with its own context (`check-<number>`, Opus) checks the page: can every expectation be met, how big is it, and
what does it contradict (code, SDK, specs, ADRs)? It belongs to the step and needs no extra yes. Only a few lines come back: whether it
works, how big, what contradicts. The intent session writes the size into "Effort" and the conflicts into `decisions.md` ("Challenge").
If something cannot be met or contradicts, the rounds go on; if the expectations or the way change after that, it is checked again.
The session that supervises the work starts the task, if there is one, otherwise the assistant starts an agent with fresh context.

The check is the same for a feature and an improvement. A research gets no check of feasibility, which is its own question: only whether it
was answered before, and what it conflicts with. A [`small`](#small-changes) spec also has its criterion rated. **A bug gets neither search nor check:** the user says what happens
and what should happen (_Now_, _Expected_), and the assistant proposes "How it works" and "Must stay" from that.

Trials on the MPC between the rounds stay, as a task of their own.

Rejected: searching in the intent session; checking only in the requirements, because the tick on the intent is the only step of the user
before the merge.

**Grill.** The grill runs with `grill-with-docs` (Matt Pocock's skills): the assistant starts its two parts, `grilling` and
`domain-modeling`, so that fixed terms go into [GLOSSARY.md](../../GLOSSARY.md) and lasting decisions into an
[ADR](../adr/README.md) while asking. It comes at the end of the rounds and is short: the assistant asks until it knows what should happen in every case the user would
notice ("what if the MPC is off?"). It asks only what the user can decide, in plain words, not how it is built. This is the
last time the user is asked, so what is left open here the assistant decides. It too searches no code, SDK, specs or ADRs, also where
`grill-with-docs` would: it works with the lines of the [check](#check-before-the-approval), and what else has to be looked up goes back to a check.

**Grill in blocks** (user, 2027-01-01), to save tokens: everything said is read again at every further question. When a topic or a group of decisions is
settled and the grill goes on, the assistant saves it without being asked: the decisions, with what was rejected and why, in `decisions.md`, what is open
on the card ([handover](board.md#handover-and-log)). Before that it looks through the conversation for what is in no file yet: concerns, examples,
unanswered questions, its own proposals the user has not expressly agreed to. Then the conversation is cleared, at the latest at 100k context: by the session
that supervises the work, if there is one (the grill session reports to it that the block is saved), otherwise the assistant asks the user to `/clear`. The
grill goes on from the files and states the open points first.

**Kinds.** Every spec has a kind in `intent.md`: _feature_ and _improvement_ are challenged as above; _research_ names
its question and when it is answered ([Research](#research)); _small_ has [rules of its own](#small-changes). A **bug whose aim is obvious** is not challenged, but also gets its [rounds](#the-intent-in-rounds): its
`intent.md` has four short parts (_Now_, _Expected_, _How it works_, _Must stay_, from the template `intent-bug.md`) and, once
the user has approved it, goes to requirements. A bug that is small and not urgent is not a spec but a line in [BACKLOG.md](../../BACKLOG.md), like
anything else parked on the side; several of them may later be collected in one spec, as in
[020](../../specs/020-cleanup-v1.1/).

## Small changes

A mini feature or a small bug is a spec of the kind `small` (user, 2027-01-02):

Intent with the user's tick → E2E checks (a session of its own) → Build → AI review. No requirements, no design, no spec review.

**All of this is true**, otherwise it is a normal spec:

1. One behaviour, with no open question.
2. It fits into one build session.
3. Nothing is technically unclear.
4. No new way of writing to the MPC (a rename over the existing way is allowed).
5. It can be checked by extending an existing end-to-end check. A new group or a new test setup makes it a normal spec.

The [check before the approval](#check-before-the-approval) rates the five points, also for a bug, and the user confirms with the tick.
**Way back:** if a later step breaks one of them, it becomes a normal spec: the card goes back to Intent, the page is rewritten as that
of a normal spec and approved again.

- **Page:** template `intent-small.md`: a feature describes the use and _Expected_, a bug _Now_ and _Expected_, both add _Must stay_.
- **Acceptance criteria:** the lines of _Expected_ and _Must stay_ that can be answered with yes or no. They are binding in place of `requirements.md`.
- **Build:** [a small change](build.md#small-changes).

Rejected: no E2E step of its own (check and code would come from the same session); "writes nothing" as the only criterion (too coarse).

## Three levels

Each file goes one level of abstraction down and follows from the one above (user, 2026-12-29):

| File              | Question                                | Written for                       | Example (045)                                                                             |
| ----------------- | --------------------------------------- | --------------------------------- | ----------------------------------------------------------------------------------------- |
| `intent.md`       | What do we want, what do we expect?     | The user, without technical terms | "My song is tidy again, and nothing of my music is lost."                                 |
| `requirements.md` | What exactly does it do, in every case? | Who builds and who tests it       | "Before the first change there is a safety copy; if saving it fails, nothing is changed." |
| `design.md`       | How is it built?                        | Who builds it                     | Modules, commands to the script, file names                                               |

The intent is where user and assistant agree on what is wanted. If a lower level shows that an expectation cannot be met or
has to change, the intent is changed first and [approved again](#approving-the-intent).

## New spec or stage

When work on a spec shows that more is needed, one question decides (user, 2027-01-01):

- **A new spec** is a functional requirement of its own, **parallel** to the one being worked on: the old intent can be met without it, it brings the
  user something by itself **and can be verified by itself**, both also if the other one is never finished. Being testable alone is not enough, a stage is that too. The old spec keeps its
  scope. A dependency on the card, for example because both change the same code, does not make it a part. Its intent is written from what was already
  said and is approved like any other.
- **A stage** (a subtask, [stages](build.md#stages)) is **a part** of the spec being worked on: an expectation of its intent cannot be met without it. It has
  no intent of its own. If the intent does not cover it yet, the intent is changed first and [approved again](#approving-the-intent).

**No half function** (user, 2027-01-01). A limit the user can run into is the MPC's, not ours. The grill and the spec review list every limit on the way of the
function (tool, script, transfer), and each one is removed in this spec or the user agrees to it expressly. That two things are built independently is no reason
to split them: long clips and many notes are one spec ([056/D9](../../specs/056-longer-clips/decisions.md)).

## When the user is asked

After the approval of the intent the assistant asks only if

- an expectation cannot be met, or only in another way (a workaround included),
- songs, the MPC or access rights are at risk, or something is hard to take back. A change to a song after a safety copy does not count as such.

Everything else it decides itself and writes into `decisions.md`, with the reason. Before that it looks at what was decided
before (the decisions of all specs, in `decisions.md` or `requirements.md`, and the ADRs): much can be derived from it, and
the decision names what it follows or changes (user, 2026-12-30). When the spec is Ready it names the
decisions the user would notice in a short list, without waiting for an answer.

## Approving the intent

The user reads and approves every `intent.md`, also the short one of a bug, before anything else is written from it: requirements,
design, test and code all follow from this page. The assistant commits the file, opens it for the user and waits.
The page says in everyday words what we want (motivation), what we expect (numbered expectations E1, E2, …), how it works for the user and what is not
included. It stays one page: technical choices go into `decisions.md`. An expectation that nobody but the user could check
(a sound, the feel of a control) is marked there as not verified by the test.
A yes in the conversation to single points is not the approval; the user has to have seen the finished page.

**The box.** Every `intent.md` has the line `- [ ] Approved by the user` below its kind. The user ticks it in the editor and saves; that is the
approval. The assistant ticks it only when the user clearly approves the page in the conversation; closing the file is no
approval (user, 2026-12-30). It then adds the date and commits, and the card moves to Requirements, that of a [`small`](#small-changes) spec to E2E checks ([handed out work](board.md#handed-out-work)). Before it asks for an approval, it looks at the boxes in the files (`git diff` shows a new tick).
If the intent changes later in something the user would notice, the assistant removes the tick, says what has changed, and the user
approves it again. Not when the change comes out of a discussion with the user: what the user decided there is approved, the
box stays ticked, and the assistant adds the date of the change (user, 2026-12-30). What the assistant added on its own, without
the user's decision, still needs the approval. Specs that were done before 2026-12-29 have no box.

An intent approved before 2026-12-30 without numbered expectations does not hold: the user was still to be asked in later
steps then. Before such a spec goes on, the card goes back to Intent, the assistant grills and the user approves the page
again. Not for a spec whose requirements are written and reviewed (user, 2026-12-30).

Introduced on 2026-12-29: the intent of 045 had been marked as confirmed, and requirements were written from it, before the
user had read it.

## Editing a spec

Requirements and design are not handed over: the assistant writes them, commits them on `develop` and goes on. The user can
ask for any file at any time, and then it goes back and forth:

1. The assistant commits the file and opens it for the user. The commit comes first, so that `git diff` shows exactly what
   the user changes afterwards.
2. The user edits the text directly, in any language. A question or note that is not text for the spec gets a line of
   its own that starts with `> ?`.
3. When the user says they are finished, the assistant reads the diff, answers every `> ?` line, works the result into
   the text in English, removes the line and commits. The repo is public, so a `> ?` line is never committed.

## Definition of Ready

A spec is ready when all of this is true. Nobody looks at it before the build, so the assistant checks it strictly and
reports it as a short list (met or not), with the acceptance criteria and the non-goals, before the card moves to E2E checks.
A [`small`](#small-changes) spec needs only its tick and the five points of its criterion.
The design session does not read `intent.md`: for point 1 it searches for the ticked box only, point 4 it leaves to the
requirements and the [spec review](#spec-review).

1. `intent.md` is approved by the user (box ticked).
2. The [research](#research) says for every expectation that it can be met.
3. Every open question is decided. "We do not need this" is a decision: it goes into the spec as a non-goal or a follow-up
   and does not hold the spec back.
4. Every expectation (E1, E2, …), every point of _How it works_ and every _Must stay_ line of the intent has at least one acceptance criterion, every criterion traces to a decision and says how
   the [end-to-end test](build.md#end-to-end-test) checks it, or why it cannot.
5. `design.md` covers every criterion. Under "Chosen way" it says why this way is clean, not a hack, and what else was
   considered. With more than one stage, each has its [card](build.md#stages).
6. Questions about the device are checked on the device, or marked `unknown`. A question whose answer could change the way
   or an expectation is never `unknown` (user, 2026-12-30): the [loop](#design-and-trials-in-a-loop) has answered it.
7. No conflict with other specs.

## Research

The step after the approved intent: can every expectation be met, and can it be checked? The assistant does it alone, on
the laptop and on the device. Elsewhere this is called a spike. What could overturn the intent itself, whether it can be
done at all, is clarified before the intent is approved, by the [check](#check-before-the-approval) and a trial if needed (user,
2027-01-01). A bug has no check ([`small`](#small-changes) ones have).

For each expectation the answer goes into `requirements.md` with its source. What is already known (an earlier spec, the
SDK) takes one line. "Not at all" or "only in another way" goes back to the user, who changes, parks or drops the intent.

A question that thinking and reading cannot settle, also one that comes up later, is tried out:

1. **The question first.** `requirements.md` says what should be found out, and how the answer will be recognised.
2. **The cheapest source first:** the official SDK (`../refs/mpc-sdk`), then manuals and the web, then a trial on the laptop,
   the device last.
3. **Trial code lives on a branch `research/NNN-short-title`**, not on `develop`.
4. **Raw output is saved off the device right away.** The journal of the MPC does not survive a restart; the API dump of
   006 was lost that way. What may be public goes into
   the spec folder on `develop`, not only on the branch; the rest stays in a local, ignored folder.

A trial with a script of its own on the MPC starts from the template in [tools/trial/](../../tools/trial/README.md).

**Research is finished when the question is answered, not when code works.** "It does not work" is an answer too. It ends
without a pull request, with these steps:

- [ ] The answer is in the spec on `develop`, with date, firmware and how it was found out. What matters beyond the spec is
      in the document it belongs to ([docs/research.md](../research.md), the file format, the Lua API reference).
- [ ] What was not tried is named, and is an open question in the spec that needs it.
- [ ] If other specs wait for the answer: a recommendation for them, and their texts are adjusted.
- [ ] The device is as it was before: scripts removed, checked. Test files left on it are listed for the user.
- [ ] The few scripts that will be used again are in `specs/NNN-short-title/tools/`, with a `README.md`: what each
      does, what it is kept for, how to run and remove it. They stay trial code: what becomes
      part of the tool is made again in the build, with tests and review.
- [ ] The branch gets the local tag `archive/NNN-short-title` (with `-2` if taken) and is deleted with its worktree, without asking:
      the tag keeps every commit.
- [ ] The card of a research with a spec of its own is in "Done".

Then the spec goes on where it stopped. If several specs wait for the same answer, the research gets
a spec of its own, without design and build (example: [006](../../specs/006-probe-exporter-save/requirements.md)).

## Decisions are an archive

Once the requirements are written, nobody reads `decisions.md` whole (user, 2027-01-02): it was the largest file of a spec (056: 34 KB). It is kept for
the why, and single entries are looked up by number or by searching. What holds stands in `requirements.md` and `design.md`.

So that nothing gets lost, the session that writes the requirements ends with a reconciliation: a section "Reconciliation" at the end of `decisions.md`,
one line for every decision, number by number:

- `D1: requirements, AC 3` (where it stands there)
- `D2: design` (still to be taken up by the design)
- `D3: dropped`

The design session reads this section and, of the decisions, only those marked `design`, each by its number.

## Design and trials in a loop

The card stays in "Design" until nothing that carries the way is merely assumed (user, 2027-01-02):

1. List under "Research" in `requirements.md` every assumption of requirements and design that would overturn the way if it were wrong, with the proof. The
   proof must show exactly this: T5 of 056 counted the notes, but did not show that each arrived unchanged.
2. Try out all open ones together, in a context of their own that reports only the result. What would make the whole design worthless is tried before it is written.
3. Correct only the sections concerned, then look again for new assumptions. None open: on to "E2E checks".

If an expectation cannot be met or an assumption cannot be checked, or something is still open after two rounds, the user decides. The conversation that wrote the
design makes the corrections, as long as its last call is less than an hour ago and its context is below 250k; otherwise a fresh one.

## Working on the MPC without asking

Research and the [end-to-end test](build.md#end-to-end-test) run on the user's MPC without asking each time (user, 2026-12-30).

| Without asking                                      | Only when the user says so                      |
| --------------------------------------------------- | ----------------------------------------------- |
| Read over SSH                                       | Delete clips, scenes or anything else in a song |
| Save a safety copy of the open project              | Delete files not made by a test                 |
| Load, change and save the test project              | Restart the app or the MPC                      |
| Install own trial and test scripts, and remove them |                                                 |
| Change the open song, after the safety copy         |                                                 |

Changing a song without asking: user, 2026-12-30. Trials and tests still use the test project, not a song. Project files are never changed
over SSH ([ADR 0001](../adr/0001-read-xpj-over-ssh.md)).

Before anything is written, the assistant looks: the MPC answers, does not play or record, no dialog is open. Otherwise it
waits and tries again. The safety copy comes first. If it fails, nothing is changed. Afterwards the assistant says in one sentence what it did and where the copy is.

Behaviour that matters (what a setting does, how values combine, what is shown where) is checked on the device when the
documentation leaves it open or contradicts itself. The file only shows what is stored, not how the MPC applies it: use values
that can be told apart (3 and 12, not 3 and 3), and always find out which stored value means which setting. The official SDK
(`../refs/mpc-sdk`, it describes MPC 3.11) and the official user guide come first, then other books and the web, each answer
with its source. A check that is left out is marked as not checked.

Introduced with 015 (2026-12-05): a conclusion drawn from one save was wrong; the device showed two levels that add up.

## Unknown stays visible

What a spec does not resolve is marked in the output (`length unknown`, `trigger mode 5 unknown`), not left out or
guessed, and gets a [follow-up](../../BACKLOG.md). A missing field reads as "nothing there"; a marked one lets the
assistant say it does not know. Introduced with 017 (2026-12-06).

## Tidy up before the spec review

A spec grows with every answer and every finding, as each is added where it fits (056: requirements from 94 to 218 lines, design from 130 to 237). Specs are
**not written anew** (user, 2027-01-02). Instead, after the end-to-end checks and before the [spec review](#spec-review), a task of its own in a fresh
context (Sonnet) reads `requirements.md` and `design.md` and tidies them up:

- It only removes or shortens, place by place with `Edit`, never a whole file at once: what is outdated, said twice, or a reason that already stands in `decisions.md`.
- A sentence that still holds is not reworded.
- The numbers of criteria and decisions, expectations, formats and messages stay.
- It is committed on its own; the commit message names the lines before and after.
- The spec review checks this diff for anything lost.

To be tried with the next spec: how much it shortens, and what it costs.

## Spec review

After the end-to-end checks and before the build, a separate agent reviews the whole spec in a fresh context (Opus). It gets
only `intent.md`, `requirements.md`, `design.md`, the new end-to-end checks with the result of their first run, and the places
in the code and in other specs that it looks up itself (single [decisions](#decisions-are-an-archive) by number included), plus the diff of the [tidy-up](#tidy-up-before-the-spec-review). It asks, in this order:

1. **Way:** is the chosen way clean, not a hack, or is there a better one?
2. **Complete:** is every expectation, every point of _How it works_ and every _Must stay_ line of the intent covered, nothing made up, and nothing lost in the tidy-up?
3. **Testable:** does every criterion have a check that would prove it, and did that check fail for the right reason?
4. **No repetition:** every statement stands in one place; `design.md` does not repeat the requirements.
5. **Short:** the [lengths](#writing-specs); no measured values, no research, nothing the code will say by itself.
6. **No contradiction:** inside the spec, with other specs, earlier decisions and ADRs (the latest holds), with today's behaviour.

It changes nothing. The assistant sorts the findings like those of the [AI review](build.md#findings-of-the-ai-review) and
records the count in the commit message. Important ones are settled and the spec is reviewed again; small ones are corrected
without a new review. If something important is still found in the third round, the user decides.

It replaces the requirements review and the spec check (user, 2026-12-31). After three specs, check whether it had to
overturn the way or found large gaps in the requirements; if so, design or the requirements review comes back.

## Writing specs

- Decisions are numbered `D1`, `D2` … and referred to as `003/D2` from designs, tests and other specs, not from code
  comments.
- Every decision says _why_. Decisions that outlive the spec become an ADR; the spec links it (`→ ADR 0004`).
  New terms go into the glossary.
- **A decision that is replaced** is cut at once, by the conversation that replaces it, to its title and one line: what was rejected, why, and by what it is replaced
  (`_Replaced by D24: …_`). The number stays, the full text is in Git. Nobody else does it later, and no other model: in a trial with 066
  they mixed up the reasons (user, 2027-01-02).
- Concrete rather than prose: syntax, output examples, messages, acceptance criteria. Tests refer to the decision or
  criterion they check.
- Wherever something waits for an answer or an input, the spec says what happens if nothing comes, it comes too late, or the
  wrong thing comes.
- **Short:** `intent.md` stays one page, about 40 lines; `requirements.md` about 150 lines at most, `design.md` about 80;
  a first guess, not measured. A longer file usually means that the spec is too big and is split. No expectation or
  criterion is dropped to stay below.
- A spec is a snapshot of one piece of work. A later spec that changes earlier behaviour says so ("changes 003/D9").
  The current behaviour of the whole tool is described by the README, `--help` and the tests.

## ADRs

- Format after Michael Nygard: Status · Context · Decision · Consequences. Template: `docs/adr/_template.md`.
- File name `NNNN-short-title.md`; numbers are never reused.
- Status `Proposed` → `Accepted` → possibly `Superseded by NNNN`. Old ADRs are superseded, not deleted.
