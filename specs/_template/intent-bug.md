# NNN Title: intent

_The intent of a bug says what the user did, what happened and what they expected, and what must keep working. It is the
one page the user approves, and the fix is measured against it. Cause and fix do not belong here._

**Kind:** bug

- [ ] Approved by the user

For a bug whose aim is obvious (a [small one](../../docs/process/spec.md#small-changes) is the kind small): no challenge, no search and no check, four short parts, [in rounds](../../docs/process/spec.md#the-intent-in-rounds).
The user says _Now_ and _Expected_, the assistant proposes _How it works_ and _Must stay_. Reading order for the user, no technical terms where
avoidable. Cause and fix go into [requirements.md](requirements.md) and [design.md](design.md).

## Now

What happens, and how to make it happen again. The build turns this into a test that fails before the fix.

## Expected

What should happen instead.

## How it works

A small picture of the course of events (Mermaid, a few boxes), and in short points:

- **You notice:** … (for example "saves first")
- **Does not work:** … (for example "only the last write")

## Must stay

What works today and must keep working.

## Open questions

Only while the page is being worked on: what the user still has to answer. The heading goes with the last question, before the approval.
