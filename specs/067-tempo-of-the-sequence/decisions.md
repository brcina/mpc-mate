# 067 Tempo of the sequence: decisions

One entry per decision, numbered D1, D2, … and never renumbered: other files refer to them (`NNN/D1`). Short: what was
decided, what else was possible, why this one. Newest at the bottom. Older specs keep their decisions in
[requirements.md](requirements.md).

## Challenge

The talk before the intent was approved, in short; left out for a bug whose aim is obvious.

- **Another clean way that costs less?** …
- **If we do nothing?** …
- **Conflicts with something we decided?** …

## D1 …

- **Decided:** …
- **Instead of:** … (or "nothing else considered")
- **Because:** …
- **Consequence:** … (optional)

## Found so far

From the follow-ups via 058 (user, 2026-12-30: a small spec of its own), looked up in the SDK 2026-12-25, not measured: `project.BPM`
is the tempo of the sequencer, `mpc.currentSequence.GetBPM()` that of the current sequence. The script reads only the first
(`src/mpc/mpcmate.lua`), `state` calls it "project tempo". Whether they differ is open since 009, Q1.
