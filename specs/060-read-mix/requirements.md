# 060 Read the mix

**Area:** code · **Version:** v2 · **Depends on:** [048](../048-write-on-every-track-type/requirements.md) (the test project with every kind of track) · **Design:** –

## Goal

The assistant knows how the song is mixed: faders, pan, mute, routing, sends and effects, also of the single pads of a drum kit. So it can
answer "why does the bass get lost?" from the settings instead of guessing, and it says what it cannot know.

## Expectations

From [intent.md](intent.md).

- **E1** Volume in dB, pan and mute of every track, submix, return and the main output, as the MPC shows them; the submix a track goes to, and its sends.
- **E2** The effects of a track, their order, on or off, and the preset. The knobs are not known, and the assistant says so.
- **E3** Volume, pan and effects of the single pads of a drum kit.

## Research

Laptop only, 2026-12-30: eight saved projects in `test/fixtures`, the SDK, the User Guide 3.10.1, the MPC Bible 3 and the device results of
[065](../065-e2e-screenshot/research.md). The MPC was in use by another build; what only it can show is in "Open questions".

- **E1: can be met.** Everything is in the copy of the project, in `program.mixable` of each track; submixes, returns and outputs are tracks there too.
  - **The fader is not linear.** dB = 40 × log10(value) + 6.00 fits the one pair known from the device: `Lead 2` of the test project is stored as 0.47269,
    and the Track Mixer showed -7.02 dB (065); a linear scale would give -6.51. The untouched fader, 0.70795, gives 0.00 dB, which the MPC Bible (p. 216) and the User
    Guide (p. 169) name as the default, and 1.0 gives about +6 dB, the top of the fader. The SDK calls it "square with boost". So the note "0.708 is -3 dB" in the Lua reference
    is wrong for the display. To be checked at more positions (Q1).
  - **Pan:** 0 to 1, 0.5 is the centre. The MPC Bible (pp. 574, 719) shows -50 to +50. How the Track Mixer writes it is open (Q1).
  - **Mute:** two songs have a muted track (`Sub` in Berlin-35, `Pad` in the AutoSave of Berlin-34). There `program.mixable.mute` is `true` and `track.mute` is `false`. Our code
    reads `track.mute`, which is `false` in all eight projects: the overview has not said `MUTED` for these two (D3).
  - **Submix:** `audioRoute.destination` 1 is a submix and `audioRouteSubIndex` its number counted from 0, 2 an output pair. In Berlin-35 the drum synth goes to
    `Drm Bus`, both basses to `Bass Bus`, both leads to `Lead Bus`, `Pad` to `Sphere Bus` and the drum kit
    `Cuts` to `Misc Bus`. A pad has 0: it goes to its track. Other values were not seen.
  - **Sends:** four numbers from 0 to 1, for returns 1 to 4. Not at 0 are 0.055 (Berlin-35), 0.13 to 0.71 (Berlin-32), and in Berlin-34 0.02 on the drum kit and
    0.085 from `Submix 7` to Return 2. Which scale the screen uses is open (Q4).
  - **Main output:** there are two volumes, the one of `Out 1/2` and `mixer.volume`. Both are at the default in all projects (Q3).
- **E2: can be met.** `inserts.effects[]` holds per effect its slot (`index`), `enable`, the name, `presetName` and `presetEdited`; `insertsEnabled` is the switch for all four.
  Every effect in the eight projects has a preset name, a new one `Init`. The knobs are in an opaque `state`.
- **E3: can be met.** Each pad has a `mixable` of the same form. The kick of a kit at 0.70795 is at 0.00 dB (MPC Bible, p. 216), so the same scale holds. A sample layer
  has a level of its own on top: two of the kits have layers below full.
- **Automation:** the clips hold it as events with a number, of two types: 1 is track automation (also MIDI controllers), 2 program automation. The volume of a
  track is type 2, number 7 (040/Q11); in type 1 the same 7 is MIDI CC 7. Berlin-32 has 29 such events. Our code counts type 1 only.

## Open questions

All for the MPC, planned, not run, in the test project, each with a picture of the Track Mixer or Pad Mixer and a saved copy. "Otherwise" says what holds if
one stays open. Answered before the design is finished. None is for the user; only Q1, Q2 and Q6 can stop an expectation.

- **Q1 Does the formula fit, and how is pan written?** Set the fader to 0, 0.1, 0.25, 0.5, 0.9 and 1, pan to 0, 0.12, 0.5039, 0.62 and 1, read the screen; the same for one pad, a
  submix and `Out 1/2`. _Answered when_ every value from the formula is within 0.01 dB of the screen and the text for pan is known. _Otherwise_ a formula that fits
  is looked for; without one E1 is not met as approved and goes back to the user.
- **Q2 Which mute and which solo is which?** Mute a track in the Track Mixer, in Track Mute Mode and by script, save after each. Then with "Track Mute State Per Sequence" on
  and off: mute it in one sequence, select another one, save. _Answered when_ it is known which field each way sets, and whether the copy holds only the mutes of the selected sequence.
  _Otherwise_ a track counts as muted if one of the two fields says so, and the output says that other sequences may differ. If a mute shows in neither field, E1 goes back to the user.
  The same for solo, set in the Track Mixer and in Track Mute Mode, per sequence too, and on one track together with mute; listen for what stays audible, also of
  submixes and returns. _Answered when_ the field and its reach are known. _Otherwise_ the view only says which tracks are stored as soloed, not that others are silent.
- **Q3 Which volume is the main output?** Turn `Out 1/2` in the mixer, then look for a control that changes `mixer.volume`. _Answered when_ both have a name from the screen.
  _Otherwise_ `Out 1/2` is shown as main output, and `mixer.volume` as `second main volume` if it is not at its default.
- **Q4 What does the screen show for a send?** Set 0.055, 0.25, 0.5, 0.70795 and 1. _Answered when_ the scale is known. _Otherwise_ percent of the knob, called that.
- **Q5 What do MIDI and CV tracks show in the mixer?** The script interface gives 0 dB for them always. Move the fader of each, save. _Answered when_ it is known whether there is a
  volume, in which field and in which unit. _Otherwise_ `volume unknown`.
- **Q6 Effects:** two effects on one track; switch one off, switch all four off, swap them, turn a knob, save after each. _Answered when_ each of these is found in the copy and the
  order of `index` is the one on the screen. _Otherwise_ the preset is shown with "may have been changed"; if the order or on and off cannot be read, E2 goes back to the user.
- **Q7 Does a movement change the stored fader?** Automate the volume of a track from high to low, stop in the middle, save. _Answered when_ it is known whether the copy holds the fader
  as set or the last moved value. _Otherwise_ the mark of D8 says that the value may be a moment of the movement.

## Requirements

Decisions, with reasons: [decisions.md](decisions.md).

**Asking for the mix (E1, E2)**

- There is a view of its own for the mix, for the assistant and as a command. The overview stays without volumes, except for `MUTED` (D1, D3).
- It is read from a fresh copy, like the overview, with the same first line about source and age, and the same reasons when there is none (MPC plays, dialog
  open). It works in read-only mode and for a local file. Nothing in the song is changed (D2).
- Without a choice it shows every track in the order of the MPC, then the submixes, the returns and the main output. With a choice of tracks, by name or number as in the
  other views, it shows these and the buses they reach through routing and sends (D4).
- **Per track and bus:** volume in dB with two decimals, `-inf` at 0; pan; `MUTED`; `SOLO`; where it goes (not for outputs); sends that are not at 0, with the name of the return; the
  effects. The numbers are those on the screen (D5, D6).
- If a track is soloed, a line above the tracks says that the others are silent for that reason (D6).
- A track or bus **reaches** a bus if it is routed there or has a send to it above 0; a bus counts as reached if a track does so, directly or over other buses.
- A bus is **as new** if its fader is at 0.00 dB, pan in the centre, not muted, not soloed, all sends at 0, no effect in a slot and, for a submix or return, routed
  to `Out 1/2`. Buses and outputs that are not reached and are as new are named together in one line, not left out silently. `Out 1/2` has always its own line (D4).
- A route that is not known is shown as `goes to unknown (…)` with the stored numbers (D7).
- Tracks and buses are named as on the MPC, renamed submixes too (D4).
- **Effects** stand in the order of the slots, with name, preset, `OFF` if switched off, and `preset changed` if a knob was turned since. If all inserts of a track are switched off,
  that is said once (D7).
- The assistant is told: the positions of the knobs are not known, say so and do not guess from the name of a preset; and how loud a track really is
  is not known either, a quiet sound stays quiet with the fader up (D9).
- **Automation:** a track whose volume moves (type 2, number 7) is marked `volume moves (automation)`, without values. Every clip of the track counts, in any
  sequence, not only in the selected one; muted events do not count. Other movements get no mark (D8).

**Pads of a drum kit (E3)**

- Pads are shown when exactly one drum kit is chosen; otherwise its line says how many pads are there and that they can be asked for (D10).
- Every pad with a sample has a line: label and name as elsewhere (016/D2), volume in dB, pan, `MUTED`, `SOLO`, effects, sends that are not at 0, and where it goes if not to its track.
  Pads with the same settings share a line (D10).
- If a sample layer of the pad is turned down (`volume.gainCoefficient` below 1), muted or not active, the line says which of these, as the pad is then quieter or
  silent although its fader does not show it (D10).

**The overview and the key**

- `MUTED` in all views follows the mute that the MPC shows. The key estimate leaves out these tracks, as it was meant to (D3, changes today's output for songs with a muted track).

**What the user sees** (wording is for the design)

```text
Mix of Berlin-35 (settings, not measured loudness; the knobs of the effects are not readable)
Tracks:
  Bass    -8.36 dB · C · to Bass Bus · Mother Ducker "Init" > AIR Kill EQ "Init" OFF
  Sub     -10.68 dB · C · MUTED · to Bass Bus · Mother Ducker "Init" > AIR Kill EQ "Init"
  Lead    -13.57 dB · C · to Lead Bus · send Return 1 -44.4 dB · Mother Ducker "Init"
  Kit     -2.16 dB · C · to Out 1/2 · AIR Limiter "Snappy" · 16 pads, ask for this track alone to see them
Submixes:
  Bass Bus  0.00 dB · C · to Out 1/2 · AIR Noise Gate "Init" > AIR Tube Drive "Clean Amp" > …
Returns:
  Return 1  0.00 dB · C · to Out 1/2 · AIR Reverb Pro "Cathedral 1"
Main output:
  Out 1/2   0.00 dB · C · AIR Para EQ "Init" > AIR Compressor "Init" > AIR Maximizer "Mastering Light" > …
Not used, as new: Submix 6, Submix 7, Return 3, Return 4, Out 3/4, …

Pads:
  A01 Kick   -3.00 dB · C · Mother Ducker Input "Init"
  A02 Snare  -7.00 dB · R12 · layer turned down too
  A03, A04   -6.00 dB · C
```

**Documents:** `docs/xpj-format.md` (fader, mute, routes, effects), the note on `GetTrackVolume` in the Lua reference, usage and the generated tool texts.

**Non-goals**

- How loud a track is, frequencies, the peak level next to the fader; changing anything (061); knobs of effects; the finished mix (010). All from the intent.
- Values of a movement over time, and movements of anything but the volume: the intent names only the volume.
- Mixer values while the MPC plays: like every view that needs a copy; [047](../047-reading-undisturbed/) deals with that.
- The single keygroups of a keygroup track: E3 is about drum kits. Its line says that they have levels of their own.
- Crossfader, input channels, record and monitor buttons, the category of effect presets ([follow-up](../../BACKLOG.md#category-of-effect-presets)).
- Which pad triggers which ducker: the bus is a knob of the effect.

## Acceptance criteria

End-to-end test on the MPC, in the test project. Values are set by script or by a drag, never by the tested tool. New for the framework: the screens
`Track Mixer` (all tabs, buses) and `Pad Mixer` in the map, the functions that set volume, pan, mute, sends and inserts, and two samples of our own, made by
the build, on pads of the kit `Drums`, which has none so far.

- [ ] **AK1** Volume, pan and mute are those on the screen (E1; D3, D5) · e2e: set three tracks to different values, one of them muted; read the mix; a picture of the Track Mixer
      is asked "does it show … dB, … and the mute on …?" with the values of the tool.
- [ ] **AK2** The same for a submix, a return and `Out 1/2` (E1; D5) · e2e: as AK1, with the picture of the buses.
- [ ] **AK3** Submix and sends (E1; D4) · e2e: set send 1 of `Lead`; the mix says `Lead Bus` and the send to Return 1; pictures of the tabs for sends and I/O with the values
      of the tool.
- [ ] **AK4** Effects with order, on or off and preset (E2; D7) · e2e: switch one effect of `Out 1/2` off; the mix shows the four in the order of the picture of the Effects tab,
      with that one `OFF`; the names of the presets against the picture of an opened effect.
- [ ] **AK5** Pads (E3; D10) · e2e: set the two pads with samples to different volume and pan; the mix of the kit shows both; picture of the Pad Mixer with the values of the tool.
- [ ] **AK6** Asking for the mix changes nothing (D2) · e2e: volume, pan and mute of all tracks read by script are the same before and after.

Tests without the MPC (`npm test`), because they need songs or states that the test project does not have, or concern texts only:

- [ ] **AK7** The dB values of every pair measured in Q1 come out exactly, among them 0.47269 as -7.02 and 0.70795 as 0.00; 0 is `-inf` (E1; D5).
- [ ] **AK8** Berlin-35: `Sub` is `MUTED` in the mix, the overview and the other views and does not count for the key; the routes to `Drm Bus`, `Bass Bus`, `Lead Bus`, `Sphere Bus` and `Misc Bus` (the kit `Cuts`) are right; `AIR Kill EQ`
      of `Bass` is `OFF`, that of `Sub` is not (E1, E2; D3, D4, D7).
- [ ] **AK9** Every track and bus of a project is in the output, either with its values or in the line of the unused ones. A bus that no track reaches but that is not as new
      has its own line (`Submix 7` of Berlin-34, which only has a send). No output has a route (E1; D4).
- [ ] **AK10** An unknown route, a missing `mixable` and an effect without a preset name are shown as unknown and stop nothing (D7).
- [ ] **AK11** Soloed tracks (`Bass 1`, `Bass 2`, `Keys` in the AutoSave of Berlin-34, where `Pad` is muted), all inserts off, `preset changed`, and a preset without the mark (E1, E2; D6, D7).
- [ ] **AK12** `Bass-1` and `Drum 004` of Berlin-32 are marked `volume moves (automation)`. A track gets no mark with only other program automation (1043), only
      track automation (also a MIDI track with CC 7), or only muted volume events. A movement in a sequence that is not selected is marked (D8).
- [ ] **AK13** Berlin-28: pads with different levels and with `AIR Reverb` are right; pads with the same settings share a line; two drum kits chosen show no pads but
      the hint; a layer turned down is named (Berlin-32), as is a muted and an inactive one (E3; D10).
- [ ] **AK14** A choice of tracks shows these and the buses they reach; an unknown name answers as in the other views (D4).
- [ ] **AK15** The first line and the reasons for no copy are those of the other views; a local file and read-only mode work; assistant and command give the same text (D1, D2).
- [ ] **AK16** The overview of a song without a muted track is unchanged and holds no volumes (D1, D3).
- [ ] **AK17** In a conversation against a rebuilt MPC the assistant asks for the mix by itself at "why does the bass get lost?", names settings with their values, and says that it does not
      know real loudness and knobs when asked for them (E1, E2; D9) · by a conversation as in 048/D16, answers noted in "Outcome".

## Outcome

_After the build: findings, deviations._
