# NNN Title

_The requirements say what exactly it does, in every case, for whoever builds and tests it, and what is built is checked against
their acceptance criteria. How it is built does not belong here._

**Area:** code | device | both · **Version:** v1 | v2 | … · **Depends on:** – · **Design:** –

## Goal

What should work afterwards, and why does it matter?

## Research

For each expectation of [intent.md](intent.md): can it be met, and the source.

- **E1** …

## Open questions

- …

## Requirements

_What and why, no implementation._

Decisions, with reasons: [decisions.md](decisions.md).

**Non-goals**

- …

User-visible behaviour: commands, output examples, messages, configuration.

## Acceptance criteria

At least one for every expectation, every point of _How it works_ and every _Must stay_ line of [intent.md](intent.md). Each
names what it covers, its decision, and how the end-to-end test checks it: start, action, expected result; or why it cannot.

- [ ] **AK1** … (E1, D1) · e2e: …
- [ ] **AK2** … (How it works: "saves first", D2) · e2e: …
- [ ] **AK3** … (Must stay: "…", D3) · e2e: …

## Outcome

_After the build: for each expectation the proof or "not verified", findings, deviations._
