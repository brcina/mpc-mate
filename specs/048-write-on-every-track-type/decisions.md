# 048 Write on every track type: decisions

## Challenge

- **Cheaper way?** Only drum kits. The other types use the same way and are tried in the same device session, so they come along; one
  that does not work stays refused, with the reason.
- **If we do nothing?** The user plays every pattern in by hand (daily use, 2026-12-29).
- **Conflicts with something we decided?** Changes 008/D12 (plugin tracks only), which was set only because nothing else had been tried.
- **Drum synth:** to write a beat there the assistant has to know which drum lies on which note: from the plugin database
  ([055](../055-plugin-database/requirements.md)).

## Grill phase (user, 2026-12-29)

- **D1 (replaced by D7) Pads have fixed notes: A01 = 36, A02 = 37, …**, with an offset in the config if it is needed. Not read from the copy. — _because_ it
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

**After the device test (user, 2026-12-30)**

- **D7 (which copy: D13) The note of a pad is taken from the last copy that is there**, whatever its age, and no new one is taken. Without a copy of the open
  song, or if the track is not in it, A01 = 36, A02 = 37, … holds, and the answer says that the pads were not checked. Replaces D1. —
  _because_ the pad note map can be changed on the MPC, for one pad or with a preset for the whole kit (Edit Pad Note Map, user guide v3.10.1,
  p. 127), and D2 looks into that copy anyway, so writing stays fast. The script cannot read the map. Known gap: a map changed after the
  last copy, then the wrong sound plays and nobody is told.
- **D8 A copy between tracks of different types says nothing about the note numbers**, also not from or to a drum kit. The user does not
  want a hint; the assistant had proposed one.
- **D9 (replaced by D12) A CV track always takes note numbers**, also when it is set to Drum on the MPC. — _because_ the grid shows a keyboard there, and the
  script sees only `CV`. So pads exist on tracks of type Drum only.
- **D10 No listening step in the manual test.** — _because_ the user does not need one; whether the notes arrive is checked by the end-to-end
  test (D11). How the clips sound is therefore not checked.
- **D11 The end-to-end test gets a group for writing per track type** (assistant, from the rule "New behaviour" in
  `CONTRIBUTING.md`).
- **D12 Pads are always named as pads, also on a CV track of type Drum** (A01 = 0, A02 = 1, … there); a Melodic CV track takes note numbers.
  Which of the two it is comes from the last copy, as in D7. If the copy does not say it, pads and note numbers are both accepted,
  pads with A01 = 0, and the answer says that the pads were not checked. Replaces D9. — _because_ the user wants to speak of drum pads
  in one way everywhere. Known gap: a type switched after the last copy.
- **D13 "The last copy" is the copy of the open song that was read last**, saved or never saved, and nobody checks whether the same song is still
  open. Instead of: a short look over SSH for clips with pads (0.5 to 0.9 s without a connection), which the assistant had proposed. —
  _because_ writing stays as fast as today and needs only the cable (035). Known gap: after another song was opened on the MPC and not read
  yet, the pads of the song before may be used. To make this visible, every remark and refusal that rests on the copy names its song and
  age (assistant).
- **D14 A clip on a CV track of type Drum is shown with pads when it is read as well**, only the pad, without a sound. — _because_ of D12: one way
  to speak of pads, for reading and writing.
- **D15 If the copy has the track with another type than the MPC, the track counts as not in the copy** (assistant, from the requirements
  review).

**Design (assistant, 2026-12-30)**

- **D16 No manual test; that the assistant speaks of pads and sounds is checked in a conversation** between a fresh assistant and the real MCP server with
  a made-up MPC. — _because_ new specs have no manual test any more (`docs/process/build.md`), and what is checked are the texts for the assistant. That the clip
  arrives on the MPC is checked by the end-to-end test.
- **D17 A CV track of type Drum counts as a drum kit for key and transposition too**: its notes are left out of the key estimate, and no transposition is shown. —
  _because_ its notes stand for pads, not for pitches; the same as for drum kits and drum plugins.

**Answered by the device test (2026-12-29)**

- **Q1** Which pads have a sound, without a copy: D2.
- **Q2** CV tracks: a new one is Melodic (`cv.isDrumProgram` false in the file) and takes notes like any other track.
  Switched to Drum (on the MPC, 2026-12-30), the program's pad note map says pad A01 = note 0, A02 = 1, …, B01 = 16, and not
  36, 37, …: D1 does not hold for CV. A clip written to it arrives as written, and the grid still shows a keyboard, not
  pads. The script only sees the type `CV`; Melodic or Drum is in the saved copy only. Decided in D12.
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
- **Not checked:** how the clips sound (D10), and what comes out of MIDI and CV (needs external gear).
