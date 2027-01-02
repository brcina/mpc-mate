# 056 Longer clips: decisions

**In force:** D1, D2, D4 to D8, D12 (as changed by D28), D18 (its parts only, D27), D20 (as changed by D24), D24 to D34.
D3 and D9 to D11, D13 to D17, D19 and D21 to D23 are replaced.

## Challenge

- **A spec of its own** (user, 2026-12-29): not part of 043 (messages) or 048 (track types), so that they can be worked on side by side.
- **Cheaper way?** Write several clips of 16 bars and play them one after the other. Clumsy, and not what the user wants.
- **If we do nothing?** Long parts have to be repeated or played in by hand (daily use, 2026-12-29).
- **Conflicts with something we decided?** Changes 008/D11 (1 to 16 bars). The 256 notes per write may become the next limit.
- **Many notes at once:** writing a part as a file could lift the limit of notes, see the input of [049](../049-change-notes-in-clips/requirements.md).

## Scope

Left to the assistant (user, 2026-12-30): keep it small, all notes of a part belong into one clip.

- **D1 The longest clip is 40 000 beats.** It replaces the limit of 64 beats, in the tool and in the script (changes 008/D11). Why: no technical reason for
  64 is known; 40 000 is the longest length measured (T1), more than five hours at 120 BPM. Enough and never reached in practice (user, 2026-12-30).
  Nothing above it is measured.
- **D2 The clip is as long as asked,** not as long as the sequence. Why: a clip of 2 bars shall loop in a sequence of 32; whoever wants the length of the sequence
  asks for it. The length is given, not counted from the notes: 32 bars with notes only in the first 8 are possible. Confirmed by the user, 2026-12-30: a free length is enough.
- **D3 The limit of notes per write stays for now.** It is raised only if a long clip on the MPC shows that more notes are needed and arrive in time. Why: writes
  of 256 notes already came close to the time for an answer ([BACKLOG.md](../../BACKLOG.md)).
  The measure is in T2 of [requirements.md](requirements.md#t2-how-many-notes-arrive-in-time-e1-d3).
  The user knows that 256 is our limit, not the MPC's; the spec for many notes as a pattern lifts it (user, 2027-01-01).
  Replaced by D9.
- **D4 A limit of the MPC is reported as the MPC's.** If it raises an error, the script removes the clip and the answer gives the reason, as for every failed write
  (008/D17). If it shortens the clip in silence, the tool refuses anything above the length measured in T1 before it writes. Why: the script cannot read the
  length of a clip, and a saved copy after every write was given up for speed (035/D4). Up to 40 000 beats T1 saw neither an error nor a shorter clip. The number in the tool
  is the measured length (D1), not a known limit of the MPC.
- **D5 The protocol number goes up by one.** Why: an installed older script refuses more than 64 beats as a malformed request; the user has to be told
  that the script is outdated instead (AI requirements review).
- **D6 Built after 048.** Why: 048 changes the same places and its branch already compares clip lengths in the end-to-end test; and once the script with the new
  protocol number (D5) is on the MPC, a branch with the old number no longer reaches it ([design.md](design.md#what-depends-on-other-specs)).
- **D7 What of the check of AK6 passes before the code.** One note more than allowed is refused already today (D3 keeps the limit, `npm test` covers it). In the
  clip of 128 beats of the end-to-end run the refusal is red before the code, because it names the limit of 64 beats, not that of 256 notes. That the project
  stays unchanged passes today: the criterion asks that something stays as it is.
- **D8 The first run of the end-to-end checks** (2027-01-01, script of the branch without code of the spec). Every check of "Long clips" runs, also after a
  failure. Red for the reason of the spec: the five writes (AK1, AK1 over `write_clip` as a client calls it, AK2, AK3, AK5), their five comparisons with the
  saved file, and the refusal of AK6. Passing today, and why:
  - the sequence of the test project is shorter than 128 beats: a condition of the test itself, without which AK2 proves nothing;
  - no clip in any other slot, and the project unchanged after the refusal of AK6: both ask that something stays as it is.

  Only measurable with the code: the time of AK5 (within 5 s), as no clip of 128 beats is written yet. Clip end, loop end and notes are compared then too;
  today the comparisons find no clip.

- **D9 Many notes belong to this spec** (user, 2027-01-01; replaces D3). [068](../068-many-notes-as-pattern/intent.md) was a spec of its own because its way is
  independent; merged, as a long clip that cannot be filled is half a function. What is built for the length stays, many notes come on top on the same branch,
  and both are merged and released together.
  **Replaced by D24.**
- **D10 Two ways, chosen by the number of notes** (user, 2027-01-01, from 068): up to a number that is set in `config.json` (start value 256) over SysEx as today,
  above it as a `.mpcpattern`: file over SSH, command to load over SysEx (as 049/D2, D3). Why: a note by SysEx takes time, and the number can be changed fast if a
  way is too slow. No own limit of notes, as long as a measurement shows nothing else. Open for the design: the script refuses more than 256 notes by itself.
  **Replaced by D24 and D25.**
- **D11 Repeated bars in `write_clip`** (user, 2027-01-01, from 068). Why: a way in the tool works with every MCP client, which a script in a skill would not.
  **Replaced by D30.**
- **D12 No time target for E4** (user, 2027-01-01, from 068): many notes at once comes first. The load is measured, as the time to wait for an answer depends on it.
  Measured in the research of 069: a load of 1024 notes about 0.1 s, of 4096 notes about 0.25 s; the transfer of the file is not measured.

## Requirements for many notes (assistant, 2027-01-01, the user has not seen them)

- **D13 A copy with added notes stays on SysEx** (proposed). Replaced by D19.
- **D14 Repeated bars are a field `repeats`:** source bars, first bar of each copy, and per entry `without` and `transpose`. _Because_ leaving out a voice and following a
  chord are the usual differences; anything else is a bar given in full, which needs no syntax of its own. Instead of repetition marks inside the note list.
  **Replaced by D30.**
- **D15 A request too large for one message goes as a file,** also if `fileAboveNotes` is higher. Replaced by D18: in parts the setting makes no write fail.
- **D16 The protocol number goes up once** (D5) for length, many notes and parts together. _Because_ they are merged together (D9). Which number it is depends on
  what is on `develop` then: 066 is built first (D21) and plans its own (066/D22).
  **Replaced by D29.**
- **D17 A load counts only if the number of events fits;** else the clip is removed, without a second try. _Because_ `Load` reports no error (069, device test), and one
  failed write leaves nothing behind (008/D17); 069/D2 retries for several clips only.
  **Replaced by D24.**

## Q1 and what follows (user, 2027-01-01)

- **D18 Too large for one message: in parts.** A SysEx request that does not fit goes in parts; the script collects all and writes only then. _Because_ the number of
  notes shall have no limit of ours (D9), and nothing half written stays.
  - **Without SSH** everything goes this way, also a large new clip or copy, instead of being refused. Assumed by the controlling session, told to the user, not
    contradicted; not decided by the user in words.
    **Changed by D24 and D27:** only the parts stay.
- **D19 A copy with more added notes than `fileAboveNotes` goes as a file,** like a new clip: save the project as a copy, read the events of the copied clip, load them
  with the new notes as a pattern. Changes D13 and 035/D4. _Because_ with very many added notes SysEx is too slow, and refusing them would be a limit of ours.
  The reading can be used again by 049.
  - Instead of: staying on SysEx and refusing what one request does not hold.
  - Price: a copy of the project before such a write (about 1 s and a window on the MPC, 035/D4).
  - Not checked: whether automation, ratchets and note modifiers arrive unchanged (T7, before the design).
    **Replaced by D24.**
- **D20 A large write over SysEx may cost the user their own undo history.** Accepted. _Because_ every note is a step of its own
  ([device/t6.md](device/t6.md)). T6 found one step for all notes while overdub is running; used above a number of notes (D23).
  **Changed by D24:** no overdub; the limit is named.
- **D21 066 before 056.** Taking back and cleaning up need deleting a clip (066), as the history may no longer hold the steps of a large write. Changes the order
  of 066/D8 (048, 056, 066).
  **Replaced by D29.**

## Names and overdub (user, 2027-01-01)

- **D22 The key of D10 is `fileAboveNotes`,** same meaning, default 256. _Because_ a name with "max" sounds like an abort, but it is only the number above which a
  write goes as a file.
  **Replaced by D24.**
- **D23 A large write over SysEx runs with overdub:** more notes than `overdubAboveNotes` (`config.json`, whole number from 0, default 256; 0 = always). Not for the
  file way. _Because_ the write is then one undo step ([device/t6.md](device/t6.md); overdub only, recording lost notes).
  - A setting, not a fixed behaviour: the user wants to try both ways.
  - Price: the MPC is heard playing during the write. Accepted.
  - Not checked (T8): playback already running, a track that is not armed, playing at the same time.
    **Replaced by D24.**

## Made smaller (2027-01-02)

- **D24 No file way and no overdub** (user, 2027-01-02). Many notes no longer need a second way: no `.mpcpattern` over SSH, no overdub, no `fileAboveNotes` and no
  `overdubAboveNotes`. Replaces D9, D10, D17, D19, D22 and D23 and what hangs on them; the trials T7 and T8 are obsolete, and with the file way T3 and T4. Their results stay in
  [device/](device/). The longer clips, built already, stay.
  - Price: a very large write takes long and blocks the MPC (about 6 ms per note at least, [device/t5.md](device/t5.md)). Without overdub every note is an undo step (D20):
    the history holds 512, a large write pushes the user's own steps out, and until [066](../066-take-back-full-history/intent.md) is built `take_back_clip` cannot take
    such a write back.
- **D25 The limit of notes is a setting** (user, 2027-01-02): in `config.json`, default 256, raised by the user, for example to 512. The name is `maxNotes`
  (assistant): unlike the threshold of D22 it does stop a write, so "max" says what it is.
- **D26 Rules of `maxNotes`** (assistant, 2027-01-02, the user has not seen them):
  - A whole number from 1 to 65 536, the most tried on the MPC ([device/t5.md](device/t5.md)). _Because_ above it nothing is known, and the time to wait would have no measure.
  - The notes given in the request count; those a `copyOf` brings with it do not.
  - The tool refuses above the setting before anything is sent and names the key, its value and the file, so that the assistant can tell the user how to raise it.
  - The script does not know the setting. It refuses only above 65 536, the same number as in the tool, kept equal by a test (as the longest length). _Instead of_ sending
    the setting with each request: a second place that can be wrong and protects nothing.
- **D27 A request that does not fit into one message goes in parts** (user, 2027-01-02, the part of D18 that stays): the script collects all parts and writes only then;
  if one is missing, nothing is written. _Because_ 512 notes do not fit: the tool sends at most 16 384 bytes, and 512 notes are about 12 000 bytes only with short
  velocities (127), about 20 700 with others and 25 300 in a clip of 40 000 beats (calculated with the encoding of `channel.ts`). The limit of 4096 bytes concerns the
  answers of the MPC only, not requests.
- **D28 The tool waits longer the more notes it sends** (assistant, 2027-01-02): the time it waits today (`answerSeconds`, at least 5 s) plus 25 ms for each note.
  _Because_ measured are about 12 ms per note for small writes ([device/t2.md](device/t2.md)), 6 ms for thousands and 15 ms on average for 65 536
  ([device/t5.md](device/t5.md)); a late answer reads as a failed write although the clip is written. No time target (D12).
- **D29 056 is merged before 066** (user, 2027-01-02). 056 takes protocol 5, which its branch has already, 066 takes 6. Replaces D21 and D16, changes
  [066/D25](../066-take-back-full-history/decisions.md). Price: D24.
- **D30 Repeated bars leave this spec** (user, 2027-01-02): E5, D11 and D14 become a line in [BACKLOG.md](../../BACKLOG.md).
- **D31 The tool reports progress during a write** (user, 2027-01-02: progress over MCP, the real state for parts, only time passed and expected while the MPC
  writes; details assistant, the user has not seen them). _Because_ a large write takes up to about 16 min ([device/t5.md](device/t5.md)) and without a message it cannot be
  told apart from a hanging one. Under E4; the wording of [intent.md](intent.md) stays.
  - "Part n of m" says what the tool has sent, not what the MPC has received. _Instead of_ an answer of the script to each part: D27 has none, and it would add
    messages to the protocol only for the display.
  - While the MPC writes it reports nothing, so no percentage and no total: a bar computed from time would look like a state of the MPC. The message says that the
    tool waits, not that the MPC writes: the two cannot be told apart.
  - Expected: 15 ms per note, the average of the largest write (993 s for 65 536). _Instead of_ the 25 ms of D28, which is the limit with a reserve. Smaller writes
    were faster (4096 notes: 28 s, expected 61 s): the time is then named too long, which does no harm.
  - Every 5 s: writes of a few hundred notes are done before the first message.
  - Whether the client waits that long and shows the messages: D33.
- **D32 A second command during a write** (user, 2027-01-02: it must be settled; details assistant). Decided by the user on 2027-01-02: that `script remove --restart`
  takes the port first belongs to this spec, and for the command line and a second session "port in use" after 70 s is enough. _Because_ Claude Code moves a
  call to the background after 2 min and goes on, so it can call further tools.
  - Today (read in the code): each command holds the USB MIDI port for its whole exchange (`withPort`). A second one, in the same server or from another program,
    sends nothing and waits `saveSeconds` plus 10, then says that "another program, or another command" uses the port. So the write is not harmed. But the answer
    comes after 70 s and does not speak of a write; a `take_back_clip` or a `write_clip` whose turn comes in time runs right after the write, without its caller
    having seen the result; and `script remove --restart` uses no port and restarts the app in the middle of a write.
  - In the same server a long write is answered at once. The measure is the waiting time of D28 against the wait for the port: above it a turn is not sure, and no
    new number is needed. Every write that Claude Code moves to the background is far above it. `take_back_clip` is refused during any write: it would take back a
    write whose result the caller does not know.
  - _Rejected:_ refusing every second command at once: several `write_clip` calls at the same time work today, with short writes. _Rejected:_ a longer wait for the
    port: the second call would hang for many minutes and then run at a time nobody expects. _Rejected:_ a marker file that tells other programs that a write runs:
    a second thing beside the port that stays behind after a crash; the port already protects the write, only the text is less exact.
- **D33 No trial of 17 min** (user, 2027-01-02, from <https://code.claude.com/docs/en/mcp>): over stdio Claude Code gives up only after 30 min without progress
  (progress starts the time again), and after about 28 h in any case. A write of 17 min fits, also without progress. Checked by the assistant on the page, as a
  summary and not word for word: 30 min, 28 h, the move to the background after 2 min; that progress starts the time again is there only implied. Open: whether
  progress of a call in the background is seen. Not checked: other MCP clients.
- **D34 What the requirements review closed** (assistant, 2027-01-02, the user has not seen it; read in the code, not tried):
  - **An older script must recognise a part as a command it does not know.** (The ping of D35 now finds an older script first.) _Because_ it drops a message of an unknown kind in silence: the tool would then wait the
    long time of D28 and say that the clip may have been written, instead of "outdated" (D5). How a part looks is left to the design.
  - **A missing last part shows only as no answer.** _Because_ the script acts only when a message arrives. _Instead of_ a timer in the script that gives up: more
    code on the MPC for a case in which nothing is written anyway.
  - **A write counts as running while it waits for the port.** _Because_ a `take_back_clip` called in that time would queue behind it and run right after it, which D32
    rules out, and every other command would wait 70 s behind a long write.
  - **A write whose tool has ended is not protected.** The port is free then and the MPC may still write. Named as a limit; a marker file is rejected in D32.
- **D35 A ping before every write** (assistant, 2027-01-02, finding W1 of the spec review; the user has not seen it). _Because_ D28 also makes the tool wait long if
  nobody answers (script not loaded, MPC app not running, older than version 4): 20 s for 600 notes, 27 min for 65 536, with progress "waiting for the MPC", every
  other command refused as "it has not failed", and at the end "may have been written" although nothing arrived. The ping is the command `takeCopy` already sends
  before a save; it costs one short exchange (not measured), and it also finds a script of protocol 4 before any part goes out.
  - Every write, not only a large one: one way, no second threshold, and a small write to a silent script also says "nothing was changed" instead of "may have been
    written". _Instead of_ only in parts or above 256 notes (the review).
  - It waits `answerSeconds`, at least 5 s, as a write does today: a shorter wait could stop a write that succeeds today.
  - A script that stops answering between the ping and the last part still runs into the long wait. Accepted: nothing short of an answer to the write itself could
    tell, and that is the next line.
  - _Rejected:_ the script answers the first part: covers only requests in parts, not 256 to about 500 notes in one message, and is one more kind of answer.
    _Rejected:_ the script confirms every write before it carries it out: whether the MPC sends that message before the write blocks it is not known and would need a
    device trial. _Rejected:_ a shorter wait: it is the reason for D28.

## T9 (device, 2027-01-02)

[T9](requirements.md#t9-does-the-script-load-the-whole-request-in-one-piece-e3): **yes, one `load` reads the whole request.** MPC Live III, firmware 3.11.0.12,
project `mpc-mate-test`, trial script [t9.ts](tools/probe/t9.ts); only loaded, nothing written into the song. The text of a `write` with 65 536 notes, sent in
pieces and put together:

| Notes                                                        |    Text | Pieces | `load` | Running the chunk |
| ------------------------------------------------------------ | ------: | -----: | -----: | ----------------: |
| as T5 (512 beats, one velocity)                              | 2.54 MB |    159 |  0.1 s |          < 0.05 s |
| 40 000 beats, every velocity, no two starts or lengths alike | 2.93 MB |    183 |  0.1 s |          < 0.05 s |

The times are differences of journal stamps. The design stays: the text is cut, not the notes.

**Found on the way, not part of T9** (decided in D36 and D37): pieces sent back to back do not always arrive as sent. A message can be lost, and single bytes can be
changed or dropped, with the length of the text unchanged or one or two bytes short.

- Sent as the tool would send (port held open, 16 000 bytes of text per piece), 12 runs, about 2000 pieces: a message lost in 1 run (no pause, 2 of 159), bytes
  changed in 2 runs (pause 50 ms and 10 ms, one piece each). A pause of 10 or 50 ms did not prevent changed bytes.
- In 5 earlier runs with one `amidi` call per piece it happened in every run.
- A changed digit loads without an error and gives a wrong note, start or velocity. A lost piece can load too, with fewer notes (seen once: 65 126).
- The design of [D27](#made-smaller-2027-01-02) finds a lost piece by its number `k`, but **not changed bytes**; the trial script finds them with a check sum, which
  it compares before the load. The time for it in the script is not measured.
- Not known: whether the computer, the cable or the MPC does it, and whether a request in one message (today's writes) is hit too. T5 counted the notes, it did
  not compare them.

## Changed bytes (design, 2027-01-02)

- **D36 Every message of a write carries a check sum** (assistant, 2027-01-02, from T9; the user has not seen the details). The script compares it before it reads
  the message; on a difference nothing is written. It holds for each part and for a write in one message. _Because_ a changed digit loads without an error and
  writes a wrong note (E3), and one message is as large as one part and goes the same way: that today's writes are hit is not shown, but nothing says they are not,
  and a pause between the messages did not protect. One way for both, as with D35.
  - The sum is a Lua comment at the end of the request text, with the id once more: `--sum <id> <sum>`. _Because_ the script must check before `load` (a changed
    byte can stop the load, and then nothing is answered and the tool waits the long time of D28) and needs the id to answer; a script of protocol 4 ignores a comment.
  - A `write` or `part` without a sum is refused: a damaged last line must not switch the check off. With another protocol number it is "outdated" (AK9).
  - If the id of the line and the id in the text differ, the script answers both: otherwise a damaged id line ends in "no answer in time" (AK32).
  - A changed byte in the `cmd` of a part would else read as "outdated" (D34).
  - `(sum * 31 + byte) % 2147483647`, as in the trial of T9, which found the changed pieces with it. It is no protection against intent, none is needed.
  - Only writes: the other commands carry no notes. Whether a changed byte in one of them does harm is not checked.
  - _Rejected:_ only on parts: leaves the most common write unprotected. _Rejected:_ one sum over the whole text after putting the parts together: finds nothing in a
    write of one message and says so only after the last part. _Rejected:_ a CRC: more code on the MPC for errors the simple sum finds too.
- **D37 The tool sends a damaged or incomplete write again by itself** (assistant, 2027-01-02, the user has not seen it): 3 attempts for each send of 048, each with a new id;
  only after the script has answered that the message was damaged or a part missing. _Because_ then it is known that nothing was written from that attempt. The
  tool still has the request; an error would make the assistant produce all notes again, thousands of tokens for a few hundred notes.
  - From T9, 4 of about 2000 pieces lost or changed (a small sample): a write of 2 parts fails about 1 time in 250, one of 200 parts about 1 time in 3, and 1 in 30
    after 3 attempts. Sending again costs a few seconds; the MPC has not started to write.
  - No answer is never sent again: the MPC may have written (a lost single message or last part).
  - A new id, so that an answer still on its way from the attempt before (each later part of it is answered "part out of place") is not taken for the new one.
  - _Rejected:_ sending only the damaged part again: the script would have to answer every part (D31 rejected that). _Rejected:_ without limit: a broken cable
    would never end.

## T10 Are today's writes hit too? (device, 2027-01-02)

**Yes. A write in one message arrives changed too.** MPC Live III, firmware 3.11.0.12, project `mpc-mate-test`, script 4 on the MPC, trial script
[mpct10.lua](tools/probe/mpct10.lua) next to it, sender [t10.ts](tools/probe/t10.ts): the request text of a write, sent with `openPort` and `request` of
`develop` (port opened, one message, answer, port closed). The script compares a check sum and reads the text with one `load`; nothing is written into the song.

| Messages (notes, bytes as sent)      |   Sent | Changed | Lost |
| ------------------------------------ | -----: | ------: | ---: |
| write of 96 notes, 3.9 KB            | 20 000 |       0 |    0 |
| write of 256 notes, 10.3 KB          |   5000 |       4 |    0 |
| 400 notes, 16.0 KB                   |   3000 |       5 |    0 |
| control: 16.0 KB, no wait in between |   3000 |       2 |   66 |

- **What changes:** in all 9 single messages 1 or 2 bytes are replaced, the length stays the same. In the control one changed message had 1 byte replaced,
  the other was 3 KB short and mixed up.
- **Where:** never before byte 5000. 7 of the 9 at byte 8970 or 13 070 (both 776 to 782 modulo 4096), the others at 5227 and 14 358. That points to a buffer
  on the way (guess, not checked).
- **What today's script would do:** if the text no longer loads (2 of the 9, both writes of 256 notes), it stays silent, the tool reports no answer, nothing is
  written. If it loads (7 of 9), the script writes what arrived, as far as its own checks allow it, and reports success. Seen: a length 743 read as 9643 and
  841 as 7841; a velocity cut to `0.18,48031496062992`, which passes the checks as a length of 48 000 000 000 000 pulses (in a message of 400 notes, the same
  can happen with 256); velocities moved by up to 0.5 of 127; `766.` for `766 ` (no effect). In the 4 changed writes of 256 notes: 2 not loaded, 1 velocity
  moved inaudibly, 1 without effect.
- **How often:** about 1 in 1250 writes of 256 notes (4 events, a rough figure). So [D36](#changed-bytes-design-2027-01-02) is needed for the write in one
  message too.
- **For the design (proposal, not decided):** small messages. 79 MB in messages of 3.9 KB came through without an error, where the rate of the 10 and 16 KB
  messages gives about 7. Parts of about 4 KB instead of 16 000 bytes may avoid the errors rather than only find them; D36 stays as the safety net. Measured
  only with a wait for the answer between messages, not with parts sent back to back.
- The control lost 2 in 100 messages. It is not the design: this script answers every message and checks it while the next ones arrive. Still, D37's estimate
  of how often a write of many parts fails rests on the smaller rate of T9 and may be too good.
- Not known: whether the computer, the cable or the MPC changes the bytes. One computer, one cable, one MPC, one evening.

## T11 Is it the speed or the ring? (device, 2027-01-02)

**The ring. With the next chunk of at most 4096 bytes written only after `DRAIN`, none of 10 000 messages arrived changed, without any extra pause.**
MPC Live III, firmware 3.11.0.12, project `mpc-mate-test`, kernel 7.0.0-44 on the computer, script [mpct10.lua](tools/probe/mpct10.lua) (removed after),
sender [t11.ts](tools/probe/t11.ts) and [t11.py](tools/probe/t11.py), evaluation [t11diff.py](tools/probe/t11diff.py). The message of T10 `max` (400 notes,
16.0 KB, check sum), the port opened for each message, the next one only after the answer. One run, the six ways taking turns in blocks of 500.
Nothing was written into the song.

| Way of sending (chunk : pause)         | Sent | Changed | Send, median | Until the answer, median |
| -------------------------------------- | ---: | ------: | -----------: | -----------------------: |
| `free` (all at once, as today)         | 2500 |      11 |       2.6 ms |                    49 ms |
| 4096 : 0 (only `DRAIN`)                | 2500 |       0 |       2.9 ms |                    49 ms |
| 4096 : 5 ms                            | 2500 |       0 |        18 ms |                    49 ms |
| 1024 : 0                               | 2500 |       0 |       3.9 ms |                    49 ms |
| 1024 : 5 ms                            | 2500 |       0 |        80 ms |                    99 ms |
| 8192 : 0 (control, larger than a ring) | 2500 |      10 |       3.0 ms |                    49 ms |

"Send" is the time from the first `write` to the return of the last one, for chunks of the last `DRAIN`; for `free` the bytes are not yet all gone then, so
compare the last column. A `DRAIN` takes about 0.6 ms per 4096 bytes.

- **Prediction 1, braked is free of errors: holds.** 0 of 10 000. At the rate of `free` (0.44 %) about 44 were to be expected; 95 % upper bound of the braked
  rate: 0.03 % (3 in 10 000). Each braked way alone (0 of 2500) had about 11 to expect.
- **Prediction 2, a changed byte at `p` is the one sent at `p - 4096`: holds.** All 55 changed bytes of the run (43 `free` in 10 messages, 12 `8192:0` in 10
  messages), and the 7 of the broken-off first attempt (6 `free` messages). `p` counted from `F0` = 0.
- **Places:** `p` from 4864 to 5499 or from 8973 to 13 084; modulo 4096 mostly 768 to 796 (others 1057, 1082, 1403). For `8192:0` only in the second ring of a
  chunk (4874 to 5499, 13 071 to 13 084), as predicted.
- **Not only 1 or 2 bytes** (as T10 says): 2 messages had 14 and 18 changed bytes within 19.
- **Not explained:** one `free` message arrived 4096 bytes short, exactly one ring, missing from just after its start; the rest was as sent. The stale byte does
  not explain lost bytes. Also only without the brake. The check sum of D36 finds it.
- **So speed is not the cause:** 4096 : 0 has no pause, is answered as fast as `free` and had no error.

Limits: one computer, cable and MPC, one evening, no load on the computer. One message at a time with a wait for its answer and a newly opened port; parts
sent back to back and a port kept open were not tried (there the ring does not start empty at `p` = 0). The brake is an ioctl, which Node does not have; the
way over `/proc/asound/.../midi<m>` (`Avail`) was not tried, nor `amidi`. The kernel source of Ubuntu was not compared. The received bytes are those the
script logs after decoding.

## Small messages (user, 2027-01-02, after T10 and T11)

- **D38 No message is larger than about 3.9 KB, frame included, and each goes out on a newly opened port** (user). It stays below the ring of 4096 bytes in which
  T11 found the changed bytes; 3.9 KB is what T10 sent 20 000 times without an error. It replaces the 16 384 bytes of D27 and "port kept". The check sum (D36)
  and sending again (D37) stay. **No new trials**: the end-to-end run checks it.
  - _Instead of_ `DRAIN` after each 4096 bytes (T11): an ioctl, Node has none without native code. _Instead of_ only finding the errors (D36, D37): with 16 KB a
    write of many parts fails too often.
  - About four times as many parts: about 800 instead of 200 for 65 536 notes (from the text sizes of T9, not measured). A write of 256 notes goes in 3 parts.
- **D39 Only the sending side is opened anew** (assistant, 2027-01-02, the user has not seen it; read in the code, not tried). The tool holds the input of the
  port open and opens the output before each message and closes it after. _Because_ the port is the lock between programs (D32): with the whole port closed
  between two parts, another program could take it in the gap and send in the middle of a write. The held input keeps the lock, as the owner check asks for both
  sides, and no answer is lost.
  - Closing the output empties the computer's buffer first: `close_substream` → `snd_rawmidi_drain_output` waits until the ALSA buffer is empty (up to 10 s), then
    `snd_usbmidi_output_drain` waits up to 50 ms for the USB transfers. Read in `sound/core/rawmidi.c` and `sound/usb/midi.c` of the upstream kernel 7.0, not in
    Ubuntu's. Each new open has an empty buffer of its own.
  - **Assumed:** ALSA gives an input and an output opened one by one both the first port, as the sources say (`assign_substream` picks each side by itself).
  - **Assumed:** parts sent back to back arrive. Closing the port empties only the computer's side; the MPC does not say it has taken a part. T11 and T10 sent with
    a wait for the answer, and in the control without one messages of 16 KB were lost. If the end-to-end run shows damaged or lost parts: a pause between parts,
    or an answer to each part (rejected in D31).

## Build (2027-01-02)

- **The end-to-end check of AK33 was changed by the builder** (assistant). It counts the attempts by the texts handed to the port and saw only single texts, but
  a write in parts hands over a list: a written clip would have failed with "no attempt seen". It now looks into lists too; what it expects is unchanged. The
  report also names the attempts of AK5 and AK20, as the design asks.
- **The test script forgets the undo history before it loads the test project again** (assistant). After "Long clips" the MPC asked about unsaved changes
  although the test project had just been saved, and the run ended there: no group had run after it before. With `mpc.commandManager.Reset()` before the save it
  goes on (one run without, one with). _Assumed:_ with more than the 512 steps of the history the MPC keeps the project marked as unsaved. Seen with the
  script's `Save` to another file only; whether the user's own save on the MPC clears the mark after a large write is not checked.
- **A pause of 20 ms between the messages of a request** (assistant, build). Sent back to back, messages are lost on the MPC: of 800 parts (about 65 536 notes)
  never all arrived; the script refused them and wrote nothing. With 5 ms 2 of 3 sendings arrived whole, with 20 ms 15 of 15. _Because_ a lost part is found and
  nothing is written, a pause is enough and needs no answer to each part; it costs 16 s at 800 parts, in a write of about 15 minutes. Not measured: where the
  messages are lost, and whether the pause is enough on another computer. Nothing between 5 and 20 ms was tried.
