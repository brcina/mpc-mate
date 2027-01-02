# 056 Design

How [requirements.md](requirements.md) is built. **Status:** ready 2027-01-02, changed the same day after T9 (D36, D37). The length (D1 to D8) is built on the branch `spec/056-longer-clips`; the rest (D24 to D37) is to
be built on top of it.

## Chosen way

A write stays one request that the script checks and carries out in one call. Six things are added around it, none changes it: a setting the tool checks before
anything is sent, a ping before the write, a request cut into parts when it does not fit into one message, a check sum on every message of a write, a longer wait with progress, and a note in the MCP server that a write is running.

```mermaid
flowchart TD
  ask["write_clip or --beats"] --> max{"Tool: at most maxNotes,<br/>1 to 40 000 beats?"}
  max -- no --> refused["Refused, nothing sent"]
  max -- yes --> run{"MCP server: a long write<br/>is running?"}
  run -- yes --> busy["Refused at once:<br/>wait for its answer"]
  run -- no --> ping{"ping answered,<br/>protocol 5?"}
  ping -- no --> refused
  ping -- yes --> fit{"Message at most<br/>3900 bytes?"}
  fit -- yes --> one["One message, as before"]
  fit -- no --> parts["Parts 1 to n, same id,<br/>output opened anew for each"]
  one --> sum{"Script: check sum<br/>of each message right?"}
  parts --> sum
  sum -- "no, or part missing" --> miss["Answer: damaged or parts,<br/>nothing written"]
  miss -- "under 3 attempts" --> fit
  miss -- "third time" --> failed["Error: nothing written"]
  sum -- "yes, all there" --> check["Script: same checks and write<br/>as today, up to 65 536 notes"]
  check --> wait["Tool waits max(answerSeconds, 5 s)<br/>+ 25 ms per note, reports progress"]

  classDef ai fill:#3b82f6,stroke:#1e3a8a,color:#fff
  classDef device fill:#22c55e,stroke:#14532d,color:#000
  classDef side fill:#9ca3af,stroke:#374151,color:#000
  class ask,run,max,ping,fit,one,parts,wait ai
  class sum,check device
  class busy,refused,miss,failed side
```

**Why this way is clean:**

- The parts are only a transport: the script puts the text of the request together again and hands it to the same `handle` as a request in one message. There is no
  second way to write.
- The ping is there already and answers from every script that speaks MIDI, with its number: a silent or older script costs one short wait, not the long one (D35).
- A part is an ordinary request with a command of its own (`part`). All parts carry the id of the request, and the script answers only when it is done or something is
  wrong. The tool reads between the parts and stops at the first answer.
- The check sum sits on the message, not on the parts: one check for both ways, before anything is read. A refusal for damage means nothing was written, so sending
  again is safe (D36, D37).
- Small messages on a newly opened output keep each one clear of the ring of 4096 bytes in which bytes were changed (T11; D38).
- The port stays the lock between programs, held by its input (D39). The note in the server only makes the answer quicker and exact; if it were wrong, the port would still protect the write.
- The length: the limit was only a number of ours, so it is changed where it is checked. The protocol number and the removal of the clip after a failed call are used as
  they are.

**Considered:**

- An answer of the script to every part: a second kind of message only for the display, and about 200 more of them (D27, D31).
- Cutting the notes instead of the text, each part a request of its own with some notes: the script would have to put requests together and check that they agree.
- Check sum only per part, or over the whole text; an error instead of sending again (D36, D37).
- Instead of the ping: an answer of the script to the first part, or to every write before it is carried out (D35).
- The running write kept in the port layer for every command, or a marker file for other programs: the first would also hold back short writes that wait their turn
  today, the second stays behind after a crash (D32).
- The tool sends `maxNotes` to the script: a second place that can be wrong and protects nothing (D26).
- Length: no longest length at all (above 40 000 beats nothing is measured, D4); the protocol stays at 4 and "malformed" is read as "outdated" (D5).

## Modules

What is to be done on top of the branch.

| File                           | Change                                                                                                                                                                                               |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/config.ts`                | key `maxNotes` (default 256, whole number 1 to `MAX_NOTES` = 65 536, else wrong configuration); `MAX_NOTES` moves here                                                                               |
| `src/write.ts`                 | `checkShape(input, maxNotes)`; refusal `tooMany`; `writeClip` pings first, takes a progress callback and announces itself; `takeBackClip` asks first; `conclude` knows `refused parts` and `damaged` |
| `src/errors.ts`, `messages.ts` | refusal `tooMany`, error `writing`; the added sentence for `portBusy`; `requestTooLarge` drops "Write fewer notes at once"                                                                           |
| `src/writing.ts` (new)         | which write runs in this process, and the refusals that follow from it                                                                                                                               |
| `src/channel.ts`               | `withPort` refuses during a long write; `writeSeconds`; cuts a large request into parts; adds the check sum; up to 3 attempts                                                                        |
| `src/midi.ts`                  | `Port.request` takes one text or several, stops at the first answer, says after each what was sent; input held, output opened anew per message; 3900 bytes                                           |
| `src/state.ts`                 | `stateForOverview`: during a long write the state is "a write is running" instead of an error                                                                                                        |
| `src/mcp.ts`                   | `write_clip` passes progress notifications on; its description: `maxNotes` and 256, takes seconds or longer, blocks the MPC, taking back not promised for several hundred notes                      |
| `src/cli.ts`                   | `script remove --restart` takes the port first and keeps it; help of `write` names `maxNotes`                                                                                                        |
| `src/mpc/mpcmate.lua`          | `MAX_NOTES` 65 536 (comment: D26); command `part`; check sum before `load`                                                                                                                           |
| `docs/`, `README.md`           | `usage.md` and `setup.md`: `maxNotes` and the limits of the requirements; `script.md`: protocol 5 everywhere, parts, sum; `architecture.md`                                                          |
| `tools/e2e/`                   | group "Long clips": a config of its own, AK20; report                                                                                                                                                |

`assistant-interface.md` is generated (`npm run docs`). ADR 0012 stays as a record of its day; no new ADR, the parts and the sum are described in `docs/script.md`.

## Interfaces and data

### Number of notes (D25, D26)

`checkShape` gets the limit from the config; with `copyOf` it counts only the notes of the request, which are all it has. Above `maxNotes`, before the port is opened:

`Not written: 300 notes, at most 256 in one write. The limit is "maxNotes" (256) in <path of config.json>; it can be raised up to 65536. Nothing on the MPC was changed.`

The script checks `#r.notes <= 65536`; a test keeps its number equal to `MAX_NOTES`.

### Ping before a write (D35)

In the `withPort` of the write, before the first send, once also with the second send of 048: `ping(port, config)` with `max(answerSeconds, 5)` s. No answer: refusal
`state`, "script does not answer", with one sentence more for a write: `If a large write was just sent, the MPC may still be writing it: wait.` A `pong` with another
number than `PROTOCOL`: "script is outdated".

### Check sum (D36, D37)

The text of a `write` or `part` message ends with a line of its own: `--sum <id> <sum>`, the sum `(sum * 31 + byte) % 2147483647`, from 0, over every byte of the
text before that line, its line break included (before percent encoding; `luaValue` leaves only ASCII). The text put together from the parts has no such line: its pieces are checked.

- `parse_request` cuts the line off and compares before `load`. A difference: nothing is loaded, what was collected is dropped, `answer <id> refused damaged` with
  the id of the line. The id at the start of the text is read without `load`; if it is another one, the answer goes out for both, as either may be the damaged one.
- A `write` or `part` without the line is answered `refused damaged` too, but `refused outdated` if the protocol number in its text is another one (AK9).
- A message that is lost, or damaged so that no id can be read, gets no answer, as today.
- `sendCommand`: on `refused damaged` or `refused parts` the whole request goes again with a new id, in the same `withPort`, without a new ping; 3 attempts for each
  send of 048. Parts are counted from 1 again. No answer in time is never sent again.
- After the third attempt: `Not written: the request arrived changed or incomplete in 3 attempts. Nothing on the MPC was changed. Fewer notes in one write are
less exposed.`

### Parts (D27, D34)

`return { id = "<id of the request>", cmd = "part", protocol = 5, k = 3, n = 12, data = "<piece of the request text>" }`

- Cut only if the whole message (frame, encoded text, line of the sum) is longer than `MAX_REQUEST_BYTES`, which goes from 16 384 for the text
  to 3900 for the whole message and holds for every request (D38). The cutter counts what each character costs after `luaValue` and `encodeRequest` (a `"` or `\` of
  a name costs more than one byte), so that every part fits with its sum.
- The script keeps `{ id, n, pieces }`. `k = 1` starts anew; another id, `n` or a `k` that is not the next one drops everything and answers `refused parts`. Any other
  command and `OnUnload` drop it too. Before the last part there is no answer. With the last, the text is read by `parse_request`'s loader, must be a `write` with the
  same id, and goes to `handle`.
- The tool sends the parts in one `withPort`, each on a newly opened output (below). Each part has 5 s to go out; between two parts it pauses for 20 ms, in which it reads the port (without the pause the MPC lost parts: 400 and more sent back to back never arrived whole, with 20 ms 15 of 15 sendings of 200 and 800 parts did; [requirements](requirements.md)). The waiting time
  starts after the last part. A part that does not go out counts as `late`, as for one message today.
- A write that is sent again, for another track type (048) or after damage (D37), is cut again.

### A new output for each message (D38, D39)

- `openPort` opens the input and the output of the device one by one; the owner check stays as it is, for both.
- `send`: close the output, which returns when the computer has sent what it held, open it anew, write the message. One way for every message, also the ping and
  the reading commands, so that no output ever carries more than one. The input stays open from `openPort` to `close`: it holds the lock and takes the answers.
- After the open, the owner of output 0 must be this process. Else (another program holds it for a moment while it tries for the port) the output is closed and
  opened again every few ms, until the deadline of the send; then it counts as `late`.
- `closeSync` blocks the event loop while the buffer empties, a few ms for a message of 3900 bytes (not measured).
- **Assumed, not tried** (D39): both sides opened one by one are the first port; parts arrive although nothing waits for the MPC. The end-to-end run
  (AK33) shows it. Measured since: parts back to back do not all arrive, so there is a pause of 20 ms between two (above).

### Waiting and progress (D28, D31)

- `writeSeconds(config, notes) = max(answerSeconds, 5) + 0.025 * notes`, notes being those of the request. A take-back waits as today.
- `writeClip(deps, input, report?)`; `mcp.ts` passes `report` only if the call has `_meta.progressToken`, and sends `notifications/progress` with a counter as
  `progress` (rising over all sends, of 048 and after damage), no `total`, and the text as `message`. A failed notification is ignored.
- Texts: `sent part 3 of 12` (only if there are parts); then every 5 s after the last part or the one message:
  `waiting for the MPC: about 35 s passed, about 61 s expected` (expected: 15 ms per note, at least 1 s). The timer is cleared with the answer, the end of the wait or an error.

### A second command during a write (D32, D34)

`writing.ts`, keyed by `deps.midi`, so one server has one list:

- `announce(open, notes, now)` returns the function that removes the entry. A write is long if `writeSeconds` is more than `saveSeconds + 10`.
- `writeClip`: after the checks of the input, refused if a long write is announced; then it announces itself **before** it waits for the port, and removes itself after the
  answer or the error. It opens the port without the check of `withPort`.
- `withPort` (all reading commands): refused if a long write is announced. `takeBackClip`: refused if any write is announced.
- `stateForOverview` turns the refusal into `Current state not available: a write of 65536 notes is running since about 14:05; it has not failed.` A reading tool with a
  copy that may be used again opens no port otherwise and answers as usual; one that needs a new copy is refused.
- The refusal: `Not done: a write of 65536 notes is running since about 14:05. It has not failed, and this command did nothing. Wait for its answer; do not write again.`
- `portBusy` adds: `A large write may hold it for many minutes; nothing was sent. Try again later instead of writing again.`
- `script remove --restart`: `deps.midi` first, before anything is removed. Only `portBusy` ends the command there; any other failure to open is ignored and it goes on
  as today. The port is closed after the restart command has returned.

## Testing

`npm test`, failing first, with the made-up MPC:

| Criterion | Test                                                                                                                                                                                                                                                                                                       |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AK19      | `mpcmate_test.lua` with the real encoder: parts up to 65 536 notes, written only after the last; part missing, out of place, of another id; without the last nothing is written and the next request works. `midi.test.ts`, `channel.test.ts`: every part fits, `none` without an answer                   |
| AK32      | `mpcmate_test.lua`: a changed and a dropped byte in data, `cmd`, sum and either id (answered for both); `write` and `part` without a line, also of another protocol. `write.test.ts`: second attempt written with a new id, a stale answer ignored, after 3 attempts the text, no answer is not sent again |
| AK9       | a script of protocol 4 answers the ping `pong 4`: "script is outdated", no part sent                                                                                                                                                                                                                       |
| AK31      | `write.test.ts`: no answer to the ping; one message and parts                                                                                                                                                                                                                                              |
| AK25      | `config.test.ts`, `write.test.ts` (nothing sent; `copyOf`), `mpcmate_test.lua` 65 537; `mpcmate.test.ts`: same number in tool and script                                                                                                                                                                   |
| AK26      | the port gets `writeSeconds` as the time to wait; one case with a real port and timers of `node:test`: an answer after more than 5 s is taken                                                                                                                                                              |
| AK27      | `mcp.test.ts` over the in-memory transport, timers of `node:test`: order and values, with and without `progressToken`                                                                                                                                                                                      |
| AK29, D39 | `midi.test.ts`: a made-up device: a new output before each message, the input never closed before `close`; an output that is not the first is opened again                                                                                                                                                 |
| AK28      | `mcp.test.ts`: a made-up MPC that holds the answer back; every tool of the server, long and short write, while it still waits for the port                                                                                                                                                                 |
| AK29      | `midi.test.ts` / `write.test.ts`: the port held, the text; with the real `openPort` and a made-up device, as for AK28                                                                                                                                                                                      |
| AK30      | `cli.test.ts`: port busy, no cable, port unreadable                                                                                                                                                                                                                                                        |
| AK8       | `mcp.test.ts`, help of `write`: `maxNotes` and 256 are named                                                                                                                                                                                                                                               |

`fakeMidi` in `test/helpers.ts` answers `ping`, takes several texts, puts their `data` together, may answer later (a promise) and lets a second caller wait for the
port as `takeTurn` does: today each one gets it at once, and AK28 needs the order.

**End-to-end**, group "Long clips". The group uses a configuration of its own (a copy of the user's without `maxNotes`), so that AK6 does not depend on the user.

| Slot            | Clip                                                                                                                             | Criterion |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------- | --------- |
| Lead, 1 to 4    | as built: 128 and 40 000 beats, over the function and over `write_clip`                                                          | AK1 to 3  |
| Lead 2, scene 1 | 256 notes, at most 5 s                                                                                                           | AK5       |
| Lead 2, scene 2 | 257 notes with the default: refused, names `maxNotes`, 256 and the file; project unchanged                                       | AK6       |
| Lead 2, scene 3 | `maxNotes` 1024: 600 notes with velocity 100 (more than one message); time in the report                                         | AK20      |
| Lead 2, scene 4 | straight to the script: a write with a wrong sum; parts 1 and 3 of 3. No clip                                                    | AK32      |
| 20 free slots   | `maxNotes` 1024: 20 writes of 1024 notes in a row, one save at the end, every note compared; per write the time and the attempts | AK33      |

No check with 65 536 notes (user, 2027-01-02): T5 ([device/t5.md](device/t5.md)) showed on the MPC that they arrive, and `npm test` covers the parts of the
real script (AK19).

**To be measured on the MPC** (neither changes the way):

- Stage 1: the time of the check sum in the script, for one message of 3900 bytes and for about 800 parts.
- Stage 2: the end-to-end report names the number of attempts of AK5, AK20 and AK33 and the time of each write of AK33, which shows whether small messages on a new output
  arrive unchanged. An attempt beyond the first is no failure of the check, but is reported.

**Not verified:** 65 536 notes written by the real script on the MPC (T5 did it with a trial script); a message lost or changed on the way (it cannot be provoked,
the end-to-end checks send it so); what D39 assumes; the way back from the MPC: T9 measured only towards it, and a damaged `written …` reads as "script is outdated … Nothing on the
MPC was changed" although the clip is written (as today; read in the code); what Claude Code shows of the progress (D33); whether the SSH calls of a reading tool are
slower while the MPC writes.

## The protocol goes to 5

Length and parts share the number (D29). No released script has 5 yet; one built from the branch before stage 1 has no `part` and answers it as "outdated",
and it ignores the sum of a write in one message.

An installed script of protocol 4 refuses **every** command of the new tool except `ping`. The answer is "script is outdated" with the command to install it. As the reload
is refused too, `script install` copies the files and then says to switch Unverified Controller Scripts off and on once, or to use `--restart`.

**The end-to-end run** needs a script of protocol 5 on the MPC before it starts, because it takes its safety copy before it installs. Once before the run, the tool of
`main` (protocol 4) installs the script of the branch:

```sh
npm run build-script                                              # in the worktree of 056
node src/cli.ts script install <worktree>/build/mpcmate.lua       # in the checkout of main, before 056 is merged
```

**The way back**, as long as 056 is not merged (tried on 2027-01-01): the tool of the branch installs the script of `develop`.

```sh
npm run build-script                                              # in develop
node src/cli.ts script install <develop>/build/mpcmate.lua        # in the worktree of 056
```

## What depends on other specs

- **[066](../066-take-back-full-history/requirements.md)** comes after (D29) and takes protocol 6. It changes the take-back, which here only gets the refusal during a
  write; it rebases on `sendCommand` and the script. Its design notes an id per request before sending: D37 gives each attempt a new one.
- **[049](../049-change-notes-in-clips/requirements.md)** takes over 40 000 beats, and `maxNotes` with the parts, the check sum and sending again, if it is built after this one.
- **[069](../069-several-clips-at-once/requirements.md)**: a request of several clips goes in parts the same way, with the check sum and sending again, if its design sends it as one request. It still builds on
  the file way and the repeated bars of 056, which are gone (D24, D30): settled before its design.

## Stages

The length is built (AK1 to AK5, AK7). The checks of AK6, AK20 and AK32 are on the branch already, so their tests in `test/e2e.test.ts` (12) and
`test/e2e-interface.test.ts` (4) stay red until stage 2; everything else is green after each stage.

| Stage | What                                                                   | Criteria                         | Proven by                      |
| ----- | ---------------------------------------------------------------------- | -------------------------------- | ------------------------------ |
| 1     | Parts, new output, sum, waiting time (ping, `midi`, `channel`, script) | AK9, AK19, AK26, AK31, AK32      | `npm test`                     |
| 2     | `maxNotes`, texts and docs, end-to-end group                           | AK6, AK8, AK20, AK25, AK32, AK33 | `npm test`, group "Long clips" |
| 3     | Progress                                                               | AK27                             | `npm test`                     |
| 4     | Second command (`writing.ts`, `portBusy`, `script remove --restart`)   | AK28, AK29, AK30                 | `npm test`                     |

Until stage 2 the limit stays at 256, so no stage leaves a write that does not fit.
