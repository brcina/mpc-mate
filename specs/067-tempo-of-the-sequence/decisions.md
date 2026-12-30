# 067 Tempo of the sequence: decisions

One entry per decision, numbered D1, D2, … and never renumbered: other files refer to them (`NNN/D1`). Short: what was
decided, what else was possible, why this one. Newest at the bottom. Older specs keep their decisions in
[requirements.md](requirements.md).

## Challenge

Not from the talk before the intent, but looked at when the requirements were written (2026-12-30).

- **Another clean way that costs less?** Only renaming "project tempo": enough for E1, probably, as the number is that of the sequence already (006). Not
  enough for E2: with the global tempo switched on nobody would learn that the sequence is set to another one.
- **If we do nothing?** The number is right in the default setting, its name is wrong.
- **Conflicts with something we decided?** Changes 009/D2 ("the project tempo") and answers 009/Q1 as soon as T1 and T2 are done. No conflict found with
  058, 060 and 061.

## D1 The state carries two tempos: the one that plays and the one set in the selected sequence

- **Decided:** both come with the command `state`, on request, also while the MPC plays. The tempo that plays is the one the assistant works with.
- **Instead of:** only the tempo of the sequence (wrong with the global tempo on); a command of its own; reading it from a copy (saves, and not while it plays: against E3).
- **Because:** the intent asks for what is heard, and that is the tempo of the sequencer. Follows 009/D1 and D3: `state` only reads and has no guard.

## D2 If both are the same, one number, called that of the selected sequence

- **Decided:** `tempo 130.5 (selected sequence)`. "project tempo" is no longer said. Changes 009/D2.
- **Instead of:** always both numbers.
- **Because:** it is the normal case, and a second equal number only makes the answer longer.

## D3 If they differ, the one that plays comes first, and the cause is left open

- **Decided:** `tempo 118, not the 180 set in the selected sequence (global tempo or a tempo change)`.
- **Instead of:** "global tempo 118".
- **Because:** the script cannot read the button Seq/Gbl, and a tempo change inside the sequence may look the same (T4). Not guessed, as in 009/D3.
- **Consequence:** if T4 shows that a tempo change never makes them differ, the text becomes "global tempo".

## D4 A global tempo that is not used is not named

- **Decided:** with Seq the assistant does not mention the global tempo, neither live nor in the overview. "The tempo of the project" in E2 is therefore the tempo the project runs at, `project.BPM`.
- **Instead of:** "the sequence plays at 130, the global tempo is 118".
- **Because:** the motivation of the intent uses "the tempo of the project" for the one tempo the assistant learns from the MPC today, which is `project.BPM`;
  so E2 applies when the selected sequence is set to another one than that. Its concern is that this "may not be what I hear", and an unused global tempo
  is heard by nobody. Every sample project has the same unused 118 in it: the hint would come for each song and mean nothing. The script cannot read it
  either (no such call found in the SDK). E2 could also be read as "the global tempo, used or not": the Ready report names this decision.

## D5 The overview follows the same rule

- **Decided:** the first line says whose tempo it is, if with Seq the sequences differ, or the global tempo overrides the selected one. Otherwise it stays as it
  is, also with Gbl when only a sequence that is not selected is set to another tempo. Tempo changes inside a sequence are not looked at.
- **Instead of:** only the live answer.
- **Because:** the overview is what the assistant reads first, and there the tempo stands behind the name of the project: E2 would fail in the place that matters most. The copy has all values, so here the cause is
  named. Tempos of other sequences are not added: with Seq their lines show them, with Gbl they do not sound (intent, "Not included"). The copy is not read
  for tempo changes: the intent is about the tempo of the sequence, not about its course.

## D6 What cannot be read is named as unknown

- **Decided:** each value on its own, never one in place of the other.
- **Because:** follows 009/D3. A value filled in would look like "they are the same", which is what E2 is about.

## D7 Compared as shown, with two decimals

- **Decided:** two tempos are the same if they are equal after rounding to two decimals.
- **Because:** the state shows two decimals already; otherwise the answer could say "130, not the 130".

## D8 The texts explain the difference once

- **Decided:** tool description, usage and glossary say that every sequence has its own tempo and that the global tempo or a tempo change can override it.
- **Because:** the answer itself stays short, and the assistant can explain it when asked.

## D9 While another sequence waits, the tempo that plays is that of the one that sounds

- **Decided:** what is said as playing is never the value of the waiting sequence. Which text this needs is settled after T3, before Ready.
- **Because:** if `currentSequence` is already the waiting one, the text of D3 would name a cause (global tempo or a tempo change) that is not the cause.
  Not measured, so no text is made up now.

## Found so far

From the follow-ups via 058 (user, 2026-12-30: a small spec of its own), looked up in the SDK 2026-12-25, not measured: `project.BPM`
is the tempo of the sequencer, `mpc.currentSequence.GetBPM()` that of the current sequence. The script reads only the first
(`src/mpc/mpcmate.lua`), `state` calls it "project tempo". Whether they differ is open since 009, Q1.

Update 2026-12-30: 006 had measured it in part, `project.BPM` is the tempo of the sequence as long as the global tempo is off; see "Research" in
[requirements.md](requirements.md).
