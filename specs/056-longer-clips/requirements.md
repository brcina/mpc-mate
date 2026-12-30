# 056 Longer clips

**Area:** both · **Version:** v2 · **Depends on:** – · **Design:** –

## Goal

A lead that takes its time, with pauses between the phrases, fits into one clip.

## Expectations

The result of [intent.md](intent.md), taken apart. The intent itself has no numbers yet, see Q1.

- **E1** The assistant writes a clip as long as I ask for.
- **E2** Only the MPC itself sets a limit. If I run into it, the assistant tells me.

## Research

On the laptop, 2026-12-30: code, SDK, manuals, sample projects. Nothing was run on the MPC.

- **E1** Yes, as far as known. The limit is only ours: 64 beats in the tool and in the script. The MPC holds longer clips: in Berlin-35 a loop ends at beat
  1820 (455 bars). A clip longer than its sequence plays to its loop end (same project: 16 bars in a sequence of 8,
  [file format, 7.1](../../docs/xpj-format.md)). Not tried: setting such a length by script (T1), and how many notes arrive in time (T2).
- **E2** Open, depends on T1. Neither the SDK nor the User Guide 3.10 names a longest clip. An error the MPC raises is reported today, with its reason, and the
  clip is removed again. If it shortens the clip without an error, the script cannot see it: the API has no function that reads the length of a clip. Then D4
  applies, so E2 can be met either way.

## Open questions

- **Q1 Does the approval of the intent hold?** (user) It is from 2026-12-29 and has no numbered expectations. By the rule in
  [spec.md](../../docs/process/spec.md#approving-the-intent) such an intent goes back to the user before the spec goes on. E1 and E2 above are the proposal.
- **T1** and **T2**, below.

## Device checks

In the test project, with a trial script, before the design. The clips are compared with a saved copy.

### T1 Which lengths does the MPC take? (E1, E2; D1, D4)

- _Trial:_ make clips of 64, 128, 512, 2000 and 40 000 beats (40 000 is 10 000 bars, more than five hours at 120 BPM) with one note in the first beat and one in the last. After each: error or not, clip end,
  loop end and notes in the copy.
- _Good, if_ all are as asked: there is no limit that matters in use.
- _If not:_ narrow down the longest length that is kept, and note whether the MPC raises an error or shortens in silence (D4).

### T2 How many notes arrive in time? (E1; D3)

- _Trial:_ write 256, 512, 1024 and 2048 notes into a clip of 128 beats, ten times each, with the clip removed in between. Noted: time from request to answer, time inside
  the script, number of notes in the copy.
- _The limit becomes_ the largest of these numbers with which all ten answers came within 1 s, half of the 2 s the tool waits, and all notes are in the copy.
  If not even 512 does that, it stays at 256.
- _To watch:_ a write of 256 notes has twice got no answer in time ([BACKLOG.md](../../BACKLOG.md), "A write sometimes gets no answer in time"). Its cause is not
  part of this spec; if it shows up here, the times go there.

## Requirements

Decisions, with reasons: [decisions.md](decisions.md). Changes 008/D11 and the longest length of 035.

- A new clip is as long as given in whole beats, from 1 beat, without an upper limit of ours, in `write_clip` and with `--beats` (D1).
- Clip end and loop end are both at that length, also if the notes end earlier or the sequence is shorter (D2).
- Every note still has to start and end inside the new clip.
- If the MPC does not take the length, no clip is left behind and the answer says that the MPC is the reason (D4). If T1 finds a limit, it names the longest length:

  ```text
  Not written: the MPC takes clips of at most <n> beats, asked for were <m>.
  ```

- The number of notes per write keeps a limit, 256 or the result of T2 (D3). More notes are refused as today, nothing is cut.
- The description of `write_clip`, the help of `--beats` and [usage](../../docs/usage.md) no longer say 64 beats.

**Non-goals**

- Making clips longer that are already there (intent); that is [049](../049-change-notes-in-clips/requirements.md). Its limit of 64 beats follows the result of T1,
  changed in the spec that is built second.
- Other time signatures than 4/4 (intent).
- Taking the length from the sequence or from the notes (D2).
- Writing a part in several requests, or as a file, to get around the limit of notes (D3).
- Finding out why an answer is sometimes late.

## Acceptance criteria

`e2e` is the end-to-end test on the MPC, in the test project, compared by a saved copy. It does not read the length of a clip yet; that is added first.

- [ ] **AK1** A clip of 128 beats with a note in the first and one in the last beat: clip end and loop end are at 128 beats, both notes are there (E1; D1) · e2e.
- [ ] **AK2** A clip of 128 beats with notes only in the first 32, in a sequence that is shorter: clip end and loop end are at 128 beats (E1; D2) · e2e.
- [ ] **AK3** The longest length of T1 is written as asked (E1; D1) · e2e, as AK1.
- [ ] **AK4** A length the MPC does not take: the answer names the MPC as the reason, and the longest length if known; the slot is empty and all other clips are as before (E2; D4) ·
      e2e if T1 finds a limit; otherwise `npm test` with a simulated MPC that raises an error, as the real one gives no occasion.
- [ ] **AK5** A clip of 128 beats with as many notes as allowed: all are in the copy and the answer came in time (E1; D3) · e2e, the time is in the report.
- [ ] **AK6** One note more than allowed is refused with the limit, the project is unchanged (E1; D3) · e2e.
- [ ] **AK7** 0 beats, 1.5 beats and a note that ends after beat 128 of a clip of 128 beats are refused, and nothing is sent (E1; D1) · `npm test`, calculation only.
- [ ] **AK8** No text for the assistant or the user names 64 beats as the longest clip (E1; D1) · `npm test` for the tool description and the help; usage is read in the review.

## Outcome

_After the build: for each expectation the proof or "not verified", findings, deviations._
