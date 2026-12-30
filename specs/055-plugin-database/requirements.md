# 055 Plugin database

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

Collected on 2026-12-29, nothing decided.

### What can be read (test projects, nothing checked on the device)

- The plugin state in the project file can be unpacked ([format](../../docs/xpj-format.md)). `DrumSynth:Multi` with the preset "Lost in Trap"
  holds 403 numbers, 402 of them between 0 and 1: very likely its parameters. Names are missing; Odyssey has short names in its state.
- Names: the API gives for each Q-Link what it controls and the value shown (`mpc.controlSurface.qlinks[i]`, `TargetName`, `ValueString`), not
  tried. Or by comparison: turn one knob, save, see which number changed.
- Presets: `PluginPresetIndex` (writable), `NextPluginPreset()` and `GetPluginPresetNamePreview(index)` of the selected track, not tried.

### Open questions

- Is the kind of drum among the 403 values? The user guide (3.10, p. 441 to 443) gives each of the eight drums of `Multi` a setting "Model", "type of
  drum sound emulated", with values that vary. Open: does it change the kind (hi-hat to snare) or only the variant of one kind? The user
  thinks that a drum cannot be exchanged.
- Which note plays which of the eight drums, and does that follow from the pads (D-2 = A03 = drum 3)?
- Which number is which knob, and is the order the same in every preset and after a firmware update?
- What does `presetEdited` mean? Or is a changed preset found by comparing the values with those of the preset?
- Is a part of the database shipped with the tool? (It lies on the laptop, see [decisions.md](decisions.md).)
- Where on the laptop does the file lie? Not in `~/.cache/mpc-mate`: that may be deleted, what the user told cannot be made again.
- By what is a preset recognised for good? The number can move with a new expansion, the name alone is not unique. Proposal: plugin, name and
  category.
- What the user tells about a preset that was changed in the song (it keeps name and number): does it count for the preset in every song or
  only for this sound? Proposal: for the preset, and the assistant says that it is changed here.

### DrumSynth marked as drum machine (from 042)

The overview adds `· drum machine` to a track with the plugin `DrumSynth`. The user does not see it as a drum machine, it
is a plugin; but the assistant should treat it differently from other synths (user, 2026-12-20, during 035). Rename the
mark to `drum synth` and say in the tool description what it means for the assistant: drum sounds, not a part for a
melody or bassline. Look up in the user guide (DrumSynth, p. 441) whether a note picks a sound (`Multi`) or the pitch of
one (`Kick`, `Snare`, …), and word it after that. Daily use (2026-12-29): the grid showed only `D-2` for a DrumSynth track, and the
assistant missed that it was a hi-hat. By the MPC Bible 3 (rev. 7, p. 1613) `DrumSynth:Multi` uses the pad layout "Chromatic
C-2", so D-2 would be pad A03; that this is its sound 3 is assumed.
Keep that its notes are not shifted (015/D6).

**Answers from [040](../040-lua-api-probe/requirements.md#outcome)** (Q12, 2026-12-29, firmware 3.11.0.12):

- `TargetName` and `ValueString` of the Q-Links name the knobs of the plugin page shown, so the script can read the names; only the
  page shown.
- One turned knob changes one 4-byte float in the decoded plugin state, equal to the raw Q-Link value: which number is which knob can be
  found by turning and comparing.
- `GetPluginPresetNamePreview(index)` gives preset names without loading them, without a category.
