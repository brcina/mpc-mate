# 046 Backlog board

**Area:** workflow, no change to the tool or the device · **Depends on:** – · **Design:** [design.md](design.md)

## Goal

The state of every open spec lies on one board that the user and several agents share, and the public project shows an overview
made from it. Why: [intent.md](intent.md).

## Expectations

The result of [intent.md](intent.md), taken apart: what the user can try and answer with yes or no.

- **E1** I open the board in the browser and see for every open spec which step comes next.
- **E2** I see on a card which agent is working on it.
- **E3** Two agents that start at the same time work on different cards.
- **E4** I can move any card myself, and the agents go by it.
- **E5** Somebody who only sees the public project can read there what is planned and where each spec stands.
- **E6** Somebody who has checked out the project gets a board of their own from it with one command.
- **E7** The state is kept in one place: nobody has to enter it a second time.

## Open questions

None. Settled in D8 to D12.

## Requirements

Decisions, with reasons: [decisions.md](decisions.md).

### The board

- [Backlog.md](https://github.com/MrLesk/Backlog.md), outside this repo (D1). It runs on the computer of the user only, without an account.
- Ten columns (D2). A card lies in the column of the step that comes next:

| Column       | What has to be done                            | Who does it                   | The card moves on when                            |
| ------------ | ---------------------------------------------- | ----------------------------- | ------------------------------------------------- |
| Intent       | Write `intent.md`, read it                     | user and assistant            | the user has approved it                          |
| Requirements | Settle the open questions, requirements review | user and assistant            | no question is open                               |
| Design       | Write `design.md` and `manual-test.md`         | assistant                     | the Definition of Ready is met                    |
| Ready        | Free to build: take the top card (D16)         | assistant                     | an agent has taken it                             |
| Build        | Code and tests                                 | assistant                     | the tasks are ticked off and the tests pass       |
| AI review    | Review by a separate agent, fix the findings   | assistant                     | the real findings are settled                     |
| Manual test  | Go through `manual-test.md`                    | user, together with assistant | it has passed; with an error back to Build        |
| Code review  | Read the code                                  | user                          | the comments are settled                          |
| Pull request | Check on GitHub, merge                         | user merges                   | it is merged                                      |
| Done         | Nothing                                        | –                             | the next overview has listed the spec as finished |

- A card holds: number and title of the spec, column, position, kind (feature, improvement, bug, research), who works on it, which specs it waits
  for, links to `intent.md`, `decisions.md` and the results of the finished steps (D14, D17). The number of the card is the number of the spec. What the spec is about stays in `specs/`.
- The position in a column is the order of the work, the top card comes first.
- Titles are in English like the specs, because they appear in the public overview.
- An idea without `intent.md` has no card (D3). A parked or dropped spec loses its card; the reason stays in `intent.md`, the title
  goes to the follow-ups if it is parked.

### Rules for several agents

- An agent takes a card before it does anything for the spec, and only one that belongs to nobody. If it is refused, it takes the next one.
- One agent, one card. It gives the card back when its step is finished and the next step is not its own.
- Cards are changed on the one board, never in a copy on a branch or in another folder (D1).
- Before each new step the agent looks at its card again. If somebody else has moved it, it stops and asks. A
  running agent does not notice a moved card by itself (D5, D10).
- Moving a card approves nothing (D5): the tick in `intent.md` and the merge are up to the user. A card in Ready may be built without asking again (D16).
- A card whose agent has stopped stays with it until the user says that another one may take it over (D9).
- At most two specs are in the build at the same time (D8). Each build has a working folder (git worktree) of its own.
- There is only one MPC: only one agent at a time uses it, and writing on it still needs the consent of the user.

### The overview: board → `ROADMAP.md`

`npm run roadmap` writes the open specs into `ROADMAP.md` (D4), between two marks. Everything outside of the marks stays as it is.

```markdown
<!-- board: made with "npm run roadmap", do not edit by hand -->

### Requirements

- [ ] [062 Permissions](specs/062-permissions/) · feature
- [ ] [045 Tidy clips and scenes](specs/045-tidy-clips-and-scenes/) · feature · waits for 062

<!-- /board -->
```

- In the order of the board: column by column, and in each column by position. Empty columns are left out.
- It does not say who works on a card: that changes by the hour and is of no use to others.
- A card in "Done" moves to the list of finished specs, with the date.
- The remaining parts of `ROADMAP.md` are kept by hand: finished specs, links to the follow-ups.
- It is run before each push of `main`.
- If the board is not found or a card has no spec folder, the command says so, changes nothing and ends with exit code 1.

### A new board: `ROADMAP.md` → board

`npm run board -- <folder>` makes a board in this folder (D7): the ten columns and one card for each open spec in the overview.

- If the folder already has a board, the command says so, changes nothing and ends with exit code 1.
- The same for a folder inside of the project (D1). An error leaves no half board. If the board has been lost, a new one can be made.
- At the end it prints how to open the board.
- Who works on a card is not in the overview, so nobody holds a card on a new board.
- The folder is remembered in a local file that is not committed, so the other commands find the board without being told (D11).

### Commands for the board

`npm run backlog -- <command>` passes a command to Backlog.md in the folder of the board (D11), from every working folder of the project:

```sh
npm run backlog -- browser                      # the board in the browser
npm run backlog -- task edit 62 -a @agent1      # take a card
npm run backlog -- task edit 62 -s Design       # move a card
npm run backlog -- task edit 62 --clear-assignees   # give it back, then again with the code it prints
```

A new spec gets its card in "Intent" from `npm run new-spec`; `npm run new-card -- 034` makes one for an idea that already has a folder (D13).

### The move

- The 23 open specs with an `intent.md` get a card (D6): 029, 040, 042 to 062, with today's order, but 029, 040 and 062 first: 029 is next (user, 2026-12-29), others wait for 040 and 062. 047 lies in "Intent", 046
  where it is at that time, the others in "Requirements".
- 001, 010, 011, 013, 014, 018, 030, 031, 033, 034, 036 and 038 have no `intent.md`: they become entries in `FOLLOW-UPS.md` and keep their
  number and folder.
- Remarks in today's lines that neither the card nor the overview holds ("needs Q10 of 040", "the settings first") are moved into the spec
  concerned. Nothing is dropped without being named.
- The rules that name `ROADMAP.md` as the only place for status are changed: `AGENTS.md`, `CONTRIBUTING.md`, `docs/workflow.md`, `GLOSSARY.md`,
  `specs/README.md`, the template, and what `npm run new-spec` prints. ADR 0007 and 0008 stay as they are, a new ADR says what changes.

**Non-goals**

- Changes in `ROADMAP.md` flow back to an existing board: that would be two places for one state (D4, D7).
- The board starts agents or gives out work.
- The board on the phone or for several people over the network: Backlog.md has no login.
- Cards for follow-ups and for small fixes.
- Two boards, one for specs and one for builds (D2).

## Acceptance criteria

- [x] E1, D2, D6, D14: the board shows the ten columns and the 23 cards, each with its number, in the right column, with links to its files.
- [x] E2, E3: two agents that are started at the same time and told to take a card take different ones; the board shows both names.
- [x] E4, D5: a card moved in the browser keeps its place after a reload, and an agent that holds it notices this before its next step.
- [x] E5, D4: `npm run roadmap` writes the overview in the order of the board; text outside of the marks does not change; a second run
      changes nothing (test).
- [x] D4: board not found, or a card without a spec folder: a message, exit code 1, `ROADMAP.md` unchanged (test).
- [x] E6, D7: a board made from the overview gives the same overview again (test).
- [x] D7: a folder that already has a board is not changed, exit code 1 (test).
- [x] D7: a test reads the `ROADMAP.md` in the repo; it fails when the part between the marks no longer has the right form. It needs no board, so it
      also runs on GitHub.
- [x] D11: a worktree uses the same board, and a card that is taken is refused there (test).
- [x] D13: a new spec gets a card with its number in "Intent"; a second card for the same number is refused (test).
- [x] E7: no document still says that the state is entered in `ROADMAP.md` by hand.
- [x] D6: every spec from today's `ROADMAP.md` is afterwards on the board, in the follow-ups or in the list of finished specs.

## Outcome

Built on 2026-12-29. Manual test on the same day: all six tests passed.

- Two agents started together both wanted 029: one got it, the other was refused and took 040. When 040 was moved, its agent noticed
  it, started nothing and asked.
- The board made in a fresh copy of the project has the same cards in the same order.
- Changed because of the manual test: links to the files of a spec (D14, D17), how to read the board (D15), files open in the editor of the
  board (npm sets `EDITOR` to vi, which cannot be opened from the browser).
- The fields "Priority" and "Decisions" of Backlog.md stay empty and cannot be hidden: the order in a column and `decisions.md` say it already.

- **After the merge:** the board in use still runs `tools/card-links.ts` from the worktree of this spec, because `main` does not have it yet. Set
  `onStatusChange` in `backlog/config.yml` to the main working folder before the worktree is removed, then run `npm run card-links` once. Otherwise the links
  of moved cards silently stay as they are. New boards get the right path.
- Taking a card: with the board made here, 20 out of 20 times exactly one of two commands got it (on a copy of the board).
- Dropped from the old roadmap on purpose: the marks ⇉ ✅ 🚧 ⏸ (what a spec waits for and its column say the same), and the sentence that the
  tool is used in daily work first.
- Backlog.md can hide empty columns (`npm run backlog -- config set hideEmptyColumns true`), which saves scrolling. All ten are shown by default.
- Backlog.md protects the name on a card, not its column: whoever does not take a card first can still move it.
