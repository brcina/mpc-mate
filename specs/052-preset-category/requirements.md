# 052 Preset category

**Area:** code · **Version:** v1 · **Depends on:** – · **Design:** [design.md](design.md)

## Goal

The assistant knows whether a sound of the song is a bass, a pad or a lead, as the MPC shows it, and need not ask or guess.

## Expectations

The result of [intent.md](intent.md), taken apart: what the user can try and answer with yes or no. The acceptance criteria and
the manual test refer to the numbers.

- **E1** I ask what a sound in my song is, and the assistant names the category the MPC shows ("Dim Dog" of Homage: Bass).
- **E2** For a sound without a category on the MPC ("Epic Upright" of Homage) the assistant says that it is unknown and does not guess one.
- **E3** For a preset I saved myself the assistant says "User", as the MPC does, and which category the name suggests, marked as a guess.

## Open questions

None.

## Requirements

_Outcome of the grill phase. What and why, no implementation._

Decisions, with reasons: [decisions.md](decisions.md).

- Behind each instrument preset of the song stands the category the MPC has for it, looked up on the MPC when the song is shown (D1, D2).
- It is written as in the file name, also in capitals (`BASS`), in two parts (`Icicle-Lead`, 100 presets of OPx-4) or when it says nothing
  about the sound (`Preview`, for example in Hype and Fabric) (D3).
- If there is none, `category unknown` is shown (D2).
- If number and name do not lead to the same file (for example after a new expansion), mpc-mate notices it and finds the preset again by its
  name: exactly one file of that name in the plugin, also among the presets of the user, counts as found. With several, all their categories
  are named as `probably …`; with none it is `category unknown` (D9).
- After such a collision the result has one line that names the presets and what came of it, and the assistant tells the user, once per
  conversation (D9).
- A preset saved by the user is shown with `category User`. The assistant adds which category the name suggests and says that this is a
  guess; if the name suggests none, it says only "User" (D7).
- If a preset of the user has the name of another preset of the plugin that has a category, this is added as an assumption. Several
  categories are all named; `Preview` is left out (D8).
- A preset changed in the song keeps the category of the preset.
- If the MPC could not be asked, the song is still shown, without categories, and one line says why. So "the MPC has none" and "not looked up"
  stay apart (D4).
- A local `.xpj` is never looked up, also when the MPC is on; the line says so (D4).
- The instructions for the assistant say that the category counts, and that for `category unknown` it says so and does not guess from the
  name; only for `category User` it may (D7). Today they call the name of a preset a hint at the role of the track (D5).
- Nothing is written to the MPC, nothing is kept on the laptop.

**Non-goals**

- Effects: later.
- What the user tells about a sound: [055](../055-plugin-database/intent.md).
- Searching all presets: [follow-up](../../BACKLOG.md#search-the-presets-of-the-mpc).
- The line "In front of you" and the live state: they stay as they are (D6).

User-visible behaviour (proposal): the category stands behind the name of the preset, wherever a result made from the project file shows it. A
plugin track without the name of a preset gets no hint.

```text
Track list:    Bass · Plugin Homage · preset "Dim Dog" · category Bass
               Keys · Plugin Homage · preset "Epic Upright" · category unknown
               Lead · Plugin Jura · preset "My Warm Bass" · category User
               Sub · Plugin Jura · preset "Spit Bass" · category User, probably Bass Thump or Bass Bright (same name)
               Lead · Plugin Jura · preset "Spit Bass" · category unknown, probably Bass Thump or Bass Bright (same name)
Short form:    Bass (Homage, preset "Dim Dog", category Bass)
Collision:     Preset numbers do not fit the MPC (new expansion?): "Stratosphere" (Jura) found again by its name;
               "Spit Bass" (Jura) not clear, several have this name; "Old Pad" (Jura) not found.
Not looked up: Preset categories not read: the MPC does not answer.
               Preset categories not read: local file.
```

## Acceptance criteria

- [x] (E1) "Dim Dog" of Homage is shown with the category Bass: in the track list, in the short form and in the head of a clip.
- [x] (E1) Two presets of one plugin with the same name and different categories each get their own ("Spit Bass" of Jura, 84 and 133).
- [x] (E1) A preset of an expansion gets its category ("Stratosphere" of the Jura expansion, 563).
- [x] (E1) After a new expansion the next view shows the categories of its presets, without a restart or a command.
- [x] (E1) Categories are shown as written in the file name: `BASS`, `Icicle-Lead`, `Preview`.
- [x] (E1) A preset changed in the song (`presetEdited`) is shown with the category of the preset.
- [x] (E2) "Epic Upright" of Homage is shown with `category unknown`.
- [x] (E1) If number and name do not fit together and the name exists once in the plugin, the category of that preset is shown; if it is one
      of the user, `category User`.
- [x] (E2) If the name exists several times then, `category unknown, probably …` names their categories; if it does not exist, `category unknown`.
- [x] (E1) A collision is named in one line: found again, not clear or not found, each with preset and plugin. Without a collision there is no
      such line. The instructions tell the assistant to pass it on once.
- [x] (E2) "Epic Upright", found by number and name but without a category, gets no assumption.
- [x] (E3) A preset of the user with the name of a factory preset ("Spit Bass" of Jura, 631) is shown with `category User, probably Bass
Thump or Bass Bright (same name)`.
- [x] (E2) The instructions for the assistant forbid guessing a category from the name for `category unknown`.
- [x] (E3) The instructions tell it to add a guess from the name for `category User`, marked as such: "My Warm Bass" is "User, probably a bass".
- [x] (E1) If the preset folders cannot be read, the song is shown with the reason and without `category unknown`.
- [x] (E1) A local `.xpj` is shown with the line for a local file, without contacting the MPC.
- [x] Effects and the live state are shown as before.

## Outcome

2026-12-30, branch rebased onto `main`: tests (610), type check, format and links green. `npm run e2e` with script `55287b46`: all 5 groups
ok. It has no check of its own for categories, so they were tried once by hand-written calls of the branch code against the preset folders of
the MPC, with names and numbers from saved projects and the device test ("real run" below), and with `overview` of the open test project.

| Expectation | Proof                                                                                                                                                                                                                                                                                                                    |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1          | Real run: "Dim Dog" Bass (also edited) in the track list, the short form and the head of a clip; "Spit Bass" 84 Bass Thump, 133 Bass Bright; "Behave" Arp Poly, "Stratosphere" Pads Soft; `LEAD`, `KEYS` as written. All presets of the saved projects found by number and name. `overview` on the MPC shows them.       |
| E1          | Collision, real run: wrong number for "Stratosphere" found again by its name, with the one line; none without a collision. Local file: its line, no category. MPC not reachable: its line. Tests only: folders cannot be read; a new expansion at the next view (nothing is kept, `052/D1, D4`); effects and live state. |
| E2          | Real run: "Epic Upright" `category unknown` without an assumption; several of a name `unknown, probably …`; none `unknown`. Instructions: test `052/D5, D7, D9`.                                                                                                                                                         |
| E3          | Real run: an empty file "Spit Bass.xpl" among the presets of the user (made and removed by the run) gives `User, probably Bass Thump or Bass Bright (same name)`. The guess from the name is up to the assistant, instructions only (test).                                                                              |

**Manual test left out** (user, 2026-12-30): [manual-test.md](manual-test.md) was not gone through.

Not verified, therefore:

- that the screen of the MPC shows the same category (only "Dim Dog" and "Epic Upright" were seen by the user in the grill phase; the
  screenshot is not built);
- how the screen writes `Icicle-…`;
- how the assistant words the answers in a conversation (the instructions are covered by tests only).

**Code review left out:** the lookup only reads on the MPC, nothing is hard to take back, and it is covered by tests and the run on the
device.

The criteria are ticked on the proofs above. No deviation from the design.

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
    order with more than one bank. (Jura: confirmed on the device the same day, see "Device test".)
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

Nothing. The device checks are done and worked into the requirements; presets saved by the user are decided (D7).

Not checked, accepted (a wrong guess costs little):

- whether the MPC saves presets of the user in the folder on the drive as in the internal one (the folder is there, empty);
- what the screen shows for a category in two parts (`Icicle-Lead`): a look in the manual test;
- the order with several expansions of one plugin, and whether the MPC corrects the number in an old song after an update or a new
  expansion: if the position is wrong, the name nearly always differs and the category is unknown.

### Device test (2026-12-29, az0x 5.0.18, MPC application 3.11.0.12)

**Time to list the preset folders** (read-only over SSH from the laptop in the WLAN, one `ls` call over the folders of 8 instrument
plugins and the Jura and OPx-4 banks, 3972 lines; 6 runs, each on a new connection):

- first call 503 ms, the five following 392–468 ms;
- a bare `ssh … true` for comparison 285–313 ms, so the listing itself adds about 0.1–0.2 s.
- Not checked: the first call after a restart of the MPC (the folders had been listed before on that day).
- Small enough: no cache is needed.

**Expansion of Jura** (test project, saved after each load): "Behave" of the bank "Jura Midnight Moods" is saved with
`programNumber` 503, "Stratosphere" of the same bank with 563, as expected: the bank counts on after the 503 factory presets, in name order.
Not checked: more than one bank.

**Same name, different category:** the two factory presets "Spit Bass" of Jura are saved with different numbers, `Bass Thump` as 84 and `Bass
Bright` as 133, both matching the position in the folder. Name and `programNumber` tell them apart.

**A preset of the user** under the name of a factory preset (saved on the MPC as "Spit Bass" of Jura):

- The file is `/nvme/MPC Documents/Plugin Presets/Instruments/AIR Music Technology - MPC - Jura/Spit Bass.xpl`: no number, no category in
  the name, not in the folder of the factory presets.
- The MPC lists it under the category "User" (user, on the screen).
- The project saves it as "Spit Bass" with `programNumber` 631 = 503 factory + 128 expansion presets: it counts after both.
- With it on the MPC, "Stratosphere" is still saved as 563: the numbers of factory and expansion presets did not shift.
- Saving it removed or renamed no `.xpl` file (lists before and after compared). The test preset was deleted over SSH afterwards (agreed
  with the user); the list is then the same as before.
- Not checked: the order of several presets of the user, presets of the user saved on a drive, other plugins, whether the MPC asks for a
  category when saving.

**The planned lookup, tried read-only** (2026-12-29, one SSH call over 12 instrument plugins, 4 runs):

- 526 ms, then 432–453 ms; an empty call 305 ms. So 0.1–0.2 s for the lookup is confirmed.
- All 12 factory folders are found by the name made from the plugin description, each in exactly one place. The counts are the same as in the
  lists (Jura 503 + 128, OPx-4 672 + 200).
- The folder of an expansion also holds files that are not presets (`bankimage.png`, `info.txt`): only `.xpl` counts.
- Presets of the user have a second place: `/media/<drive>/Plugin Presets/Instruments/`, empty at this time. The lookup reads it too.
- There is one expansion each for Jura and OPx-4, so the order of several cannot be checked on this MPC.

**Not checked:** whether `GetPluginPresetNamePreview` gives a category in the name for Homage; it needs a script of its own on the MPC.
The screen was not looked at for the categories of "Behave", "Stratosphere" and the two "Spit Bass".
