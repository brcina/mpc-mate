# 048 Write on every track type: decisions

## Challenge

- **Cheaper way?** Only drum kits. The other types use the same way and are tried in the same device session, so they come along; one
  that does not work stays refused, with the reason.
- **If we do nothing?** The user plays every pattern in by hand (daily use, 2026-12-29).
- **Conflicts with something we decided?** Changes 008/D12 (plugin tracks only), which was set only because nothing else had been tried.
- **Drum synth:** to write a beat there the assistant has to know which drum lies on which note: from the plugin database
  ([055](../055-plugin-database/requirements.md)).

## Grill phase (user, 2026-12-29)

- **D1 Pads have fixed notes: A01 = 36, A02 = 37, …**, with an offset in the config if it is needed. Not read from the copy. — _because_ it
  held for every pad with a sound in 389 drum programs, and writing stays as fast as today. Known gap: with a changed pad note map
  (Edit Pad Note Map on the MPC) the wrong sound plays, and nobody is told.
- **D2 A pad without a sound is written, with a warning.** The tool looks into the last copy that is there, whatever its age, and takes no new
  one; without a copy the answer says that the pads were not checked (this last part: assistant). — _because_ a refusal would be wrong when a
  sample was loaded after that copy, and a fresh copy before each beat would make writing slow. Replaces the refusal agreed first.
- **D3 On a drum kit only pads are accepted**, no note numbers.
- **D4 Drum plugins keep note numbers** until [055](../055-plugin-database/requirements.md) knows the sounds.
- **D5 A clip may be copied between tracks of different types.** — _because_ the user wants to try that now and then.
- **D6 No type of track that holds notes is left out:** drum, keygroup, plugin, MIDI, CV and clip tracks. Only audio stays refused
  (intent). One that turns out not to work on the device stays refused, with the reason.

**Answered by the device test (2026-12-29)**

- **Q1** Which pads have a sound, without a copy: D2.
- **Q2** CV tracks: a new one is Melodic (`cv.isDrumProgram` false in the file) and takes notes like any other track.
  Switched to Drum (on the MPC, 2026-12-30), the program's pad note map says pad A01 = note 0, A02 = 1, …, B01 = 16, and not
  36, 37, …: D1 does not hold for CV. A clip written to it arrives as written, and the grid still shows a keyboard, not
  pads. The script only sees the type `CV`; Melodic or Drum is in the saved copy only. **To decide:** what D3 means for a
  Drum CV track (pads or note numbers).
- **Q3** There is no clip track. `CreateTrack("Clip")` ends without error and makes no track; the SDK says "Clip"
  programs are an MPC 2 kind that no longer exists (`refs/mpc-sdk/features/formats/programs/README.md`). D6 therefore
  means drum, keygroup, plugin, MIDI and CV.

**Device test** (MPC Live III, firmware 3.11.0.12, `mpc-mate-test`, 2026-12-29). The script of `main` with the two checks for
the track type removed, tracks made with `CreateTrack`, kit `DKV 008` and keygroup `UC Timeless Keys` loaded from disk;
compared with a saved copy. Trial code: tag `archive/048-write-on-every-track-type`.

- **Written clips** on drum, keygroup, MIDI and CV: every note arrived with its number, start, length and velocity, and
  the clips are 4 or 8 beats long as asked.
- **Copies between types** (drum → keygroup, plugin, MIDI; keygroup → drum; plugin → drum, MIDI; MIDI → CV): all work. The
  copy holds the notes of the source unchanged, plus the added note, and the length of the source. Note numbers are not
  translated: a melody copied to a drum kit plays whatever pads have those numbers, also pads without a sound, and
  nothing is said (relevant for D2, D3 and D5).
- **A note on a pad without a sound** is stored (seen through a copy onto pad B09, note 60).
- **Take back** works on drum, keygroup, MIDI and CV.
- **Automation:** a note the script writes on a drum track comes with two automation points (parameters 132 and 133,
  value 0.5), and a copy takes them along. Notes written on keygroup, MIDI and CV tracks, and the note added to a copy
  there, came without.
- **Pad A01 is note 36**, so D1 holds: the pad note map of the template the MPC starts with (`trap-template.xpj`), of two
  other saved projects, of a new drum track and of the loaded kit all say 36. The "pad A01 (note 37)" noted in 040 (also in
  `docs/xpj-format.md` and the Lua reference) does not fit these files; where it comes from is not known.
- **Not checked:** how the clips sound (not needed for the requirements, belongs to the manual test; Remote Screen can
  also carry audio if "Share Audio" is on, not tried), and what comes out of MIDI and CV (needs external gear).
