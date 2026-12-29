# 052 Preset category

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

### Preset categories

Preset categories ("Bass Warm"), moved from the Follow-ups (2026-12-11): not in the project file. On the MPC
they are in the file names of `/synths/Synths/<plugin>/Presets/` (`0089-Bass Warm-Analog Thump Sub.xpl`), found
for 8 of 19 presets of the samples. Open: the other places (Jura, DrumSynth, Bassline, Native Instruments,
some OPx-4), duplicate names, whether `presetEdited` can be relied on. (Device test of #3, 2026-11-30)
Update 2026-12-20 (manual test of 008, user): the overview now names the preset of each track; the category is wanted
there. The SDK (`refs/mpc-sdk`, `features/code/plugins/docs/host-behaviour.md`) gives the scheme
`NNN-Group-Folder-Name.xpl` and the file `programNumber` is the index; on the device the AIR plugins have their
folders under `/usr/share/Akai/Content/Synths/<Maker - MPC - Plugin>/Presets/`, Homage and Feel It (Native
Instruments) have none: category unknown there.
Update 2026-12-29 (daily use): wanted again, this time for a preset of Homage, so exactly where no category is known.
