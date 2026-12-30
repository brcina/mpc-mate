# 067 Tempo of the sequence: intent

**Kind:** improvement

- [x] Approved by the user (2026-12-30)

## Motivation

The assistant learns one tempo from the MPC and calls it the tempo of the project. A sequence can have a tempo of its own, so what the
assistant says and builds on may not be what I hear.

## Expectations

- **E1** The assistant knows the tempo the selected sequence plays at, also when it differs from the other sequences.
- **E2** If that is not the tempo of the project, it says which is which.
- **E3** The MPC does not save for this, and it also works while it plays.

## Not included

- Changing a tempo.
- The tempo of sequences that are not selected.

## Effort

Small: one more value to read, plus one try on the MPC with two sequences of different tempo.
