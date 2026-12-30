# 067 Tempo of the sequence

**Area:** both · **Version:** – · **Depends on:** – · **Design:** –

## Goal

The assistant names the tempo I hear, and says so when the selected sequence is set to another one.

## Research

On the laptop, 2026-12-30. The MPC was taken by the build of 048, so nothing was tried on it; the trials are planned below.

The MPC has two kinds of tempo. Every sequence has its own, and the project has one global tempo. The button Seq/Gbl next to the BPM field
says which of them plays; with Gbl the tempo of the sequence and of the scene is ignored (user guide 3.10.1, p. 38, 111, 174).

```mermaid
flowchart LR
  S["Selected sequence<br/>own tempo, e.g. 180"] -->|"Seq (default)"| H["What I hear"]
  G["Global tempo<br/>e.g. 118"] -->|Gbl| H
  H -.->|project.BPM| A["Assistant"]
  S -.->|"currentSequence.GetBPM(): new"| A
```

- **E1** Can be met. `mpc.project.BPM`, which the script reads today, is the tempo of the sequencer (SDK), and **with Seq it is that of the
  sequence** (measured in 006, 2026-12-12, one sequence, firmware 3.10.1.12; [reference](../../docs/lua-api/notes.json)). So the number is
  probably right already, only its name "project tempo" is wrong. Not measured: several sequences, and Gbl (T1, T2).
- **E2** Can probably be met. `mpc.currentSequence.GetBPM()` is the tempo of the current sequence (SDK; it answers on the MPC, 131 like
  `project.BPM`, [065](../065-e2e-screenshot/output-api.txt)). If it differs from `project.BPM`, the sequence does not play at its own tempo. Open whether it
  still gives the own tempo with Gbl (T2). The script cannot read the position of Seq/Gbl; the project file has it (`masterTempoEnabled`).
- **E3** Can be met. The command `state` only reads and also answers while the MPC plays (009/D1, D3). One more value is one more reading; about 20 readings
  and 256 slots took 9 to 13 ms (009). Not measured: whether the values are right while it plays (T3).
- **The overview** takes the tempo from the copy (`effectiveBpm`), but writes it behind the name of the project without saying whose it is. It does not
  read tempo changes inside a sequence.

### Trials on the MPC, planned

On a project of the test, never on a song; read only, except for making that project. Two sequences, 90 and 150 BPM, global tempo 120: no
two values are equal. Each trial reads `project.BPM`, `sequencer.GetBPM()` and `currentSequence.GetBPM()` and takes a picture of the BPM field.

| Trial | Question                                                                      | Expected                                                       | If not                                                                                     |
| ----- | ----------------------------------------------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| T1    | Seq: select one sequence, then the other. Do the values follow?               | all three 90, then all three 150                               | the value that follows is used; if none does, E1 goes back to the user                     |
| T2    | The same with Gbl                                                             | 120, 120 and 90, then 120, 120 and 150                         | if the last is 120 too, E2 works only in the overview: back to the user                    |
| T3    | T1 and T2 while it plays; and choose the other sequence while the first plays | as when it stands still; changes with the sequence that sounds | if a value belongs to the waiting sequence, the answer must not call it the one that plays |
| T4    | A tempo change inside the sequence (150, from bar 2 on 75), played            | not known                                                      | decides whether D3 has to name this case                                                   |
| T5    | Start a scene with a tempo of its own (100), with Seq and with Gbl            | Seq: 100; Gbl: 120 (user guide)                                | as T4                                                                                      |

T1 to T3 have to be answered before the spec is Ready. For the waiting sequence of T3, the tables then get a case with its criterion, or T3 shows that there
is none (D9). T4 and T5 do not hold it back: D3 is worded so that it is true either way.

## Open questions

- None for the user. T1 to T5 wait for the MPC.

## Requirements

Decisions, with reasons: [decisions.md](decisions.md).

**What is selected right now** (`get_current_state`, `mpc-mate state`, and the live line at the head of the overview)

| Case                                | Text                                                                                   |
| ----------------------------------- | -------------------------------------------------------------------------------------- |
| The sequence plays at its own tempo | `tempo 130.5 (selected sequence)`                                                      |
| It does not (D3)                    | `tempo 118, not the 180 set in the selected sequence (global tempo or a tempo change)` |
| Tempo of the sequence not read      | `tempo 118`, and under "Unknown": `tempo of the selected sequence`                     |
| Tempo that plays not read           | `tempo set in the selected sequence 180`, and under "Unknown": `tempo`                 |
| Neither read                        | under "Unknown": `tempo`                                                               |

"project tempo" is no longer said. The rest of the answer stays as it is, also the sentence that the selected sequence is not known while the MPC plays: its tempo is, its name
is not (009/D5).

**Overview**, from the copy (D5)

| Case                                                   | First line                                                                     |
| ------------------------------------------------------ | ------------------------------------------------------------------------------ |
| Seq, and the sequences differ                          | `Project Berlin-35 · 180 BPM (selected sequence) · …`                          |
| Gbl, and the selected sequence is set to another tempo | `Project Berlin-35 · 118 BPM (global tempo, selected sequence set to 180) · …` |
| Otherwise (D5)                                         | as today: `Project Berlin-35 · 180 BPM · …`                                    |

"Otherwise" is: with Seq all sequences have the same tempo; with Gbl the selected sequence is set to the global tempo itself, also if another one is set
to something else (it does not sound, D5). The lines of the sequences stay as they are.

**Non-goals**

- Changing a tempo, and the tempo of sequences that are not selected (intent).
- Saying why the tempos differ, in the live answer: the script cannot read Seq/Gbl (D3).
- Naming a global tempo that is not used (D4).
- The name or number of the selected sequence while the MPC plays (009/D5).
- Tempo changes inside a sequence, in the overview: it names the tempo of the sequence, not what sounds from the change on (D5).
- Tempo from outside (MIDI clock, Ableton Link) and the steps of the song mode: not tried, no claim is made.

## Acceptance criteria

"The project of the test" has the two sequences and the global tempo of the trials. "Says" means the answer of `mpc-mate state`.

- [ ] **AK1** With Seq, says `tempo 90 (selected sequence)`, and after selecting the other sequence `tempo 150 (selected sequence)` (E1; D1, D2) · e2e: select each by script, ask,
      compare the text.
- [ ] **AK2** The tempo said is the one that sounds (E1; D1) · e2e: a clip with a note on every beat is recorded with each sequence, with Seq and with Gbl; the time between the starts is 60 / tempo seconds, ± 5 %.
- [ ] **AK3** With Gbl, says `tempo 120, not the 90 set in the selected sequence (global tempo or a tempo change)`, for the other sequence with 150 (E2; D3) · e2e: tap Seq/Gbl, a picture shows Gbl, ask,
      compare the text.
- [ ] **AK4** With Gbl and a sequence that is set to the global tempo itself, says only `tempo 120 (selected sequence)` (E2; D2) · `npm test`: only the comparison of two numbers.
- [ ] **AK5** AK1 and AK3 give the same tempos while the MPC plays, and it goes on playing (E3; D1) · e2e: start, ask, `Playing` is still true.
- [ ] **AK6** Asking makes no copy and changes nothing (E3; D1) · e2e: number of undo steps and time of the saved project file are the same before and after; `npm test`: only the command `state` is sent.
- [ ] **AK7** If one of the two values is missing or no number, the texts of the table come, and the missing one is never replaced by the other (E1, E2; D6) · `npm test` with made-up lines: the MPC cannot
      be made to leave a value out.
- [ ] **AK8** 130 and 130.001 count as the same tempo, 130 and 130.01 do not (E2; D7) · `npm test`: calculation only.
- [ ] **AK9** The first line of the overview reads as in its table, in all three cases (E2; D5) · e2e: Seq and Gbl with the project of the test; `npm test`: the cases of "Otherwise", with the sample projects, among them Gbl with the selected sequence at the global tempo and another one at a different tempo.
- [ ] **AK10** The description of `get_current_state`, the usage, `docs/script.md` and the glossary (row "Tempo") name the tempo of the selected sequence and say what it means when the two differ; "project tempo" is no longer in
      them (E2; D8) · `npm test`: texts only.

## Outcome

_After the build: for each expectation the proof or "not verified", findings, deviations._
