# 056 Longer clips

**Area:** both · **Version:** v2 · **Depends on:** [048](../048-write-on-every-track-type/requirements.md) (same files, D6) · **Design:** [design.md](design.md)

## Goal

A lead that takes its time, with pauses between the phrases, fits into one clip.

## Expectations

From [intent.md](intent.md).

- **E1** The assistant writes a clip as long as I ask for.
- **E2** Only the MPC itself sets a limit. If I run into it, the assistant tells me.

## Research

On the laptop, 2026-12-30: code, SDK, manuals, sample projects. Then T1 and T2 on the MPC, the same day ([Device checks](#device-checks)).

- **E1** Yes, as far as known. The limit is only ours: 64 beats in the tool and in the script. The MPC holds longer clips: in Berlin-35 a loop ends at beat
  1820 (455 bars). A clip longer than its sequence plays to its loop end (same project: 16 bars in a sequence of 8,
  [file format, 7.1](../../docs/xpj-format.md)). A script sets such a length (T1). 512 notes
  and more do not arrive in time (T2); between 256 and 512 nothing was measured.
- **E2** Yes. T1 found no limit up to 40 000 beats. An error the MPC raises is reported today, with its reason, and the clip is removed again. That the MPC shortens a clip
  without an error was not seen; the script could not see it, the API has no function that reads the length of a clip.

## Open questions

- **Q1 Does the approval of the intent hold?** Yes, with E1 and E2 (user, 2026-12-30).
- **T1** and **T2** are answered, below.

## Device checks

In the test project, with a trial script, before the design. The clips are compared with a saved copy.

### T1 Which lengths does the MPC take? (E1, E2; D1, D4)

- _Trial:_ make clips of 64, 128, 512, 2000 and 40 000 beats (40 000 is 10 000 bars, more than five hours at 120 BPM) with one note in the first beat and one in the last. After each: error or not, clip end,
  loop end and notes in the copy.
- _Good, if_ all are as asked: there is no limit that matters in use.
- _If not:_ narrow down the longest length that is kept, and note whether the MPC raises an error or shortens in silence (D4).

**Result** (2026-12-30, MPC Live III, firmware 3.11.0.12, trial script [tools](tools/README.md), [raw output](device/output.txt)): **all five are as asked.**
No error; in the saved copy clip end and loop end are at 64, 128, 512, 2000 and 40 000 beats, both notes are there, loop is on. There is no limit that
matters in use. Not looked at: the screen and playback; lengths above 40 000 beats.

### T2 How many notes arrive in time? (E1; D3)

- _Trial:_ write 256, 512, 1024 and 2048 notes into a clip of 128 beats, ten times each, with the clip removed in between. Noted: time from request to answer, time inside
  the script, number of notes in the copy.
- _The limit becomes_ the largest of these numbers with which all ten answers came within 1 s, half of the 2 s the tool waits, and all notes are in the copy.
  If not even 512 does that, it stays at 256.
- _To watch:_ a write of 256 notes has twice got no answer in time ([BACKLOG.md](../../BACKLOG.md), "A write sometimes gets no answer in time"). Its cause is not
  part of this spec; if it shows up here, the times go there.

**Result** (same day and setup): **the limit stays at 256.** All notes were in the copy every time, but not even 256 notes came within 1 s. Times in ms:

| Notes | Writes | Request, bytes | Answer: min / median / max | In the script: min – max |
| ----- | ------ | -------------- | -------------------------- | ------------------------ |
| 16    | 3      | 538            | 321 / 330 / 336            | 275 – 282                |
| 64    | 3      | 1743           | 822 / 851 / 867            | 773 – 830                |
| 128   | 3      | 3349           | 1485 / 1658 / 1708         | 1431 – 1659              |
| 256   | 10     | 6562           | 1463 / 2991 / 3184         | 1407 – 3134              |
| 512   | 10     | 12 987         | 5991 / 6160 / 6270         | 5945 – 6221              |
| 1024  | 10     | 25 836         | 11 118 / 11 883 / 12 278   | 11 072 – 12 223          |
| 2048  | 10     | 49 487         | 21 381 / 22 492 / 22 939   | 21 337 – 22 891          |

- **The time is spent in the script,** about 12 ms per note; the way to the MPC and back takes about 50 ms.
- **The undo history was full** (512 steps) from the second write of 256 notes on. The first one, with about 30 steps used, took 1463 ms, the nine after it
  2858 to 3184 ms. That the full history makes writes slower is a guess from this one value, not tested. The limit does not depend on it: 1463 ms is above 1 s too.
- **The tool waits 5 s for a write,** not 2 s (`COMMAND_SECONDS` in `src/channel.ts`); T2 was planned with 2 s. With half of 5 s the result is the same: 256
  notes took up to 3.2 s.
- **A request of 1024 notes is above the 16 384 bytes** the tool sends (`MAX_REQUEST_BYTES`). The trial client had a higher limit.
- **Seen on the side, not part of this spec:** with a full history `take_back` fails (`refused failed reason=still-there`, twice, after a write of 2 notes):
  `NumCommands()` stays at 512, so the position before a write equals the one after it and `UndoToIndex` does nothing. By the code, not tried: the check
  "nothing happened since" compares the same two numbers and then cannot see other changes. It is [066](../066-take-back-full-history/intent.md); the times are
  in [BACKLOG.md](../../BACKLOG.md).

## Requirements

Decisions, with reasons: [decisions.md](decisions.md). Changes 008/D11 and the longest length of 035.

- A new clip is as long as given in whole beats, from 1 to 40 000, in `write_clip` and with `--beats` (D1). 40 000 is the longest length
  measured on the MPC (T1), checked in the tool and in the script.
- Clip end and loop end are both at that length, also if the notes end earlier or the sequence is shorter (D2).
- Every note still has to start and end inside the new clip.
- A longer clip is refused before anything is sent; the answer names 40 000 beats as the longest length tried on the MPC (E2; D4).
- If the MPC raises an error for the length, no clip is left behind and the answer says that the MPC is the reason (D4).
- The number of notes per write stays at 256 (D3, T2). More notes are refused as today, nothing is cut.
  As a clip is written in one request, it gets at most 256 notes. This limit is ours, not the MPC's: the Ready report says so.
- The protocol number of script and tool goes up by one (D5).
- The description of `write_clip`, the help of `--beats` and [usage](../../docs/usage.md) no longer say 64 beats. The description and usage no
  longer say that a write takes well under a second: with many notes it takes a few seconds (T2).

**Non-goals**

- Making clips longer that are already there (intent); that is [049](../049-change-notes-in-clips/requirements.md). Its limit of 64 beats becomes 40 000 too,
  changed in the spec that is built second.
- Other time signatures than 4/4 (intent).
- Taking the length from the sequence or from the notes (D2).
- Writing a part in several requests, or as a file, to get around the limit of notes (D3).
- Finding out why an answer is sometimes late.

## Acceptance criteria

`e2e` is the end-to-end test on the MPC, in the test project, compared by a saved copy. It does not read the length of a clip yet; that is added first.
It runs once, at the end of the build ([build.md](../../docs/process/build.md#end-to-end-test)); all `e2e` criteria are checked in that run.

- [ ] **AK1** A clip of 128 beats with a note in the first and one in the last beat: clip end and loop end are at 128 beats, both notes are there (E1; D1) · e2e.
- [ ] **AK2** A clip of 128 beats with notes only in the first 32, in a sequence that is shorter: clip end and loop end are at 128 beats (E1; D2) · e2e.
- [ ] **AK3** A clip of 40 000 beats, the longest of T1, is written as asked (E1; D1) · e2e, as AK1.
- [ ] **AK4** A length the MPC does not take: the answer names the MPC as the reason; the slot is empty and all other clips are as before (E2; D4) · `npm test` with a
      simulated MPC that raises an error, as the real one gives no occasion (T1).
- [ ] **AK5** A clip of 128 beats with 256 notes: all are in the copy and the answer came within 5 s (`COMMAND_SECONDS`) (E1; D3) · e2e, the time is in the report.
- [ ] **AK6** One note more than allowed is refused with the limit, the project is unchanged (E1; D3) · e2e.
- [ ] **AK7** 0 beats, 1.5 beats, 40 001 beats and a note that ends after beat 128 of a clip of 128 beats are refused, and nothing is sent; for 40 001 the
      answer names 40 000 (E1, E2; D1, D4) · `npm test`, calculation only. The script refuses 40 001 beats too · `npm test` with a simulated MPC.
- [ ] **AK8** No text for the assistant or the user names 64 beats as the longest clip or says that a write takes well under a second (E1; D1) · `npm test`
      for the tool description and the help; usage is read in the review.
- [ ] **AK9** A script and a tool of different protocol numbers: the answer says that the script is outdated, not that the request is malformed; nothing
      is written (E1; D5) · `npm test` with a simulated MPC. The end-to-end run uses the new script.

## Outcome

_After the build: for each expectation the proof or "not verified", findings, deviations._
