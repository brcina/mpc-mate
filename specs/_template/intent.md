# NNN Title: intent

_The intent says what the user wants and why, as they notice it when using it. It is the one page the user approves, and
what is built is measured against it. How it is built does not belong here._

**Kind:** feature | improvement | research

- [ ] Approved by the user

One page for the person, no technical terms. The assistant writes a draft at once and changes it with the user
[in rounds](../../docs/process/spec.md#the-intent-in-rounds); the user ticks the box above when it fits. This is the only step
with the user before the merge. Decisions go into [decisions.md](decisions.md), not here. The state is on the board.

## Motivation

Why do we want this? What bothers us today, or what do we want to have? One paragraph, in everyday words.

## Expectations

What we expect when this is done, in everyday words, one point each. Each can be answered with yes or no. An expectation that
the end-to-end test cannot check is marked "(not verified)".

- **E1** …

## How it works

A small picture of the course of events (Mermaid, a few boxes), and in short points:

- **You notice:** … (for example "saves first")
- **Does not work:** … (for example "only the last write")

## Must stay

What works today and must keep working. The assistant proposes these lines.

## Not included

What the user might expect but does not get. Two or three short points.

## One spec or several

Every intent answers it, with the question of [New spec or stage](../../docs/process/spec.md#new-spec-or-stage): can one of
the expectations above be released by itself and help the user, also if the others are never built? "No, because …" or
"Yes: E… becomes its own spec". A limit the user can run into does not count as a part (No half function).

## Effort

small | medium | large, and half a sentence why. Left open until the [check before the approval](../../docs/process/spec.md#check-before-the-approval)
fills it in; the user decides with it whether it is worth it.

## Open questions

Only while the page is being worked on: what the user still has to answer. The heading goes with the last question, before the approval.
