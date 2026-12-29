# 042 Assistant output

**Area:** code · **Version:** v1.1 · **Depends on:** 017, 021 · **Design:** –

## Goal

The assistant knows in which key a pad with a sample sounds, no longer takes a chord name for a note, treats the DrumSynth as
what it is, and sees whether a track or the whole sequence is transposed.

## Open questions

Taken over from the follow-ups (2026-12-26), nothing decided.

### Pad tune with Warp on is not shown

"Pad sound" names the tune of a pad only when it changes the length, so with Warp off (021/D2). With Warp on a tune
changes the pitch all the same, but the output says nothing, and the assistant had to read the `.xpj` itself to know in
which key three synth pads sound (daily use, 2026-12-21). Wanted: the sounding key, like the MPC shows it next to
Semi ("the analyzed Key of the sample … will adjust based on this value", User Guide 3.10.1, layer parameters): the
stored sample key (`metadata.key`, already shown as `sample key`) moved by the tune, with Warp on and off. With tune 0
it is the stored key. To check:

- Does the MPC's display count the pad's and the program's tune too, or only the layer's Semi?
- `metadata.tune` (probably Tune in Sample Edit) is not read today; it is 0 in all 13 projects looked at (2026-12-25), so it
  can wait.
- `C Major` is hidden as the default, but may be a real result; in the same kit a sample named "Cm" has it.

The Lua API cannot replace the file here: there is no function for the tune of a pad or layer (`currentInstrument` has
only index, pan and volume). Whether it gives the key of a sample is Q1 of [040](../040-lua-api-probe/requirements.md). The copy the script saves has both, unsaved changes included.

### Chord name looks like a note

The chord name after a chord looks like a note: `[C#2 G#2] C#5` means a power chord on C#, but C#5 is also a
note name, so an assistant can read it as a third note. Mark it, e.g. `[C#2 G#2] (chord C#5)`. Changes the note
format of 012. (Device test of #3, 2026-11-30)

### DrumSynth marked as drum machine

The overview adds `· drum machine` to a track with the plugin `DrumSynth`. The user does not see it as a drum machine, it
is a plugin; but the assistant should treat it differently from other synths (user, 2026-12-20, during 035). Rename the
mark to `drum synth` and say in the tool description what it means for the assistant: drum sounds, not a part for a
melody or bassline. Look up in the user guide (DrumSynth, p. 441) whether a note picks a sound (`Multi`) or the pitch of
one (`Kick`, `Snare`, …), and word it after that. Daily use (2026-12-29): the grid showed only `D-2` for a DrumSynth track, and the
assistant missed that it was a hi-hat. By the MPC Bible 3 (rev. 7, p. 1613) `DrumSynth:Multi` uses the pad layout "Chromatic
C-2", so D-2 would be pad A03; that this is its sound 3 is assumed. Which drum is loaded there is in the opaque plugin state:
show at least `sound 3`, the kind of drum stays unknown. Keep that its notes are not shifted (015/D6).

### Transpose split in the track header

Transpose split: the track header shows only the sum (`transpose +24`); with a sequence transpose the assistant
took it for a change on every track. Show `transpose +24 (track +12, sequence +12)`? (Manual test 015,
2026-12-11)

## Requirements

_Open: outcome of the grill phase._

## Acceptance criteria

- [ ] To be set in the grill phase.

## Outcome

_After the build: findings, deviations._
