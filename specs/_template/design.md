# NNN Design

_The design says how [requirements.md](requirements.md) is built, for whoever builds it, and is measured against its acceptance
criteria. What the tool does, and what the new code will say by itself, does not belong here._

**Status:** draft | ready YYYY-MM-DD

## Chosen way

About ten lines, with a picture if parts or data change: which way, why it is clean (solves the cause, fits the architecture, need not
be redone later), what else was considered.

## Modules

Which files, which responsibility. For each module: what it hides, and what has to change when the next case of the same kind
is added.

## Interfaces and data

Only what another part, the user or the MPC relies on, or what is costly to get wrong. Nothing the new code will say by itself: no
types, signatures or steps of an algorithm. Measured values go under "Research" in `requirements.md`. One `###` heading per stage.

## Errors

How failures are detected and passed on.

## Testing

What is tested how; what is faked.

## Stages

One line is enough for a small spec: one stage. Otherwise, in the order they are built ("Stages" in `docs/process/build.md`):

| Stage | Files | Criteria | Check that proves it |
| ----- | ----- | -------- | -------------------- |

Each stage gets a card below the card of the spec ([build.md](../../docs/process/build.md#stages)); there is no list of tasks here.
