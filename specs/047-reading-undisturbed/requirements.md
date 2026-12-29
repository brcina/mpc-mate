# 047 Reading undisturbed

**Area:** code | device | both · **Version:** v1 | v2 | … · **Depends on:** – · **Design:** –

## Goal

What should work afterwards, and why does it matter?

## Expectations

The result of [intent.md](intent.md), taken apart: what the user can try and answer with yes or no. The acceptance criteria and
the manual test refer to the numbers.

- **E1** …

## Open questions

- …

## Requirements

_Outcome of the grill phase. What and why, no implementation._

Decisions, with reasons: [decisions.md](decisions.md).

**Non-goals**

- …

User-visible behaviour: commands, output examples, messages, configuration.

## Acceptance criteria

- [ ] …

## Outcome

_After the build: findings, deviations._

## Input for the grill phase

Moved from the follow-ups on 2026-12-29, nothing decided:

### Read notes while the MPC plays

`get_material` refuses while the MPC plays (007/D6), so the user has to stop the music (daily use, 2026-12-29). The rule is a
precaution: saving during playback was never tried (006, 007). Ways: give the last copy with its age when nothing was
changed ("Save a copy only when something changed"); test `Save` during playback on the device; live notes (029).

### State id in the source line

State id in the source line (`state 3f9a1c`), only when daily use asks for it; moved from the Follow-ups
(2026-12-11). Two saves within one minute look the same to the assistant; with an id a tool could answer
"unchanged" (like an HTTP ETag). (Device test of #3, 2026-11-30)

### Save a copy only when something changed

Found in the review of 035 (user, 2026-12-25): does every reading tool have to save a copy? Today a copy older than
`copyMaxAgeSeconds` (30) is taken again, which blocks the screen of the MPC for a moment, also when nothing was changed.
Idea: the script tells the number of undo steps (`mpc.commandManager.NumCommands()`, with `CanRedo()`, as undone steps
count too); if it is the same as at the last copy, in the same project and start of the app, the copy is used again,
perhaps also while the MPC plays.

First a test on the device: does every change count as a step (notes, mixer, a knob in a plugin, pad settings, tempo,
recording, names)? Where it does not, the old copy would be given as current, which 007 rules out. Needs a spec. The test is
Q4 of [040](../040-lua-api-probe/requirements.md). Known already: an undo followed by one new change gives the same number
as before ([033](../033-copy-without-samples/requirements.md)), so the number at the last copy is not enough; the script
would have to notice the undo in between.

Update 2026-12-29 (daily use): the saving disturbs. The sound goes on, but a dialog appears for a moment and the MPC cannot be
operated meanwhile. Cheap relief until then: a higher `copyMaxAgeSeconds`, at the price of older data.

### Overview of the open project with less SSH, or none

Asked in the review of 035 (user, 2026-12-25): could `get_overview` run over USB MIDI alone? Not as far as known: the
script reads neither the name or path of the open project (`mpc.project` has none) nor files or notes. Two points:

- **`Read` on 3.11:** `mpc.filesystem` has `Read(path)` now, but by the SDK it drops spaces, tabs and line breaks. A copy is
  gzip and cannot be unpacked after that (tried on the laptop with four copies, 2026-12-25). Whether it is so on the
  device is Q2 of [040](../040-lua-api-probe/requirements.md). If it is, a small helper on the MPC would have to write
  the copy as base64 first (no spaces in it), as a script cannot start programs; the largest copy seen would be 503 KB, just
  under the 127 parts of 4000 bytes an answer holds. Built only when an overview without Wi-Fi is really needed.
- **No search for the open project:** every read lists the projects of all drives (`discover`), although the path in
  `CurrentProject` is nearly enough for the open one. Needed besides: the time of that file, the start of the app, whether
  the script is installed, and the name of the drive. Makes the code simpler; little time to win, as an overview on a young
  copy takes about 0.4 s over the kept connection.

**Answers from [040](../040-lua-api-probe/requirements.md#outcome)** (2026-12-29, firmware 3.11.0.12), a recommendation, nothing decided:

- **Undo steps (Q4):** every change tried counts (mixer, tempo, track name, plugin knob, pad setting), undone steps too. The number is
  usable as a sign of a change if the script also notices an undo followed by a new change, e.g. by reading `CanRedo()` and the
  number on its timer. Not tried: recording, and a limit above 315 steps.
- **`Read` (Q2):** does not exist on the device. An overview over USB MIDI alone is not possible this way; drop that point.
