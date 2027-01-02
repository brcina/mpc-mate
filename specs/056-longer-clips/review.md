# 056 Longer clips: AI review

What a second AI found in the code. The kinds are explained in "Findings of the AI review" in `docs/process/build.md`.

| Date       | Model | Reviewed                                                                                   | Important | Small | Dropped | Missed |
| ---------- | ----- | ------------------------------------------------------------------------------------------ | --------- | ----- | ------- | ------ |
| 2027-01-01 | Opus  | the whole spec, branch at `cab2f46`, compared to `develop`                                 | 0         | 5     | 5       | 0      |
| 2027-01-02 | Opus  | stage 1: `edcd91a`, `87916b2` (AK9, AK19, AK26, AK31, AK32)                                | 0         | 8     | 4       | 0      |
| 2027-01-02 | Opus  | stage 2: `42dfff8`, `72359b6`, e2e `4885c02`, `91a8e47` (AK6, AK8, AK20, AK25, AK32, AK33) | 0         | 6     | 4       | 0      |
| 2027-01-02 | Opus  | stage 3: `bcbfa6e` (AK27)                                                                  | 0         | 5     | 5       | 0      |
| 2027-01-02 | Opus  | stage 4: `10f2800` (AK28, AK29, AK30)                                                      | 0         | 4     | 5       | 0      |

`npm test` (752), type check, format and links are green. Nothing was run on the MPC. Gaps in the tests were tried in a copy: the code was broken
on purpose and the tests run again.

The code does what the spec asks and is built as the design chose: the numbers are changed where they are checked, there is no second way for
long clips, and the e2e client passes its transport as a parameter. Every expectation has an end-to-end check, except the error of the real MPC (E2, AK4), as agreed.

**Stage 1:** the code does what the five criteria ask and is built as the design chose. The tests of this stage were never seen red, so the code was broken on purpose in a
copy, one place at a time, 43 places: 34 turn a test red, among them the core of every criterion. The other 9 leave all of `npm test` (776) green: six are the
gaps 6 to 9 below, three are under "Dropped".
Nothing was run on the MPC.

**Stage 2:** the code does what the six criteria ask and is built as the design chose: the limit is checked in `checkShape` before the port is opened, and the script only
knows 65 536. The texts of usage and setup were read for AK8: they name `maxNotes`, no old limit, and promise no taking back of a large write. The tests of this stage were
never seen red, so the code was broken on purpose in copies, 26 places: 20 turn a test red, among them the core of AK25 and AK8. The other 6 stay green: two are
the gaps 16 and 17 below, four concern only the end-to-end test and are under "Dropped". AK6, AK20, AK32 and AK33 have end-to-end checks that fail if the expectation is not
met (read, not tried). Nothing was run on the MPC.

**Stage 3:** the code does what AK27 asks and is built as the design chose: the port says which part has gone, `exchange` holds the timer and clears it in every case, and
`mcp.ts` sends something only if the client asks. The code was broken on purpose in copies, 13 places: 7 turn a test red, among them the order of the parts, the 5 s, the
15 ms per note, the rising value and the silence after the answer. The other 6 leave all of `npm test` (778) green: they are the gaps 20 to 23 below. Nothing was run on the MPC.

**Stage 4:** the code does what the three criteria ask and is built as the design chose: a write is announced before it waits for the port, `withPort` refuses while a long
one runs, and `script remove --restart` opens the port before it removes anything. The code was broken on purpose in copies, 20 places: 13 turn a test red, among them
each refusal, the end of the announcement, both texts and the order of port and removal. The other 7 leave all of `npm test` (776 pass, 2 skipped) green: they are the gaps 25 to
27 below. Nothing was run on the MPC.

## Important

None.

### Stage 1

None.

### Stage 2

None.

### Stage 3

None.

### Stage 4

None.

## Small

Fixed on the branch (`2484849`).

1. **The time for 256 notes has a lower end that does not hold.** `write_clip` (`src/mcp.ts:170`) and `docs/usage.md:111` say "256 notes: 1.5 to 3" seconds. Measured
   were 0.4 s (this build, one run), 1.2 and 1.5 s (065), 1.4 to 2.2 s (066) and 1.5 to 3.2 s (T2). The upper end is right and is what matters to somebody who waits; one fast run is no reason to
   promise less. Proposal: `(256 notes: up to about 3)`, in both places and in "Texts" of `design.md`, then `npm run docs`.
2. **`docs/script.md` still shows protocol 4 in two places,** lines 49 and 56 (`script 4 ready <id>`); only line 26 was changed. Proposal: 5.
3. **No test notices if the answer no longer names the MPC as the reason (AK4).** The Lua test shows that the script sends the error along. That the tool turns it into "The MPC says: …"
   (`src/messages.ts:100`) is not tested: with that text removed, all of `npm test` stays green. The behaviour itself is right. Proposal: one test in `test/write.test.ts` with an
   answer `refused failed rolled-back reason=…` to a write of 128 beats, which expects "The MPC says" and the reason.
4. **Two comments call the limit of 256 notes "a guess until the time of a write is measured",** `src/write.ts:42` and `src/mpc/mpcmate.lua:16`. T2 has measured it.
   Proposal: name 056/D3 and T2 instead. The comment in the script changes its build id, nothing else.
5. **An exception in the test of AK8 has no effect.** `1 to 64 ?\b(?!characters)` in `test/write.test.ts:814` is meant to let "1 to 64 characters" pass, but matches it too (tried). No text
   has these words today, so the test is right. Proposal: only `1 to 64\b`.

### Stage 1

Fixed on the branch (2027-01-02).

6. **No test notices if the wait for a write in parts is not that of AK26.** Without the line that starts the wait after the last part (`request` in `src/midi.ts`), an answer
   8 s after the last part is lost and the write is reported as late (tried; the code itself takes it). The test of AK26 sends one message only. The 5 s each part
   has to go out are not tested either. Proposal: the same test with two parts, and one with an output that takes nothing.
7. **No test sends a part whose line of the sum is damaged (AK32).** With the check removed for parts, such a part is accepted and the clip is written (tried; the code
   itself answers `refused damaged`). Only a whole write is tested that way. Proposal: one more case in `test/lua/mpcmate_test.lua`.
8. **No test for a write refused as `parts` three times (AK32).** Only `damaged` is tested to the end; without the case `parts` in `conclude` (`src/write.ts`) the answer would
   call the script outdated. Proposal: run that test for both reasons.
9. **No test has an input and an output with different owners.** They are opened one by one now, so one can be ours and the other not; each half of the owner check in `openFirst`
   can be removed unnoticed. Proposal: two cases in `test/midi.test.ts`, each refused as busy.
10. **ADR 0012 still says "protocol 4" and "at most 16384 bytes" for a request.** It is 5, and 3900 bytes for a message, with larger writes in parts. Proposal: correct the sentence.
11. **The design does not know the pause of 20 ms.** "Parts" says the tool only gives up the event loop between two parts, and "A new output for each message" still assumes that parts
    back to back arrive; the MPC lost some. Proposal: name the pause and the measurement in both places.
12. **The comment of `writeClip` says "one request" and "Nothing is repeated".** A damaged write is sent again, up to 3 times. Proposal: say that only a request without an answer is
    not repeated.
13. **The comment of `fakeMidi` in `test/helpers.ts` now stands above `lineSum`,** as the new functions were put between the two. Proposal: move it back.

### Stage 2

Fixed on the branch (2027-01-02).

14. **Three texts still promise that the last write can be taken back (AK8).** The description of `take_back_clip` and the instructions of the server (`src/mcp.ts`) and the
    help of `take-back` (`src/cli.ts`) name only one condition, that nothing else happened since. The exception for several hundred notes is in `write_clip` and usage only, and the test of AK8 does
    not look at these three. Proposal: add "after a write of several hundred notes it may take back only a part or nothing" to the description, a short form to the other two, and
    check them in the test; then `npm run docs`.
15. **"About 6 ms per note at least" does not hold.** `docs/usage.md` says so, from T5. The end-to-end run of this build took 1175 ms for 256 notes, 2285 ms for 600 and 3.1 to
    7.3 s for 1024: 3 to 7 ms per note. Proposal: "about 3 to 15 ms per note" in usage and in "Limits" of `requirements.md` (15 ms is the average of 65 536 notes).
16. **No test notices if `maxNotes` does not apply to a copy (AK25).** With the limit skipped for `copyOf`, all tests stay green (tried): the test sends only as many
    notes as allowed. The code is right. Proposal: in the same test one note more, refused as `tooMany`.
17. **No test notices if the help of `write` no longer says that many notes block the MPC.** Tried; only the description of `write_clip` is checked for it. Proposal: the same line for
    the help.
18. **The comment of `longClips` in `tools/e2e/groups.ts` now stands above `withSum`,** as the functions for AK32 were put between the two. Proposal: move it back.
19. **The group "Long clips" leaves its temporary folders behind when it ends early.** If the MPC no longer answers, `attempt` throws and the `rmSync` at the end is not
    reached (read, not tried). Each folder holds a copy of the user's configuration. Proposal: `try … finally`.

### Stage 3

Fixed on the branch (2027-01-02); 24 after the user agreed to the changed message.

20. **No test has a write in one message with progress (AK27, D31).** Two changes stay green (tried): "sent part 1 of 1" is reported although there are no parts, or nothing at all is
    reported while the tool waits. The code is right. Proposal: the same test with one note, which expects no part and the message after 5 s.
21. **No test notices if the reports go on after a wait without answer or after an error.** Tried for both; the test only ends with an answer. The code stops in both cases. If it did not,
    the client would be told "waiting for the MPC" without end. Proposal: two cases in `test/progress.test.ts`, one with `none` and one with `throws`, and no notification afterwards.
22. **No test notices if a notification that cannot be sent is no longer ignored.** With the `catch` in `src/mcp.ts` removed, all tests stay green (tried), but Node ends a process on such an
    error by default, so the server could stop in the middle of a write. Proposal: a test whose transport refuses `notifications/progress` and which expects the usual answer.
23. **No test uses the number 0 as `progressToken`.** The protocol allows numbers; with `!token` instead of `=== undefined` a client with 0 would get nothing and no test notices (tried). The
    code is right. Proposal: use 0 in the test of finding 20.
24. **Up to 33 notes the message says "about 0 s expected".** 15 ms per note are rounded to whole seconds (`waiting` in `src/channel.ts`), so a small write that hangs reports "about 5 s
    passed, about 0 s expected" (calculated, not seen in use). Proposal: at least 1 s.

### Stage 4

Fixed on the branch (2027-01-02).

25. **No test has a reading tool that needs a new copy during a long write (AK28).** If `takeCopy` skips the check, all tests stay green (tried), and `get_overview`, `get_sequence` and
    `get_material` would wait 70 s for the port instead of being refused at once. The code is right. The design asks for every tool of the server; the tests call only the two writing
    ones and the state. Proposal: the three reading tools during a long write, without a copy (refused) and with a young one (answered).
26. **No test holds the border between a short and a long write (AK28).** The tests use 256 and 3000 notes. A border at 256 notes, one from 30 s on, and a fixed 2600 that
    ignores `saveSeconds` all stay green (tried). The code is right. Proposal: 2600 and 2601 notes with the defaults, and one case with another `saveSeconds`.
27. **No test notices if `script remove --restart` gives the port back before the restart (AK30).** Then a write could start and be cut off. Also unnoticed: no wait for the port
    instead of 70 s, and a `script remove` without `--restart` that waits for the port too (all tried). The code is right. Proposal: in the test of AK30 check at the restart that the
    port is still open, the time to wait, and that `remove` alone opens no port.
28. **Two places in the docs are not exact.** The table in `docs/architecture.md:68` shows no use of the USB cable for `script remove --restart`, which now takes the port. `docs/usage.md`
    says that the server refuses "every other command for the MPC" during a long write, but a reading tool with a young copy still answers. Proposal: "holds the port" in the
    table, and that exception in usage.

## Dropped

- **The limit of 5 s in the check of AK5 never applies,** because `writeClip` gives up after 5 s itself. True with the default settings, but the check fails then too, with the other message.
- **AK5 puts all 256 notes into the first 64 beats.** Enough: AK1 and AK3 check notes at the end of a clip.
- **"Other slots" passes if the project could not be saved.** The group fails anyway, as the failed saving is reported.
- **"Older than version 4" stays in `src/install.ts` and `src/messages.ts`.** Right: it names the scripts that do not answer over MIDI at all; one of version 4 does.
- **A script that is newer than the tool is called "outdated".** Older than this spec, and the design names it with the way back; it happens only between branches.

### Stage 1

- **The order of the parts can be left unchecked without a red test.** No gap in effect: a missing part leaves a hole, the text put together ends there and is refused as `parts`
  too, also when it is cut exactly between two notes (tried).
- **Two checks in `take_part` have no test:** the fields of a part, and that the text put together is a `write`. The tool never sends anything else, and a damaged part is stopped by its sum.
- **A part that cannot be sent is reported as late, although the script cannot have written without the last part.** Chosen in the design ("Parts"), and on the safe side.
- **"3 attempts" in the message is not taken from `ATTEMPTS`.** A matter of taste: the text is fixed in the design, and a test holds both.

### Stage 2

- **`checkShape` has default values for the limit and the file that only tests use.** A matter of taste: the one caller in the code passes both, and a test fails if it does not.
- **No test notices if the report leaves out the attempts of AK5 and AK20.** They are for information only; those of AK33, which a criterion asks for, are tested.
- **No test notices if the test script does not forget the undo history, and an error there is ignored.** The made-up MPC has no such history; on the real one the next loading would
  show it. It runs only in the test project.
- **No test notices if the group takes over `maxNotes` of the user.** Then AK6 fails on the MPC and says why; nothing passes wrongly.

### Stage 3

- **The commit also breaks lines in the schema of `write_clip` that have nothing to do with progress.** Right: the file did not pass `format:check` before.
- **The tests are in `test/progress.test.ts`, not in `mcp.test.ts` as the design says.** A matter of taste: they run over the same in-memory transport.
- **The time passed is counted in steps of 5 s and not read from the clock.** It can lag behind if the computer sleeps. The message says "about", and nothing depends on it.
- **After a second sending the time passed starts at 0 again.** As required: it is the time since sending ended, and the parts are counted from 1 again too.
- **`write` on the command line shows no progress.** As decided: D31 is about MCP only.

### Stage 4

- **In the test of AK29 the holder is in the same process, not another program.** Enough: the test of 035 has another program hold the port, and both end in the same error and text.
- **`script remove --restart` says nothing while it waits up to 70 s for the port.** As `script install --restart` does; the spec does not ask for a message.
- **Any failure to open the port other than "in use" is ignored without a word.** As required by AK30: removing works over SSH and must not depend on the cable.
- **The tests are in `test/writing.test.ts` and `test/install.test.ts`, not in `mcp.test.ts` and `cli.test.ts` as the design says.** A matter of taste.
- **The commit also breaks lines in `src/cli.ts` and `src/write.ts` that have nothing to do with the stage.** Only the format, no change in what the code does.

## Missed

None so far.
