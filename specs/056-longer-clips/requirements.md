# 056 Longer clips with many notes

**Area:** both · **Version:** v2 · **Depends on:** [048](../048-write-on-every-track-type/requirements.md) (same files, D6) · **Design:**
[design.md](design.md)

## Goal

A long part, a lead with pauses or drums over many bars, fits into one clip.

The length is built on the branch `spec/056-longer-clips`; the setting for the number of notes, requests in parts and the longer wait come on top, and all are merged
and released together, before [066](../066-take-back-full-history/requirements.md) (D29).

## Expectations

From [intent.md](intent.md), approved by the user on 2027-01-02.

- **E1** The assistant writes a clip as long as I ask for.
- **E2** Only the MPC itself limits the length. The number of notes in one write has a limit that I set myself, 256 unless I raise it. If I run into either, the assistant tells me.
- **E3** Up to my limit, the assistant writes a clip with as many notes as I ask for: all of them, or none.
- **E4** A write with many notes takes a while, and the MPC cannot be used meanwhile. The assistant waits until it is done and does not report it as failed.

## Research

On the laptop, 2026-12-30 (length) and 2027-01-01 (many notes): code, API reference, and T1, T2, T5 below and T6 (the undo history).

- **E1** Yes, as far as known. The limit was only ours (64 beats); the MPC holds longer clips and a script sets such a length (T1).
- **E2** Yes. No limit of the length up to 40 000 beats (T1); up to 65 536 notes arrived in one clip (T5). The API cannot read the length of a clip.
- **E3** Yes, in parts. A message holds at most about 3.9 KB, our own limit (D38); collected from parts and written in one call, all notes arrived (T5, with a trial
  script; the parts of the real script are not built).
- **E4** Yes. The MPC is blocked during a long write, and the 5 s the tool waits today are too short above a few hundred notes (D28).
- **Undo** ([device/t6.md](device/t6.md)): every note a script creates is a step of its own, and the history holds 512 (T5).

## Open questions

None for the user. The client waits long enough (D33). **For the device, not blocking** ([design](design.md#testing)): the time of the check sum, and whether parts sent back to back arrive (AK33). **Not checked:** whether Claude Code shows progress messages of a call
it has moved to the background; other MCP clients. Neither blocks the design.

## Device checks

In the test project, with a trial script. The clips are compared with a saved copy. T3, T4, T7 and T8 belonged to the file way and to overdub and are dropped (D24);
their results stay in [device/](device/).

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

**Result** (same day and setup): **the limit stays at 256.** All notes were in the copy every time, but not even 256 notes came within 1 s (up to about 3 s).
Times and what else was seen: [device/t2.md](device/t2.md). That a full history makes writes slower does not hold in general ([066](../066-take-back-full-history/requirements.md)).
A take back that fails with a full history, seen on the side, is [066](../066-take-back-full-history/intent.md).

### T5 How many notes, and how long? (E2, E3)

**Result** (2027-01-01): all notes arrive up to 65 536, over SysEx in parts and by file; the MPC is blocked for the whole write. Numbers: [device/t5.md](device/t5.md).

### T9 Does the script load the whole request in one piece? (E3)

**Result** (2027-01-02): yes, up to 2.93 MB of text (65 536 notes), [decisions.md](decisions.md#t9-device-2027-01-02). There too: pieces do not always arrive as
sent (D36, D37).

## Requirements

Decisions, with reasons: [decisions.md](decisions.md). Changes 008/D11 (bars and number of notes) and the longest length of 035.

**Length** (built)

- A new clip is as long as given in whole beats, from 1 to 40 000, in `write_clip` and with `--beats` (D1), checked in the tool and in the script.
- Clip end and loop end are both at that length, also if the notes end earlier or the sequence is shorter (D2). Every note starts and ends inside a new clip.
- A longer clip is refused before anything is sent; the answer names 40 000 beats as the longest length tried on the MPC (E2; D4).
- If the MPC raises an error, no clip is left behind and the answer says that the MPC is the reason (D4).

**Number of notes** (E2, E3; D25, D26)

- The key `maxNotes` in `config.json`: a whole number from 1 to 65 536, default 256. Anything else is reported as a wrong configuration.
- More notes than that are refused before anything is sent; the answer names `maxNotes`, its value and the configuration file. With `copyOf` only the added notes count.
- The script refuses only more than 65 536 notes.

**Requests in parts** (E3; D27)

- A request whose message, frame included, is at most 3900 bytes goes in one message, as today. A larger one goes in parts of at most that size (D38).
- Each message of a write goes out on a newly opened port; the port stays taken for other programs the whole time (D39).
- The script writes only after it has all parts of one request, and then as for a request in one message: the same checks, clip, answer and taking back.
- As many parts as 65 536 notes need, about 800.
- A part missing before the last, out of place or of another request: nothing is written from it, and the script says so. If the last part does not arrive, nothing is written
  either, but the script cannot know that it is missing: the tool gets no answer in time and says so as today (D34). What was collected does not reach into a later request.

**Changed or lost bytes** (E3; D36, D37)

- Every message of a write, each part and a write in one message, carries a check sum. If it does not match, the script writes nothing and says so.
- After that answer, or after "a part is missing", the tool sends the whole request again by itself, 3 attempts for each form in which the notes are sent (048). After the third the answer says that the
  request arrived changed or incomplete and that nothing was changed. No answer in time is not sent again: the MPC may have written.

**Waiting** (E4; D28)

- Before every write the tool asks the script for a sign of life (`ping`), keeps the port and waits as for a small request (`answerSeconds`, at least 5 s). Without an
  answer nothing is sent, and the answer says that the script does not answer, or that the MPC may still be busy with an earlier write. A script of another protocol
  number is reported as outdated, and nothing is sent (D5, D35).
- The tool waits for the answer to a write `answerSeconds`, at least 5 s, plus 25 ms for each note.
- During a write the tool reports what happens as MCP progress notifications, if the client asks for them; without that nothing is sent and the write is as before (D31).
  - While a request goes in parts: which part of how many has been sent, for example "sent part 3 of 12". If the script refuses the type of the track and the tool sends
    the notes once more in the other form (048), or sends a damaged request again (D37), the parts are counted from 1 again; the progress value goes on rising.
  - After the last part (or the one message), every 5 s until the answer or the end of the waiting: that it waits for the MPC, the time passed since sending ended and
    the time expected, about 15 ms for each note, both marked as approximate. No share done and no part counted: the MPC reports nothing while it writes.

**A second command during a write** (E4; D32). "Long" is a write whose waiting time (above) is longer than a command waits for the port (`saveSeconds` plus 10):
with the defaults more than 2600 notes.

- No second command sends anything to the MPC while a write runs, and none ends it or changes its answer. All parts of a request are sent without giving up the lock on the port (D39).
- In the same server a write counts as running from the moment it waits for the port until its answer, not only once it is sent (D34).
- In the same MCP server:
  - `take_back_clip` during any write, and every command that needs the MPC during a long one, is refused at once. The answer says that a write of that many notes is
    running since about that time, that it has not failed, that this command did nothing, and to wait for its answer and not to write again.
  - `write_clip` and the reading tools during a write that is not long wait for their turn, as today.
  - A reading tool that can answer from a copy already read does so, also during a long write; where it names the current state, it says that a write is running.
- From the command line or a second session: they wait for the port as today. The answer that it is still in use adds that a large write
  may hold it for many minutes, that nothing was sent, and to try again later instead of writing again.
- `script remove --restart` takes the port before it removes or restarts anything, and keeps it until the restart is under way; while the port is in use it does
  neither. Only a port in use stops it: without a cable, or if the port cannot be opened for another reason, it works as today.

**Script and texts**

- The protocol number is 5, for the length and the parts together (D5, D29).
- The description of `write_clip`, the help of `write` and [usage](../../docs/usage.md) name no limit of 64 beats, name `maxNotes` and its default instead of a fixed
  limit of 256 notes, and say that a write with many notes takes seconds or longer and blocks the MPC. The description and usage do not promise that a write of several hundred notes can
  be taken back. [setup](../../docs/setup.md) and usage describe `maxNotes`,
  with the limits below.

**Limits, named in usage**

- The undo history of the MPC holds 512 steps and every note is one: a large write pushes the user's own steps out (D20).
- Until [066](../066-take-back-full-history/requirements.md) is built, `take_back_clip` may take back only a part of a write that filled the history, or nothing: the clip stays
  with some or all of its notes, the answer says that it is still there, and it is deleted by hand (D24, D29; read in the code, not tried).
- The MPC is blocked while it writes, about 3 to 15 ms per note.
- If the tool is ended during a write, or the answer does not come in time, the port is free although the MPC may still be writing: look at the matrix before the next
  command (D34).
- How long `take_back_clip` takes after a write of more than 256 notes is not measured; it waits as today.
- Claude Code gives up a call over stdio after 30 min without answer or progress, and after about 28 h in any case; the longest write tried takes about 17 min.
  A lower limit set by the user in the client can still end it; other MCP clients are not checked (D33).

**Non-goals**

- Making clips longer that are already there, and setting or deleting single notes: [049](../049-change-notes-in-clips/requirements.md). Its limit of 64 beats becomes
  40 000 too, changed in the spec that is built second.
- Other time signatures than 4/4 (intent). Several clips at once: [069](../069-several-clips-at-once/requirements.md).
- Taking the length from the sequence or from the notes (D2).
- A way over files, overdub (D24) and repeated bars (D30).
- A time target (D12), and finding out why an answer is sometimes late.

## Acceptance criteria

`e2e` is the end-to-end test on the MPC, in the test project, compared by a saved copy ([build.md](../../docs/process/build.md#end-to-end-test));
all `e2e` criteria are in its group "Long clips". Numbers that are missing belonged to the file way, overdub or repeated bars (D24, D30) and are not used again.

Length:

- [x] **AK1** A clip of 128 beats with a note in the first and one in the last beat: clip end and loop end are at 128 beats, both notes are there (E1; D1) · e2e.
- [x] **AK2** A clip of 128 beats with notes only in the first 32, in a sequence that is shorter: clip end and loop end are at 128 beats (E1; D2) · e2e.
- [x] **AK3** A clip of 40 000 beats is written as asked (E1; D1) · e2e, as AK1.
- [x] **AK4** A length the MPC does not take: the answer names the MPC as the reason; the slot is empty and all other clips are as before (E2; D4) · `npm test` with a
      simulated MPC that raises an error, as the real one gives no occasion (T1).
- [x] **AK5** A clip of 128 beats with 256 notes (over SysEx): all are in the copy and the answer came within 5 s (E1) · e2e, the time is in the report.
- [x] **AK6** One note more than `maxNotes`, with the default setting: refused, the answer names the key, 256 and the configuration file; the project is unchanged (E2; D25) · e2e.
- [x] **AK7** 0 beats, 1.5 beats, 40 001 beats and a note that ends after beat 128 of a clip of 128 beats are refused, and nothing is sent; for 40 001 the
      answer names 40 000 as the longest length tried on the MPC (E1, E2; D1, D4) · `npm test`. The script refuses 40 001 beats too · `npm test` with a simulated MPC.
- [x] **AK8** No text for the assistant or the user names 64 beats as the longest clip, 256 notes as a fixed limit, or says that every write takes well under a second;
      they name `maxNotes`; none promises that every write can be taken back (E1, E2) · `npm test` for the tool description and the help; usage, setup and the limits there are read in the review.
- [x] **AK9** A script and a tool of different protocol numbers: the answer says that the script is outdated, not that the request is malformed; nothing
      is written; the same for a request in parts: no part is sent (D5, D35) · `npm test` with a simulated MPC.

Number of notes:

- [x] **AK19** A request larger than one message arrives in parts and the script writes only after the last, also with 65 536 notes; with a part missing before the last, out
      of place or of another request nothing is written from it and the script says so; without the last part nothing is written and the answer is "no answer in time"; the next
      request is not affected (E3; D27, D34) · `npm test` with a simulated MPC.
- [x] **AK32** A write, in one message or in parts, with a byte changed or dropped, or a part missing before the last: the script writes nothing from it; the tool sends
      again and the notes are written once, as asked; damaged three times: the answer says so and that nothing was changed; no answer in time is not sent again.
      A message that leaves no readable id gets no answer, like a lost last part (AK19) (E3; D36, D37) · `npm test` with a simulated MPC. A wrong sum and a missing
      part, sent straight to the script: refused, no clip · e2e.
- [x] **AK20** With `maxNotes` above their number, notes whose request is larger than one message: all are in the copy, the answer is not "late" (E3, E4; D27, D28) ·
      e2e, the time is in the report.
- [x] **AK33** Many long writes arrive unchanged: 20 writes of 1024 notes in a row, each into a slot of its own, with notes that differ in start, length and velocity:
      every note is in the copy as sent (E3; D38) · e2e, the report names for each write the time until its answer and the number of attempts.
- [x] **AK25** `maxNotes`: as many notes as the setting are sent, one more is refused with nothing sent; with `copyOf` only the added notes count; 0, 1.5, 65 537 and a
      text are reported as a wrong configuration; the script refuses more than 65 536, the same number as in the tool (E2; D26) · `npm test`.
- [x] **AK26** The time the tool waits is that of D28: an answer that comes within it is taken, also later than 5 s (E4) · `npm test` with a simulated MPC.
- [x] **AK31** A script that does not answer and a write of any size, also one in parts: the answer comes after the wait of a small request, says that the script does
      not answer and that nothing was changed; no write and no part is sent (E4; D35) · `npm test` with a simulated MPC.
- [x] **AK27** A write in n parts whose answer comes late, with a client that asks for progress: "part 1 of n" to "part n of n" in order, then about every 5 s the time passed
      and the time expected (15 ms per note), with a value that only rises, nothing after the answer; with a client that does not ask, no notification and the same
      answer (E4; D31) · `npm test` with a simulated MPC. What Claude Code shows of it is not checked (D33).

A second command:

- [x] **AK28** While a long write runs in the MCP server: `write_clip`, `take_back_clip` and `get_current_state` are refused at once with the answer of D32, nothing
      of them is sent, and the write ends with the same answer as without them. `take_back_clip` is refused like this during a short write too; a second `write_clip`
      during a short one is carried out after it. The same while the long write still waits for the port. A reading tool with a copy that may be used again answers from
      it and, where it names the current state, says that a write is running (E4; D32, D34) · `npm test` with a simulated MPC.
- [x] **AK29** While another program holds the port longer than the wait: the command is refused with the added text, and the holder's write ends as without it
      (E4; D32) · `npm test` with a simulated MPC.
- [x] **AK30** `script remove --restart` while the port is in use: the script stays and the app is not restarted; without a cable, or with a port that cannot be opened for another reason, both happen as before (E4; D32) ·
      `npm test`.

## Outcome

_After the build: for each expectation the proof or "not verified", findings, deviations._

### The length

Build of 2027-01-01, script 4665679a; AI review in [review.md](review.md). `npm test`: 752 pass. On the MPC only the group "Long clips" ran (with "Install"): it passes.

- **E1** Met for the length: AK1 to AK3 and AK5 on the MPC, compared by the saved copy, AK1 also over `write_clip` as an MCP client. 256 notes into a clip of
  128 beats were answered after 433 ms.
- **E2** Met as far as it can be shown for the length: a longer clip is refused with the longest length tried (AK7, `npm test`); an error of the MPC leaves no clip
  and is named (AK4, simulated MPC only, as the real one gives no occasion).
- **Not verified:** how a clip of this length looks on the screen and plays; an error of the real MPC for a length.
- **After the review:** its five findings are fixed on the branch. The texts now say "256 notes: up to about 3" seconds. The script has changed since the run on
  the MPC, in a comment only, so its id is another.
- **Way back** ([design.md](design.md), not tried before): the tool of the branch installed the script of `develop` (89b6f55b); the reload was accepted and
  `ping` and `state` of `develop` answer again. It works.

### The number of notes

Build of 2027-01-02, script 342bd25a, protocol 5. `npm test`: 778 pass; typecheck, format and links green. On the MPC (2027-01-02) the whole end-to-end test ran
once: nine of ten groups passed, "Screen" failed (below). After the pause between messages (below) "Screen" and "Long clips" ran again and pass.

- **E2** Met: one note more than `maxNotes` is refused with the key, 256 and the file, on the MPC (AK6); the setting and the texts: AK8, AK25, `npm test`.
- **E3** Met up to what was run on the MPC: 600 notes in parts (AK20) and 20 writes of 1024 notes, every note compared with the saved copy (AK33), each at the
  first attempt; a wrong check sum and a missing part write nothing (AK32, e2e). Also 65 536 notes: `npm test` only (AK19).
- **E4** Met: waiting time, progress and second command: AK26 to AK31, `npm test`.
- **Times:** 256 notes into a clip of 128 beats 1175 ms, 600 notes 2285 ms, 1024 notes 3.1 to 7.3 s.
- **Check sum** ([design](design.md#testing), stage 1; pings and unfinished writes only, nothing written): one message of 3888 bytes took 50.6 ms with the sum
  and 48.2 ms without (median of 50; about 2 ms, close to the noise). 800 parts take 17 s to send, nearly all of it the pause, and the script keeps up.
- **Found by that measurement and fixed:** parts sent back to back are lost on the MPC. 100 and 200 parts arrived whole in most runs, 400 and 800 never; the
  script refused them and wrote nothing, but a write that large could not work. With 20 ms between two messages 15 of 15 sendings of 200 and 800 parts arrived;
  5 ms was too little (2 of 3). The test failed before the fix.
- **"Screen" failure:** not from 056 as far as it can be told. The group relies on what the MPC remembers of its screen: Main Mode had the tab "Arrangement"
  selected and Track Settings was scrolled down. With the track tab selected and the list at the top the group passes, its code being that of `develop`. The first
  failure (the menu did not open at the first tap) is the one already known ([BACKLOG](../../BACKLOG.md#the-first-tap-on-the-menu-button-sometimes-has-no-effect))
  and did not come again.
- **Pictures** of "Screen", looked at on 2027-01-02: the four strips are readable as Drums, DrmSynth, Lead and Lead 2: yes. The strip picture shows "Lead 2"
  alone: yes. Its fader is clearly lower than that of "Lead": yes.
- **Not verified:** a write of 65 536 notes by the real script on the MPC; a message changed on the way (cannot be provoked); what Claude Code shows of the
  progress (D33); usage and setup texts of AK8 were searched by the builder and are still to be read in the AI review.
- **Deviation:** the unit tests of stages 1 and 2 were not seen failing before the code; those of stages 3 and 4 and of the fix were.
- **After the reviews of the stages:** their fixes also rearranged `tools/e2e/groups.ts`; no group ran on the MPC after that.
