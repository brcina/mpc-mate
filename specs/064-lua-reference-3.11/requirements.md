# 064 Lua reference for firmware 3.11

**Area:** documentation, tools · **Version:** later, no date · **Depends on:** [028](../028-lua-api-reference/requirements.md) (done) ·
**Design:** –

## Goal

The [Lua API reference](../../docs/lua-api/reference.md) describes firmware 3.11, so that features are planned with what the MPC of today
offers. The names come from the official SDK, our test results stay.

## Expectations

- **E1** I look up `mpc.filesystem` in the reference and find its four functions, no longer "out of reach".
- **E2** At each entry I see whether Akai documents it for 3.11 and whether somebody tried it.
- **E3** Where a test and the SDK disagree, I see both, the test first.
- **E4** After a new SDK, one command renews what comes from it and tells me what is new, changed and gone.

## Facts

Compared on 2026-12-29 by a throwaway script: SDK for 3.11 (commit 980ef41, `api-reference.md`) with `api.json` (program of 3.10.1.12).

- **New for us:** `mpc.filesystem` (`Delete`, `Write`, `Read`, `FileSizeMB`), `clipProperties[column][row]` of the script's own window
  (`Colour`, `IsArrangement`, `Name`, `Selected`, `State`), `mpc.controlSurface.pads.virtual[index].Colour`, `mpc.tui.Open` (desktop only).
- The four file functions are in `api.json` already, under "In the program, not seen by a script" (`ScriptableFileHandler`), with the same
  arguments. In 3.10 a script could not reach them.
- **Nothing found that was removed.** The callbacks a script writes itself (`OnLoad`, `HandleMIDICC`, …) are not in the tables of the SDK
  but on another page of it (`script-lifecycle.md`).
- Functions: the number of arguments agrees wherever both know it, the SDK adds 13 types of arguments and 8 return types. The return types
  agree apart from the wording ("array of string", "list of string"). The 182 buttons are the same.
- Properties: `api.json` has only names; the SDK has type and access for all of them. For the colour of a track it says "see note": declared
  as writable, described as read-only.
- The SDK says of itself that argument and return types "have not each been exercised from a script".
- Known disagreement: `SetCurrentTrack` takes a name by the SDK; in a test on 3.10.1.8 it took the number over all tracks.

## Requirements

Decisions, with reasons: [decisions.md](decisions.md).

- **R1 Reading the SDK.** One command reads the reference page of a local copy of the SDK and writes a file with names, arguments, return
  types, and type and access of properties, together with the MPC version the page names (D1, D3, D6). No sentence of Akai gets into it (D5).
- **R2 Report.** The command prints what is new, changed and gone compared with the file from before. A second run on the same SDK changes
  nothing.
- **R3 Never silently incomplete.** If the page has a table or an entry the command does not understand, it names it and writes nothing.
- **R4 Building the reference needs no SDK.** `npm run lua-api` and `npm test` work with the files in the repo alone, also on GitHub.
- **R5 Marks.** "Known from" gets a mark `SDK` beside _seen_, _program_ and _tested_. The introduction says which firmware each mark stands for,
  links to the SDK and quotes its reservation in our own words. The heading names 3.11.
- **R6 One entry per name.** What both sources have is one entry. Gaps in one are filled from the other; if arguments or types really differ,
  both are shown with their source. Different words for the same type are not a difference.
- **R7 Reachable now.** A function that the SDK lists in a table is only there, no longer under "not seen by a script"; its description moves
  along.
- **R8 Only in 3.10.** An entry that the SDK does not have stays and is recognisable by the missing mark. The callbacks of a script are
  explained as such, so that they do not look as if they had been removed.
- **R9 Tests against the SDK.** Test results that contradict the SDK say so in their line, by hand in `notes.json`, with the firmware (D4).
  All results marked "differs" today are compared with the SDK once.
- **R10 Descriptions.** Every new entry has one in our own words. For `mpc.filesystem.Read` it names the trap from the SDK (spaces, tabs and line
  breaks are dropped) as not tried.
- **R11 README.** [docs/lua-api/README.md](../../docs/lua-api/README.md) says what to do after an update: the SDK first, and the program only
  if the SDK is missing something.

**Non-goals**

- Trying functions on the MPC ([040](../040-lua-api-probe/requirements.md)).
- Reading the program of 3.11, or removing `extract.py`: it stays as the second way.
- The other pages of the SDK (`.ini`, loading, launchers).
- Fetching the SDK: updating the local copy is one `git pull` by hand.

## Acceptance criteria

- [x] **A1** (E1, R7) `reference.md` has a section `mpc.filesystem` with four functions; "out of reach" is gone, and none of the four is listed a
      second time.
- [x] **A2** (E2, R5) A function known from all sources shows `seen, program, SDK, tested`; one that is only in the SDK shows `SDK`.
- [x] **A3** (R6, D6) `JumpByBar` shows the type of its argument. `Volume` of a track shows `number` and writable, `VolumeDB` read-only, `Colour` as
      unclear.
- [x] **A4** (E3, R9) At `SetCurrentTrack` the test with its firmware comes before what the SDK says.
- [x] **A5** (E4, R2) A run on the same SDK changes no file. With a changed page as test data the report names one new, one changed and one
      removed entry.
- [x] **A6** (R3) With an unknown table in the page the command ends with an error that names it, and the file stays as it was.
- [x] **A7** (R4) Tests and `npm run lua-api` pass without `../refs/mpc-sdk`.
- [x] **A8** (R1) The file from the SDK has all tables and members of the page: the counts per table are checked against the page where the SDK is
      present.
- [x] **A9** (R8) Every entry of `api.json` is still in the reference.
- [x] **A10** (R10) No entry is without a description, and no sentence of the SDK is in our files (the check of 028/D5, extended to the
      SDK where it is present).
- [x] **A11** (R11) The README describes the way after an update, and its commands work.

## Outcome

Built on 2026-12-29 (SDK commit 980ef41).

- The sources agree almost everywhere: no real difference of arguments or types, one vaguer type (`GetSampleMetadata`), so the
  reference has no "sources differ" list so far.
- All five other results marked "differs" got what the SDK says, except `HandleMIDISysex`: the SDK says nothing about the
  bytes that break a message.
- A function leaves "not seen by a script" only if the SDK lists the same arguments in exactly one table that the program does
  not have; otherwise it stays there.
- `mpc.masterClipMatrix.selectedClip.events` is in `sdk.json` as a copy. `GetName` and `SetName` of a property get no entry of
  their own from the SDK. `mpc.force.qlinks[i]` has no mark `SDK`.
- The hint of the contents for functions no script has seen no longer says "out of reach" (A1).

Manual test on 2026-12-29: all four tests passed, without the MPC. Test 4 was run by the assistant, the user judged its output.

- A7: run in a copy without the SDK: 544 tests pass, 2 that need the SDK are skipped, `npm run lua-api` changes nothing.
- A11: the way over the SDK was run. The way over the program is the one of 028 and was not run again, it needs the MPC.
