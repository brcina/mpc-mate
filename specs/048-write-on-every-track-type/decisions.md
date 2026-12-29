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

**Open**

- **Q1** Which pads have a sound, without a copy: answered, D2.
- **Q2** CV tracks have a type Melodic or Drum (MPC user guide 3.10.1, "CV Tracks"): are notes or pads given there?
- **Q3** Clip tracks: the SDK names the type, the user guide does not list it as a track type. Can MPC 3 make one at all?

**Device test, to do** (in `mpc-mate-test`, only when the MPC is free): does a clip written by the script arrive with the right notes,
length and sound on a drum, keygroup, MIDI and CV track; does a copy between two types work, and what does it hold? Compare with the
saved file.
