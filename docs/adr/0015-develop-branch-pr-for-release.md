# 0015 Work goes to `develop`, the pull request is the release to `main`

**Status:** Accepted · **Date:** 2027-01-01 · **Spec:** – · Amends [0008](0008-spec-on-main-pr-for-build.md)

## Context

Each spec had its own pull request to `main`, and the whole end-to-end test had to pass before it. The run takes the MPC
for a long time, and after the code review the pull request added nothing but a wait.

## Decision

- `develop` is the working branch: specs and docs are committed there, build branches start there and are merged into it
  right after the review, without a pull request.
- `main` holds the released state. It changes only through a pull request from `develop`, merged by the user with a merge
  commit.
- The whole end-to-end test runs before that pull request, not before each spec. While building, only the groups of the
  changed parts run.

## Consequences

- A failure of the full run shows up late and may come from any spec of the release.
- `ROADMAP.md` and docs on `main`, the default branch on GitHub, are only as new as the last release.
