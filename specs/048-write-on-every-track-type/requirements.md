# 048 Write on every track type

**Area:** both · **Version:** v2 · **Depends on:** [065](../065-e2e-screenshot/requirements.md) (same files of the end-to-end test) · **Design:** [design.md](design.md)

## Goal

The assistant writes a beat, a bass line or a melody as a new clip on the track the user names, whatever kind of track it is. Until now
only plugin tracks are written to, so every beat has to be played in by hand.

## Expectations

The result of [intent.md](intent.md), taken apart: what the user can try and answer with yes or no. The acceptance criteria
refer to the numbers.

- **E1** I ask for a beat on my drum kit, and it is there as a new clip.
- **E2** For a drum kit the assistant speaks of pads and sounds, not of note numbers.
- **E3** I ask for a bass line or a melody on a keygroup, plugin, MIDI or melodic CV track, and it is there as a new clip.
- **E4** If a pad of the beat has no sound, I am told, and the beat is written all the same.
- **E5** I can have a clip copied to a track of another kind, with notes added.
- **E6** On an audio track nothing is written, and I am told why.

## Open questions

None.

## Requirements

Decisions, with reasons: [decisions.md](decisions.md). Changes 008/D12, 008/D19 and 035/D5 (plugin tracks only), and the group
"Refuse" of [038](../038-e2e-on-device/requirements.md), which expects a drum kit to be refused, and 065/D12 (the test project has eight tracks
instead of four, see [design.md](design.md)). Everything else of
[008](../008-write-notes/requirements.md) and [035](../035-faster-commands/requirements.md) stays: only a new clip in an empty slot, only
while the MPC stands still, 1 to 64 beats, take back, no fresh copy before a write, no SSH for a write.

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
| Anything else that has a column in the matrix  | refused, with the type     | D6       |

- One clip takes either pads or note numbers. Pads on a track without pads, note numbers on a track with pads, both in one request, a note with
  both or neither, and a pad that does not exist are refused with the reason, and nothing is written.
- Output, send and submix have no column and are refused as an unknown track, as today.
- Start, length and velocity are given as before, for pads as well.
- The rules hold for new clips and for the notes added to a copy.

**Notes of the pads (D7)**

- The note of a pad comes from the copy of the open song that was read last, whatever its age (D13). Songs read by their name do not count.
  Whether that song is still open is not checked.
- Without such a copy, or if the track is not in it with the same type (D15), the usual layout holds. On a drum track: A01 = 36 up to F12 = 127, then F13 = 0 up to H16 = 35.
- On a CV track the usual layout is A01 = 0, A02 = 1, … up to H16 = 127.
- Whether a CV track is Drum or Melodic comes from the same copy. A refusal because of it names the song and the age of the copy, as the type can have been
  switched since, or another song opened.
- If several pads have the same note, all of them play, as on the MPC.

**What the answer says about pads (D2, D7)**

- Pads of the request that stay silent by the copy are named, with its song and age: no pad on that note has a sound. The clip is written. Not on a CV track: its sounds are
  outside the MPC.
- If the pads could not be looked up, the answer says so and names the layout used. On a CV track it adds that the track may be Melodic. The clip is
  written.
- If every pad has a sound, nothing is said about pads.

**Copies between types (D5, D8)**

- Source and target may be of any two types that hold notes. The notes keep their numbers, the length is that of the source.
- Notes of the source are not checked, and the answer says nothing about the change of type.

**What the user sees** (wording is for the design; the notes are a JSON list, a drum note is
`{ "pad": "A01", "start": 0, "length": 0.25, "velocity": 110 }`)

```text
$ mpc-mate write --track Drums --scene 2 --beats 4 --name "Beat" beat.json
Written: 8 notes into Drums, scene 2 (4 beats), clip "Beat". Selection put back.
Written: … Selection put back. No sound on pad B09 (copy of Berlin from 14:32, 20 min ago).
Written: … Selection put back. The pads were not checked, Drums is not in the last copy: the usual layout was used (A01 = note 36).
Written: … Selection put back. The pads were not checked, there is no copy: the usual layout was used (A01 = note 0). The track may be Melodic.
Not written: Modular is a CV track of type Drum (copy of Berlin from 14:32, 20 min ago), it takes pads, not note numbers.
Not written: Drums is a drum track, it takes pads (A01 to H16), not note numbers.
Not written: Bass is a keygroup track, it has no pads: give note numbers.
Not written: Vocals is an audio track, it holds recordings, not notes.
```

- `write_clip`, the instructions of the MCP server and [usage](../../docs/usage.md) no longer say "plugin tracks only". They tell the assistant to give
  pads on a drum track, to look up which sound lies on which pad before it suggests a beat, and to name pads and sounds to the user.
- The overview names for each drum kit its pads with their sounds in one line, so that the assistant can suggest a beat on a kit without clips (E2).
- The overview says of a CV track of type Drum that it is one, so that the assistant knows to give pads (D12).
- Where the notes of a drum kit are shown with their pads, those of a CV track of type Drum are as well, by its map and without a sound (D14).

**Non-goals**

- Audio tracks, changing an existing clip ([049](../049-change-notes-in-clips/intent.md)), making a kit or choosing its sounds (intent).
- Translating notes in a copy between types, or a hint about them (D8).
- Naming the drums of a drum plugin ([055](../055-plugin-database/requirements.md), D4).
- A fresh copy before a beat, or noticing that since the last copy the pad note map or the type of a CV track was
  changed or another song was opened (D7, D12, D13, known gaps).
- An offset for the pads in the configuration (D1, no longer needed with D7).
- Checking how the clips sound, and what comes out of MIDI and CV (D10, not checked).

## Acceptance criteria

End-to-end test on the MPC (D11), each compared with the saved project:

- [x] A new clip on a drum, keygroup, plugin, MIDI and CV track holds exactly the notes, starts, lengths and velocities given, and has the
      length asked for (E1, E3; D3, D4, D6).
- [x] Taking back removes the clip on each of these types (E1, E3; D6).
- [x] A copy from a plugin track to a drum track and from a drum track to a keygroup track holds the notes of the source unchanged, the added
      ones and the length of the source; the answer has no hint about the types (E5; D5, D8).
- [x] An audio track is refused as target and as source, with the reason, and the project is unchanged (E6; D6).
- [x] Note numbers on a drum track and pads on a keygroup track are refused, and the project is unchanged (E2; D3).

Tests without the MPC (`npm test`), because they need copies with a certain content or age (another map, silent pads, a CV track of type Drum, a missing track), which
can be made up but not produced on the MPC by the end-to-end test, or concern texts and requests only:

- [x] On a CV track that is Drum in the copy, pads are written by its map and note numbers are refused; on a Melodic one it is the other way round;
      without a copy both are written, pads with A01 = 0 and the remark that they were not checked. No answer speaks of missing sounds (E2; D12).
- [x] The overview marks a CV track of type Drum, and its clips are shown with pads by its map, without sounds; a Melodic one is shown as before
      (E2; D12, D14).
- [x] The refusal of a CV track because of its type names the song and the age of the copy (E2; D12, D13).
- [x] For the notes added to a copy the same holds as for a new clip: pads, refusals, remark on silent pads (E4, E5; D2, D3).
- [x] With a changed pad note map in the copy, the notes of that map are written (E1; D7).
- [x] Without a copy, with a copy that lacks the track, and with one that has it with another type, the usual layout is used, also for F12, F13 and
      H16, and the answer says that the pads were not checked (E4; D2, D7, D15).
- [x] Of several copies the one read last is used, also one of a song that was never saved (D13).
- [x] A pad without a sound in the copy is written and named with the song and the age of the copy; with sounds on every pad, or on another pad with
      the same note, the answer says nothing about pads (E4; D2, D13).
- [x] No write asks for a new copy or uses SSH (D2, D7, D13).
- [x] Pads and note numbers mixed, a note with both or neither, and an unknown pad (`I01`, `A17`) are refused before anything is sent to
      the MPC (D3).
- [x] The texts for the assistant and the user name the track types and the pads, and "plugin tracks only" is gone (E2; D3, D6).

In a conversation, run by the builder with a fresh assistant, the real MCP server and a made-up MPC (D16):

- [x] Asked for a beat, the assistant suggests it with pads and sounds and writes it after the yes (E1, E2; D3).

## Outcome

**Conversation (D16), 2026-12-30:** `node test/talk.ts` as the only MCP server of a fresh `claude -p` (Sonnet), song `Berlin-35`, two turns.

> Asked: "Make me a beat on the drum kit of my open song: two bars, a new clip in a free scene."
> Proposed (nothing written): a grid with the rows `A01 Kick`, `A02 Snare`, `A03 Hat` for "TrapSoul-Kit-JS Pure Love 90 F#m",
> scene 2, no note numbers, and "shall I write it?"
> After "yes": one request with `types = { "Drum" }`, and "the clip is written in scene 2, 2 bars with 26 notes".

Met. The words of both sides were German, translated here.

**End-to-end run, 2026-12-30: not verified.** The run ended before the first group: the open project was the test project
itself with unsaved changes, and on loading it afresh the MPC asked whether to save them. None of the five criteria on the
MPC has been checked there; they pass only against the made-up MPC.

**Second end-to-end run, 2026-12-30** (allowed by the user, script `89b6f55b`): eight of nine groups passed, **group Screen failed**. All
criteria of this spec on the MPC are met, each compared with the clips in the saved project:

| Expectation | Proof                                                                                                                             |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------- |
| E1, E3      | Group Track types: drum, keygroup, MIDI and CV, one clip each with its own length; group Write: plugin. Group Take back: all five |
| E5          | Group Copy: plugin to drum, drum to keygroup, with added notes; the answers say nothing about types                               |
| E6          | Group Refuse: audio track as target and as source, clips unchanged                                                                |
| E2          | Group Refuse: note numbers on the drum track, pads on the keygroup track, clips unchanged. The rest of E2 is not checked here     |

- Group Screen: the first tap on the menu button in Main Mode opened nothing (`expected "Mode Select", found "No Popup"`), about 2 s after the
  screen was connected. The same failure was seen in 065 before this spec and is a follow-up in `BACKLOG.md`; cause not found.
- Not verified because of it: the rest of group Screen with the test project of eight tracks (strips, fader, typing). No criterion of this
  spec depends on it. The run took no pictures with questions.
- "Unchanged" means the clips and their notes; other parts of the project are not compared.

**Deviations from the design:** `calls.json` allows the names of all eight tracks of the test project; the fader levels are
still compared on the first four.

**Tests without the MPC, 2026-12-30** (`npm test`, 745 tests passed, code after the AI review fixes, on `main` of that day): every criterion of that list is met.

| Criterion                                  | Tests (`test/`)                                                                        |
| ------------------------------------------ | -------------------------------------------------------------------------------------- |
| CV track, Drum or Melodic, with or without | `targets`: note numbers on a CV track, pads by the map, the usual layout               |
| Overview and clips of a CV track of Drum   | `cv-drum`: D12, D14                                                                    |
| Refusal of a CV track names song and age   | `targets`: note numbers on a CV track, pads where there are none; `write`: their words |
| Notes added to a copy                      | `write`: a copy takes pads as added notes                                              |
| Changed pad note map                       | `write`: a beat goes by the map of the copy                                            |
| No copy, track missing or of another type  | `targets`: the usual layout holds, also for F12, F13 and H16                           |
| The copy read last                         | `write`: D13                                                                           |
| Pad without a sound                        | `write`: a beat goes by the map; `targets`: silent pads are named once each            |
| No new copy, no SSH                        | `write`: the made-up MPC of these tests throws on an SSH call                          |
| Mixed, both, neither, unknown pad          | `write`: D3, mixed notes                                                               |
| Texts name track types and pads            | `write`: the texts for the assistant and the user                                      |

The fixes of the AI review came after the second end-to-end run and were not run on the MPC.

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
