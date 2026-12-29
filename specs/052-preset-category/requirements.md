# 052 Preset category

**Area:** code · **Version:** v1 · **Depends on:** – · **Design:** [design.md](design.md)

## Goal

The assistant knows whether a sound of the song is a bass, a pad or a lead, as the MPC shows it, and need not ask or guess.

## Expectations

The result of [intent.md](intent.md), taken apart: what the user can try and answer with yes or no. The acceptance criteria and
the manual test refer to the numbers.

- **E1** I ask what a sound in my song is, and the assistant names the category the MPC shows ("Dim Dog" of Homage: Bass).
- **E2** For a sound without a category on the MPC ("Epic Upright" of Homage) the assistant says that it is unknown and does not guess one.

## Open questions

See "Still open" and the planned device test below.

## Requirements

_Outcome of the grill phase. What and why, no implementation._

Decisions, with reasons: [decisions.md](decisions.md).

- The category comes from the file name of the preset, read over SSH when a song is shown, only for the instrument plugins in it.
- It is shown only if `programNumber` and name lead to the same file; otherwise, or if the file name has none, `category unknown`.
- It is written as in the file name, also in capitals (`BASS`).
- If the preset folders cannot be read, the song is still shown, with `category unknown`; the same for a local `.xpj` without the MPC.
- Nothing is written to the MPC.

**Non-goals**

- Effects: later.
- What the user tells about a sound: [055](../055-plugin-database/intent.md).
- Searching all presets: [follow-up](../../FOLLOW-UPS.md#search-the-presets-of-the-mpc).

User-visible behaviour (proposal): the category stands behind the name of the preset, wherever that is shown.

```text
Bass · Plugin Homage · preset "Dim Dog" · category Bass
Keys · Plugin Homage · preset "Epic Upright" · category unknown
```

## Acceptance criteria

- [ ] (E1) "Dim Dog" of Homage is shown with the category Bass.
- [ ] (E1) Two presets of one plugin with the same name and different categories each get their own.
- [ ] (E1) A preset of an expansion gets its category.
- [ ] (E2) "Epic Upright" of Homage is shown with `category unknown`.
- [ ] (E2) If number and name do not fit together, `category unknown` is shown.
- [ ] The song is shown also when the preset folders cannot be read.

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

### Findings of the grill phase (2026-12-29, firmware not involved: read from SDK, books, sample projects and the output of 040)

- **AIR plugins:** group and folder are in the file name of the preset (SDK, `host-behaviour.md`). The number in the file name is the
  `programNumber` of the project (Hype, 89).
- **Native Instruments** (Homage, Feel It, Nacht, Utopia): 7 of the 28 instrument presets in the sample projects. Their identifier starts with
  `Qubiq:` instead of `MPC:`, so their presets probably lie elsewhere (not checked). The user guide and the MPC Bible do not mention them.
- **Project file:** the plugin state of all 28 presets was decoded; it has the name of the preset and the values, no field for a category.
- **API** (Q12 of [040](../040-lua-api-probe/requirements.md), only DrumSynth): `GetPluginPresetNamePreview(i)` gives names without a category. Its index is
  the `programNumber` of the project (2 "Lost in Trap", 5 "High Pitcher").
- So the files on the MPC are the only source left, otherwise the screen or the entry of the user.

### Findings: preset files on the MPC (2026-12-29, az0x 5.0.18, read-only over SSH: `ls` and `find` on the preset folders)

- **Homage has categories.** "Dim Dog" is `005-Bass-Dim Dog.xpl`, "Mitch Bass" `001-Bass-Mitch Bass.xpl`: both "Bass".
  This replaces the older statement that Homage and Feel It have none. The screen of the MPC shows the same for "Dim Dog" (user,
  2026-12-29).
- **Where the presets are** (`<plugin folder>/Presets/`):
  - `/usr/share/Akai/Content/Synths/`: among others Bassline and the DrumSynth plugins (`DrumSynth:Multi` in the
    project is the folder `DrumSynthMulti`);
  - `/synths/Synths/`: among others Hype, OPx-4, Fabric, Odyssey;
  - `/media/<drive>/Synths/`: Jura, Mini D and Native Instruments (Homage, Feel It, Nacht, Utopia, Luxa, Sway);
  - `/nvme/Synths/`: among others Fabric Select;
  - expansions of a plugin: `/nvme/Plugin Expansions/<plugin>/Preset Banks/<bank>/` (seen for OPx-4 and Jura).
- **File names:** `NNN-Category-Name.xpl`, without subfolders. Some plugins and many effects have no category part, and
  some files in other plugins have none either (`000-Init.xpl`). Native Instruments writes the category in capitals in
  Feel It and Utopia (`BASS`).
- **`programNumber` is the position in the folder, sorted by file name, counted from 0. It is not the number in the file
  name:** Fingerblast is 26 and `027-LEAD-…`, Anax Pad (OPx-4) is 267 and `0266-Pad-…`. It matched every preset of the
  sample projects except those below.
  - **Expansion presets follow the factory presets:** OPx-4 has 672 factory presets; the numbers 799, 801, 804 and 808
    of the samples are the positions 127, 129, 132 and 136 in the bank, all four with the right name. Not checked: the
    order with more than one bank, and Jura.
  - **"Orchestra"** (AIR Channel Strip 16, Limiter 7, Reverb 43, one sample project) has no factory file of that name,
    and another preset is at that position. Unknown.
  - An edited preset (`presetEdited`) keeps name and number (Dim Dog, Eightball).
- **Same name, different category** in one plugin: none in Homage, Feel It, Nacht and Utopia; many in others, without
  counting "Preview" for example Jura "Spit Bass" (`Bass Bright` and `Bass Thump`). So the name alone is not enough,
  name and `programNumber` are.
- **Presets without a category** (from the lists, 2026-12-29), in instruments that have categories otherwise:
  - "Init" in nearly every instrument, "Default" in the DrumSynth plugins;
  - the first preset of most instruments, a real sound: "Epic Upright" (Homage), "King Kobra" (Nacht), "Retro Lead" (Odyssey, Mini D).
    The screen of the MPC shows none for "Epic Upright" either, it stands at the very top of the list (user, 2026-12-29).
  - "Init" is not always without one: the single DrumSynth plugins have several, each with a category (`001-Eighty-Init`,
    `025-Ninety-Init` in the kick), and Hype has a category "Init". So "Init" gets no rule of its own, name and `programNumber` decide.
- **Presets of the user:** none for an instrument at this time (one for an insert effect).

### Still open

- Does the position also count on for Jura? Expected for the bank "Jura Midnight Moods" (128 presets after 503 factory
  presets): "Behave" is saved as 503, "Stratosphere" as 563.

- How much longer does the overview take when the preset folders of the plugins in the song are listed over SSH? To be measured before Ready
  (read-only). If it is noticeable, the result is kept as with the samples.

### Planned device test: same name, different category (idea of the user)

In the project `mpc-mate-test`, when the MPC is free:

1. Look for two factory presets of one plugin with the same name and different categories. Load each, save, compare `programNumber`.
2. The user saves a preset of their own under the name of a factory preset. Which category does the MPC show, which number is in the project, do
   the numbers of the factory presets shift? By the MPC Bible 3 (rev. 7, p. 345) presets of the user are in the category "User".
