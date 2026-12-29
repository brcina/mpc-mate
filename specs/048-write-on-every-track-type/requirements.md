# 048 Write on every track type

**Area:** both · **Version:** v2 · **Depends on:** – · **Design:** –

## Goal

The assistant writes a beat, a bass line or a melody as a new clip on the track the user names, whatever kind of track it is. Until now
only plugin tracks are written to, so every beat has to be played in by hand.

## Expectations

The result of [intent.md](intent.md), taken apart: what the user can try and answer with yes or no. The acceptance criteria and
the manual test refer to the numbers.

- **E1** I ask for a beat on my drum kit, and it is there as a new clip.
- **E2** For a drum kit the assistant speaks of pads and sounds, not of note numbers.
- **E3** I ask for a bass line or a melody on a keygroup, plugin, MIDI or melodic CV track, and it is there as a new clip.
- **E4** If a pad of the beat has no sound, I am told, and the beat is written all the same.
- **E5** I can have a clip copied to a track of another kind, with notes added.
- **E6** On an audio track nothing is written, and I am told why.

## Open questions

None.

## Requirements

Decisions, with reasons: [decisions.md](decisions.md). Changes 008/D12 and 008/D19 (plugin tracks only). Everything else of
[008](../008-write-notes/requirements.md) and [035](../035-faster-commands/requirements.md) stays: only a new clip in an empty slot, only
while the MPC stands still, 1 to 64 beats, take back, no fresh copy before a write.

**Which track takes what**

| Track on the MPC                               | Notes are given as         | Decision |
| ---------------------------------------------- | -------------------------- | -------- |
| Drum                                           | pads `A01` to `H16`        | D3       |
| Keygroup, MIDI                                 | note numbers 0 to 127      | D6       |
| Plugin, drum plugins (e.g. DrumSynth) included | note numbers 0 to 127      | D4, D6   |
| CV of type Drum                                | pads `A01` to `H16`        | D12      |
| CV of type Melodic                             | note numbers 0 to 127      | D12      |
| CV, type not known from the last copy          | pads or note numbers       | D12      |
| Audio                                          | refused, it holds no notes | D6       |
| Anything else (e.g. output, send, submix)      | refused, with the type     | D6       |

- One clip takes either pads or note numbers. Pads on a track without pads, note numbers on a track with pads, both in one request, a note with
  both or neither, and a pad that does not exist are refused with the reason, and nothing is written.
- Start, length and velocity are given as before, for pads as well.
- The rules hold for new clips and for the notes added to a copy.

**Notes of the pads (D7)**

- The note of a pad comes from the last copy of the **open** song, whatever its age. A copy of another song is never used, also when it has a track
  of the same name.
- Without such a copy, or if the drum track is not in it, the usual layout holds: A01 = 36 up to F12 = 127, then F13 = 0 up to H16 = 35.
- On a CV track the usual layout is A01 = 0, A02 = 1, … up to H16 = 127.
- Whether a CV track is Drum or Melodic comes from the same copy. A refusal because of it names the age of the copy, as the type can have been
  switched since.
- If several pads have the same note, all of them play, as on the MPC.

**What the answer says about pads (D2, D7)**

- Pads of the request without a sound in the copy are named, with the age of the copy. The clip is written. Not on a CV track: its sounds are
  outside the MPC.
- If the pads could not be looked up, the answer says so. The clip is written.
- If every pad has a sound, nothing is said about pads.

**Copies between types (D5, D8)**

- Source and target may be of any two types that hold notes. The notes keep their numbers, the length is that of the source.
- Notes of the source are not checked, and the answer says nothing about the change of type.

**What the user sees** (wording is for the design; the notes are a JSON list, a drum note is
`{ "pad": "A01", "start": 0, "length": 0.25, "velocity": 110 }`)

```text
$ mpc-mate write --track Drums --scene 2 --beats 4 --name "Beat" beat.json
Written: 8 notes into Drums, scene 2 (4 beats), clip "Beat". Selection put back.
Written: … Selection put back. No sound on pad B09 (copy from 14:32, 20 min ago).
Written: … Selection put back. The pads were not checked, there is no copy of this song: the usual layout was used (A01 = note 36).
Not written: Drums is a drum track, it takes pads (A01 to H16), not note numbers.
Not written: Bass is a keygroup track, it has no pads: give note numbers.
Not written: Vocals is an audio track, it holds recordings, not notes.
```

- `write_clip`, the instructions of the MCP server and [usage](../../docs/usage.md) no longer say "plugin tracks only". They tell the assistant to give
  pads on a drum track, to look up which sound lies on which pad before it suggests a beat, and to name pads and sounds to the user.
- The overview says of a CV track of type Drum that it is one, so that the assistant knows to give pads (D12).

**Non-goals**

- Audio tracks, changing an existing clip ([049](../049-change-notes-in-clips/intent.md)), making a kit or choosing its sounds (intent).
- Translating notes in a copy between types, or a hint about them (D8).
- Naming the drums of a drum plugin ([055](../055-plugin-database/requirements.md), D4).
- Showing the notes of a CV track of type Drum as pads when a clip is read.
- A fresh copy before a beat, or noticing a pad note map changed after the last copy (D7, known gap).
- An offset for the pads in the configuration (D1, no longer needed with D7).
- Checking how the clips sound, and what comes out of MIDI and CV (D10, not checked).

## Acceptance criteria

End-to-end test on the MPC (D11), each compared with the saved project:

- [ ] A new clip on a drum, keygroup, plugin, MIDI and CV track holds exactly the notes, starts, lengths and velocities given, and has the
      length asked for (E1, E3; D3, D4, D6).
- [ ] Taking back removes the clip on each of these types (E1, E3; D6).
- [ ] A copy from a plugin track to a drum track and from a drum track to a keygroup track holds the notes of the source unchanged, the added
      ones and the length of the source; the answer has no hint about the types (E5; D5, D8).
- [ ] An audio track is refused as target and as source, with the reason, and the project is unchanged (E6; D6).
- [ ] Note numbers on a drum track and pads on a keygroup track are refused, and the project is unchanged (E2; D3).

Tests without the MPC:

- [ ] On a CV track that is Drum in the copy, pads are written by its map and note numbers are refused; on a Melodic one it is the other way round;
      without a copy both are written, pads with A01 = 0 and the remark that they were not checked. No answer speaks of missing sounds (E2; D12).
- [ ] The overview marks a CV track of type Drum (E2; D12).
- [ ] With a changed pad note map in the copy, the notes of that map are written (E1; D7).
- [ ] Without a copy, with a copy of another song only, and with a copy that lacks the track, the usual layout is used, also for F12, F13 and
      H16, and the answer says that the pads were not checked (E4; D2, D7).
- [ ] A pad without a sound in the copy is written and named with the age of the copy; with sounds on every pad the answer says nothing about pads
      (E4; D2).
- [ ] No write asks for a new copy (D2, D7).
- [ ] Pads and note numbers mixed, a note with both or neither, and an unknown pad (`I01`, `A17`) are refused before anything is sent to
      the MPC (D3).
- [ ] The texts for the assistant and the user name the track types and the pads, and "plugin tracks only" is gone (E2; D3, D6).

Manual test, in a conversation with the assistant:

- [ ] Asked for a beat, the assistant suggests it with pads and sounds and writes it after the yes (E1, E2; D3).

## Outcome

_After the build: findings, deviations._

## Input for the grill phase

Moved from the follow-ups on 2026-12-29, nothing decided:

### Write clips on every track type

`write_clip` refuses everything but plugin tracks (008/D12), because nothing else was tried on the device. Wanted (daily use,
2026-12-29): no limit by track type, drum kits first. For drum kits the notes are known (`padNoteMap` in the copy), so the
assistant could name pads (`A01`) instead of note numbers. Needs a device check per type (drum, keygroup, MIDI); an audio
track has no notes and stays refused. Also open: the drum plugins, refused as drum machines today. Needs a spec.

### Read up before the grill phase (2026-12-29)

- **Only a check in the script stands in the way.** It reads the type of the track from the MPC and refuses everything but
  `Plugin`, for the target and for the clip to copy (`src/mpc/mpcmate.lua`, `write_clip`). Types by the SDK
  (`api-reference.md`): Drum, Keygroup, Clip, Plugin, MIDI, CV, Audio and more. Whether the notes really arrive on each type: not tried.
- **Drum plugins are written already** since 035/D5; the line above that they are refused is outdated.
- **Pad to note is in the saved project only** (`padNoteMap`). The SDK describes no function that reads it; the script
  can therefore not translate pads, the tool can, from the copy.
- **A01 = 36, A02 = 37, … held for every pad with a sound** in the projects under `~/dev/akai-mpc` (389 drum programs, copies
  of the same song counted each time). 36 programs differ, but only on pads without a sound (from B01 or later).
