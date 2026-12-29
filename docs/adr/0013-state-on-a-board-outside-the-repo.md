# 0013 The state of a spec lies on a board outside the repo

**Status:** Accepted · **Date:** 2026-12-29 · **Spec:** [046](../../specs/046-backlog-board/requirements.md) · Amends
[0007](0007-spec-driven-workflow.md) and [0008](0008-spec-on-main-pr-for-build.md)

## Context

Until now `ROADMAP.md` was the only place for order and status. It grew into long lines, did not say who works on what, and two agents
could take the same spec. A board shows this at a glance, but it needs a place. In the repo, next to the code, each branch would have a
state of its own: a trial showed that the same card changed on `main` and on a branch gives a merge conflict.

## Decision

- Specs belong to the code and stay in `specs/`. The state of a spec does not: it lies on a Backlog.md board outside the repo, the only place for status.
- `ROADMAP.md` is made from the board, in one direction, so that others can read what is planned and where it stands.
- From `ROADMAP.md` anyone can make a new board, once.
- An idea has no card until it is taken up.

## Consequences

- All worktrees and agents see the same state, and taking a card is safe against another agent on the same computer.
- `ROADMAP.md` is only as fresh as the last `npm run roadmap`.
- The board is not covered by the backup of this repo; it can be made again from `ROADMAP.md`, without the names on the cards.
- Several people on different computers cannot share the board this way.
- One more development dependency that is still young; its version is fixed.
