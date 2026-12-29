# 046 Backlog board: decisions

## Challenge

- **Cheaper way?** A trial first: five specs as cards in a throwaway folder, two agents at the same time. If they take the
  same card, the idea is dropped before anything is rebuilt.
- **If we do nothing?** Little is lost for now: the open specs wait for the user, not for agents. The board pays off once
  several specs are ready to build.
- **Conflicts with something we decided?** Tickets next to specs were given up because they overlapped
  ([ADR 0007](../../docs/adr/0007-spec-driven-workflow.md)), so the state moves to the board and is not kept twice.

## Decisions

- **D1 The board lives outside this repo, in the private parent folder, in `backlog/`** (user, 2026-12-29): one small file per
  card (title, column, who works on it, what it waits for, link to the spec folder), the columns in `backlog/config.yml`. The
  specs stay here, they belong to the code; the state of a card does not. In this repo a card would exist once per branch,
  and the board would change with every switch of the branch. First decided the other way round, changed the same day.
- **D2 Ten columns, one per step** (user, 2026-12-29): Intent, Requirements, Design, Ready, Build, AI review, Manual test,
  Code review, Pull request, Done. A card lies in the column of the step that comes next. One board, not one for specs and one
  for the build: a card cannot move between two projects.
- **D3 A mere idea has no card** (user, 2026-12-29): it stays in `FOLLOW-UPS.md` until we take it up; then it gets a number, a
  spec folder and a card in "Intent".
- **D4 `ROADMAP.md` is made from the board** (user, 2026-12-29): so that others can read what is planned and where it stands.
  A command writes the open specs with their column into it; nobody edits that part by hand, and nothing is read back from it. The list
  of finished specs and the links to the follow-ups stay.
- **D5 The user and the agents may both move every card, at any time** (user, 2026-12-29). There is only one file per card, so
  the last change counts. Moving a card starts nothing: the build still begins with the explicit "build it".
- **D6 Every open spec with an `intent.md` gets a card** (user, 2026-12-29): 029, 040 and 042 to 062. Finished specs get none;
  ideas without an `intent.md` go to the follow-ups and keep their number and folder.
- **D7 A second command makes a new board from `ROADMAP.md`** (user, 2026-12-29), for anyone who checks out the project. We need
  it ourselves for the move, and it brings the board back if the private folder is lost, as of the last overview. So the
  overview holds what a card needs: number, title, column, order, what it waits for. The command only fills an empty board
  and never changes one that has cards: this is a start, not a sync (D4 stays).

## Trial (2026-12-29, Backlog.md 2.1.1, throwaway folder)

- The numbers of our specs can be kept as card numbers, by editing the files.
- Two commands claiming the same card at the same moment: exactly one got it, 15 of 15 times in one folder and 15 of 15 in two
  worktrees. Of two agents, one was refused the card of the other and took the next one.
- The board shows the state from other worktrees before it is committed.
- Two branches that change different cards merge cleanly. The same card changed on `main` and on a branch gave a merge conflict,
  so only one side may change a card at a time.
- At 1920 pixels, six columns fit on the screen at most.
