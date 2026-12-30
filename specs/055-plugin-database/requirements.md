# 055 Plugin database

**Area:** code · **Version:** v2 · **Depends on:** [048](../048-write-on-every-track-type/requirements.md) (writing to drum plugins, the last copy) · **Design:** –

## Goal

The assistant knows which drum a note of the drum synth plays, and it keeps what the user tells about a plugin or a preset, for every song
and every conversation.

## Research

Laptop only, 2026-12-30: decoded plugin state and knob assignments (`program.customisable.mapping`) of four presets of `DrumSynth:Multi` in saved
projects ("Lost in Trap", "High Pitcher", "Bad Bronxz", "Grimey Ripper"), user guide 3.10. The MPC was in use by another build.

- **E1, reading: can be met, the names of some kinds are open (Q1).**
  - The state holds 403 values: 47 for each of the eight drums, then 27 for the whole plugin. The mapping in the project file gives each knob a name and an
    `automationIndex`, and that is the position of its value in the state: "1 Model" is 0, "1 Instrument" 15, "2 Instrument" 62, up to "8 Instrument" 344.
  - `Instrument` times 7 is a whole number from 0 to 7, so one of eight; the plugin has eight kinds of drums (Clap, Crash, HiHat, Kick, Perc, Ride,
    Snare, Tom). In all four presets drums 1 to 8 have the numbers 0, 1, 3, 3, 2, 6, 7, 5. `Model` changes from preset to preset: it is the
    variant of one kind, not the kind.
  - From the names of the knobs, likely: 0 kick (Click, Sweep, Punch), 1 snare (Skin, Noise), 2 clap (Claps, Count, Room), 3 hi-hat (Bounce, Lo-Vol, Hi-Vol). Drum 3 as
    hi-hat fits what the user hears on D-2. Which of tom, perc, ride and crash are 4 to 7 is not known.
  - The notes in these songs lie between C#-2 and G-2, so inside the first eight notes; C-2 as drum 1 up to G-2 as drum 8 fits D-2 as
    drum 3. Not proven for the other seven (Q2).
  - The single plugins: the user guide (p. 441) lists eight, Clap, Crash, HiHat, Kick, Perc, Ride, Snare and Tom. That a project names them
    `DrumSynth:Kick` and so on is likely, but none was in a saved project (Q4).
- **E1, writing: can be met.** 048 writes note numbers to drum plugins.
- **E2 to E4: can be met.** A file on the laptop and tools for the assistant, no MPC needed.
- **E5: can be met.** `presetEdited` was `false` in the saved project before and `true` after a knob was turned (trial project of
  [040](../040-lua-api-probe/requirements.md)). When it goes back to `false` is open (Q3).

## Open questions

All for the MPC, planned, not run; all four are answered before the design is finished. "Otherwise" says what holds if one stays open. Only Q2 can
stop an expectation: without it E1 is not met.

- **Q1 Which kind is which number of `Instrument`?** Test project, `DrumSynth:Multi`: a picture of the tabs of drums 1 to 8, which show the kind,
  against the numbers in the saved project. If the kind can be changed there, set the missing one (4) once and save. _Answered when_ each of the eight
  numbers has a name read from the screen. _Otherwise_ that number is shown as `kind unknown`.
- **Q2 Which note plays which drum?** Test project, one recording per note (`operate.record`): mute all drums but one and play notes 0 to 8, 36 and 60. _Answered when_
  every note sounds with exactly one drum or with none. _Otherwise_ E1 cannot be met as approved (a beat needs more than the hi-hat on D-2): the spec
  goes back to the user with what was found, and is not built with D-2 alone.
- **Q3 What sets `presetEdited`, and what clears it?** Turn a knob, undo it, load the preset again, change only the volume of the track, save after each. _Answered when_ each
  of the four has a value. _Otherwise_ the hint of D9 says "may have been changed".
- **Q4 What are the single plugins called in the project, and what do their notes do?** Put each of the eight on a track, save, read the names. On one of them play
  notes 0, 36 and 60, one recording each. _Answered when_ the eight names are read and it is known whether every note sounds and whether the pitch changes.
  _Otherwise_ a name that is not one of the eight expected is shown as `kind unknown`, and the tool says nothing about the pitch.

## Requirements

Decisions, with reasons: [decisions.md](decisions.md). Replaces 048/D4 for `DrumSynth:Multi` in what the assistant is told, not in what a write takes.

**The drums of the drum synth (E1)**

- For a track with `DrumSynth:Multi` the tool reads from the project which kind each of the eight drums is, every time the song is read (D2).
- The overview lists the eight drums with their notes once per track, also those without notes. Grids and note lists show the drum behind the note.
  If two drums would have the same name, the number of the drum is added (D3).
- A kind the tool cannot name is shown as `kind unknown`, a note without a drum as `no drum`. If the state cannot be read as expected (another count of values, a
  number that is not one of the eight), no drum of that track is named and one line says so. The song is shown all the same (D2).
- A single drum synth plugin shows its kind for the whole track, taken from its name; a name that is not one of the eight is `kind unknown`. Every note counts as
  playing that one drum, so `no drum` does not occur there (D12).
- The mark `drum machine` becomes `drum synth`. The instructions say that its notes are drums, not a melody or bass line, and that they are not
  transposed (015/D6).
- Writing still takes note numbers. The instructions tell the assistant to take them from the list of drums, to speak of drums to the user, and to
  say so when it does not know the drum (D4).
- The answer to a write names notes that play no drum, by the last copy (048/D13), and writes them all the same, as for a pad without a sound. If the drums
  could not be looked up, it says that (D4).

**What the user tells (E2, E4)**

- An entry belongs to a plugin, to a preset, or to one drum of a preset. It holds a sentence in the words of the user, or a category (preset only), or
  the name of a drum. It carries its date and who it is from; for now that is always the user (D5).
- The assistant keeps lasting statements of the user about these without being asked, also those made in passing, and says in one sentence what it has kept. It does not
  keep: its own guesses and conclusions, questions, what the user says about this song only ("too loud here"), facts about samples and kits
  (D6).
- A preset is recognised by plugin, name and the category of the MPC. When keeping, the assistant passes on the category that the overview shows; the tool does
  not ask the MPC for it. Only a category that is certain counts: `User, probably X` is `User`, `unknown, probably X` is not known (D7).
- An entry made without a category holds for every preset of that name in the plugin, and says so. An entry with a category is left out only where the MPC
  shows another one. Where the category is not known or was not looked up (MPC off, local file), the entry is shown with the category it was made for (D7).
- A preset has one category told by the user, and a drum of a preset one name: a new one replaces the old one, and the answer repeats the old text. Sentences stand side by side;
  the same sentence is not kept twice. The answer to keeping also lists what was kept before for the same plugin or preset, so that the assistant corrects instead of
  adding a contradiction (D13).
- If several told names or categories fit a preset, the one made for its category goes before the one made without. If that does not decide it, as the
  category was not looked up, none takes the place of the read one, and all are listed with their category (D13).
- If the plugin or preset named is not in the last copy, the entry is kept and the answer says that the name was not found there (D7).
- The user can ask what is kept: everything, for a plugin, or for a preset. Each entry has a number. Correcting replaces the text and
  keeps the number, deleting removes the entry, both without asking back; the answer repeats the old text. The number of a deleted entry is never given again (D8).
- Keeping, showing, correcting and deleting work without the MPC, without a song and in read-only mode. The command line can do the same as the assistant (004/D11).

**Where it shows up (E2, E3, E5)**

- The overview shows the entries for the plugins and presets of the song below their tracks, each marked as said by the user. The same text for several tracks
  stands there once. Other views do not repeat them, except names of drums and categories, which stand where the tool shows its own (D9).
- If more is kept, for effects or for plugins and presets that are not in this song, one line below the tracks says how many entries and for which plugins. The
  instructions say that the assistant looks up what is kept before it speaks about a plugin or preset whose entries it has not seen, also without a song (D14).
- The name of a drum told by the user goes first: grids and note lists show only that one, the list of drums in the overview shows it with its source and the
  kind read from the project behind it (D10). Category: the one of the MPC counts, the user's is shown only where the MPC
  has none (`category unknown`, `category User`) or was not asked (D10).
- In the overview each of these is marked with its source, so that the assistant can say where it comes from (D10).
- If the preset was changed in the song, the entries of the preset get one line: it may sound different here. Not for entries of the plugin (D9).

**The file (E2)**

- One readable file on the laptop, in the data folder of the user (`$XDG_DATA_HOME/mpc-mate/`, by default `~/.local/share/mpc-mate/`), not in the
  cache. Nothing is written to the MPC (D11).
- Two assistants at the same time lose no entry of each other. A write that breaks off leaves the old file whole (D11).
- A file that cannot be read is not overwritten: keeping is refused with the path and the reason, and songs are shown without entries, with one line about it (D11).

**What the user sees** (wording is for the design)

```text
Track list:   DrmSynth · Plugin DrumSynth:Multi · preset "Lost in Trap" · drum synth
                drums: C-2 kick · C#-2 snare · D-2 hi-hat (drum 3) · D#-2 hi-hat (drum 4) · E-2 clap · F-2 kind unknown (drum 6) · …
                you said (2026-12-30, preset): "has a rhythm of its own" [#4]
                changed in this song: it may sound different here
Told name:    drums: … D-2 hi-hat · D#-2 open hi-hat (you said #7; read: hi-hat) · …
              in the grid: D#-2 open hi-hat
Other category: you said (2026-12-30, preset of category Bass Bright, category not checked here): "too thin for a lead" [#5]
Not here:     3 more entries, not in this song: Homage, Jura
Told category: Keys · Plugin Homage · preset "Epic Upright" · category Bass (you said, the MPC has none)
Grid:         D-2 hi-hat (drum 3)    x.x...........x.
Kept:         Kept #4 for the preset "Lost in Trap" (DrumSynth:Multi): "has a rhythm of its own".
Kept:         … The preset is not in the last copy of the song (copy of Berlin from 14:32), check the name.
Replaced:     Kept #7: drum 4 is "open hi-hat". It was "pedal hi-hat".
Deleted:      Deleted #4 (preset "Lost in Trap"): "has a rhythm of its own".
Write:        Written: 8 notes … No drum on C-1 (copy of Berlin from 14:32, 20 min ago).
```

**Non-goals**

- What the knobs do and how they are set ([follow-up](../../BACKLOG.md#knobs-of-a-plugin)), turning them, measuring sounds
  ([053](../053-learn-preset-sounds/intent.md)), facts about one song ([018](../018-song-notes/requirements.md)), searching all presets (intent).
- Open or closed hi-hat: the file says only hi-hat; the user can name the drum.
- Showing entries about effects in a song: the tool does not read which effects are loaded. An entry about one can be kept and asked for,
  and the line about other entries counts it (D14).
- Giving drums by name when writing, and the filter `pads` for drum synth tracks (D4).
- A list of facts shipped with the tool, apart from the names of the eight kinds (D5).
- Carrying the entries to another computer: the file can be copied.
- Following a preset that was renamed or saved under another name: it is a new preset (D7).

## Acceptance criteria

End-to-end test on the MPC, in the test project, whose track `DrmSynth` has `DrumSynth:Multi` with "Grimey Ripper":

- [ ] **AK1** The overview names the eight drums with their notes (E1; D2, D3) · e2e: overview of the test project; expected are the kinds seen on the
      screen in Q1.
- [ ] **AK2** A clip written on notes of drums is shown with the drums in its grid (E1; D3, D4) · e2e: write one note for each of two drums into an empty slot, read
      the scene; both rows carry the drum of the overview; take back.
- [ ] **AK3** The note named for a drum plays that drum (E1; D3) · e2e: mute all drums but the hi-hat, launch a clip with the note of the hi-hat, then one with
      the note of the kick, record both; the first sounds, the second is silent. If muting cannot be done by the script, the proof is the
      recording of Q2, with its date.
- [ ] **AK4** An entry for the preset of the test project is in the overview of a new connection (E2; D5, D9) · e2e: with a data folder of its own, keep an entry, start
      the server again, overview; the text is there, marked as said by the user. The user's own file is unchanged.

Tests without the MPC (`npm test`), because they need projects, files or a state of the MPC that the end-to-end test cannot produce, or
concern texts only:

- [ ] **AK5** For the four presets of the research the drums have the numbers 0, 1, 3, 3, 2, 6, 7, 5; a name that occurs twice is shown with the number of
      the drum, and no longer once the user has named one of the two differently (E1; D2, D3).
- [ ] **AK6** An unknown number, another count of values, and a state that cannot be decoded name no wrong drum and do not stop the
      overview (E1; D2).
- [ ] **AK7** Each of the eight single plugins shows its kind, a ninth name `kind unknown`; `drum machine` is gone from output, instructions and docs (E1; D3).
- [ ] **AK8** A write with a note that plays no drum is written and named; without a copy the answer says that the drums were not checked; no write takes a
      new copy; on a single plugin no note is named as without a drum (E1; D4, D12).
- [ ] **AK9** Entries for a plugin, a preset, a drum and a category are kept, found again by a new process, and shown in the overview of two different songs with that
      preset (E2; D5, D9).
- [ ] **AK10** Keeping, listing, correcting and deleting work with the MPC off, from the assistant and from the command line, and never contact the MPC (E2, E4; D8, D11).
- [ ] **AK11** Of two presets with the same name and different categories only the right one shows the entry; an entry made without a category is
      shown for both, with the remark. With the MPC off, for a local file and for `category unknown` the entry is shown for both, with the category it was made for. `User, probably X`
      counts as `User`, `unknown, probably X` as not known (E2, E5; D7).
- [ ] **AK12** A name of a drum told by the user goes before the one read: the overview shows both with their source, the grid only the told one; a category told by the user is shown for `category unknown`,
      `category User` and when the MPC was not asked, and not when the MPC has one (E3; D10).
- [ ] **AK13** After correcting, only the new text is shown; after deleting, none; both answers repeat the old text; an unknown number changes nothing and is
      reported; the number of a deleted entry is not given again, also when it was the highest and by a new process (E4; D8).
- [ ] **AK14** With `presetEdited` the overview has the line about a changed preset if there are entries for the preset, and not for entries of the plugin only
      (E5; D9).
- [ ] **AK15** Two processes that keep entries at the same time lose none; a damaged file stays as it is, keeping is refused with path and reason, and the overview
      is shown with one line (E2; D11).
- [ ] **AK16** The texts for the assistant say what it keeps without being asked and what not, that it reports it in one sentence, that the user's
      word goes first, except for the category, that a drum it does not know is not guessed, that it passes on the category when keeping, and that it looks up entries it has not
      seen (E1, E2, E3; D4, D6, D7, D10, D14).
- [ ] **AK19** A second category for a preset and a second name for a drum replace the first, and the answer repeats the old text; the same sentence is kept once; the
      answer to keeping lists the earlier entries of that preset. Of two told names the one made for the category of the preset is shown; if
      the category was not looked up, the read one stays and both are listed (E3, E4; D13).
- [ ] **AK20** Entries for an effect and for a preset that is not in the song are counted in one line of the overview that names their plugins; without such entries there is
      no line (E2; D14).

In a conversation, run by the builder with a fresh assistant, the real MCP server and a made-up MPC, as in 048/D16:

- [ ] **AK17** The user mentions in passing that a preset has a rhythm of its own: the assistant keeps it and says so in one sentence. "This one is too loud here" is not
      kept. A second, new conversation about another song with that preset knows it and can say that it is from the user (E2, E3; D6).
- [ ] **AK18** Asked for a beat on the drum synth, the assistant speaks of drums, and the notes it writes belong to them (E1; D4).
- [ ] **AK21** With a project in which one drum has an unknown kind, the assistant is asked what plays on its note, and for a beat with a ride that no drum is known to be: it says that it
      does not know the drum, and neither names one nor passes the unknown drum off as the ride (E1; D2, D4).
- [ ] **AK22** A new conversation with the MPC off is asked about a preset that has an entry: the assistant looks it up and knows it (E2; D14).

Not verified: whether the assistant notices every remark made in passing. That depends on the model; AK17 checks one case.

## Outcome

_After the build: for each expectation the proof or "not verified", findings, deviations._
