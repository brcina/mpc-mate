# 069 Several clips at once

**Area:** both · **Version:** v2 · **Depends on:** [056](../056-longer-clips/requirements.md) (loading clips as files), [066](../066-take-back-full-history/requirements.md) (taking back) · **Design:** –

## Goal

The frame of a song, e.g. drums, bass and lead for intro, verse and chorus, comes with one request and is kept or thrown away as a whole.

## Research

2027-01-01, on the laptop: code on `develop`, API reference, 040, 045, 056, 066, and the [device test](decisions.md#device-test) of this spec. Then T1 to T4 on the MPC ([second run](decisions.md#device-test-t1-to-t4)).

- **E1** Yes. `SelectClip` and `mpc.project.Load(file)` loaded 8 clips on 6 tracks in 8 scenes in one call, about 0.25 s (device test). 32 clips too (T3).
- **E2** Yes. The script already checks track, type, scene and length before it writes; here it does so for all places before the first load. This must hold for
  audio tracks: a load there opens a dialog and hangs the call (device test). A load itself reports no error, so nothing else shows beforehand.
- **E3** Yes. `HasClip` per place, `GetClipName` for the name (already read for the state).
- **E4** Yes. `GetRows` gives the number of scenes **plus one** (row 0 is the arrangement, scene n is row n), `InsertRows(GetRows(), n)` adds n empty scenes behind the last one (T1).
- **E5** Yes, as far as known. A broken or missing file is reported as loaded and leaves a clip without notes; the number of events right after the load shows it (device test).
- **E6** Depends on 066: its requirements are written anew after [066/D24](../066-take-back-full-history/decisions.md#d24-several-writes-warning-instead-of-refusal-no-save-for-it)
  and not built. This spec adds that one step of taking back holds several clips. `DeleteClip` removes each (066).
- **E7** Yes. `DeleteRow` removes a scene and the ones below move up (040/Q8). Deleting added empty scenes at the end leaves the saved project as before, apart from the selection (T2).

## Open questions

- **Q1 answered** (user, 2027-01-01): a clip of the request that is gone does not stop taking back (D15).
- **Device checks,** done 2027-01-01, firmware 3.11.0.12, all good ([how and what else was seen](decisions.md#device-test-t1-to-t4)):

| Check           | Question                                                                                             | Answer                                                                                         |
| --------------- | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| T1 (E4)         | Does `InsertRows` with the number of rows as index add the scenes at the end, everything else equal? | Yes, for 1 and for 4 scenes.                                                                   |
| T2 (E7; 045/T6) | Does `DeleteRow` on added empty scenes, one of them selected, give the project from before?          | Yes, apart from the selection (D18).                                                           |
| T3 (E1)         | Do 32 clips in one call all arrive, answer within 2 s?                                               | Yes: about 1.0 s with 64 notes per clip, about 1.9 s with 256. No limit of the request needed. |
| T4 (E1)         | Can a clip loaded into an empty place get the asked length, also longer than its notes?              | Yes: 2, 6, 64 and 256 beats, clip end and loop end as asked.                                   |

- **From 056 and 066, not decided here:** how a clip becomes a file and gets to the MPC (056/D10; its requirements for many notes are not written, its intent is not through),
  how writes are noted, how a change is seen and how the user overrules the warning (066).

## Requirements

Decisions, with reasons: [decisions.md](decisions.md). Changes 008/D5 (one clip per command) and 008/D15 (one clip per taking back).

**Writing**

- A new tool of the assistant, `write_clips`, takes a list of clips; the command line has `write-clips <file.json>`. `write_clip` stays as it is (D11).
- Each clip has what a new clip of `write_clip` has: track, scene, length in beats, notes or pads, repeated bars (056/D11). The name is required (D12).
- All clips go to the MPC as files, whatever their number of notes, so SSH is needed (D13). Length and number of notes per clip as in 056.
- Before the first load all clips are checked. Refused with nothing written: unknown track, audio track, a length or note that `write_clip` refuses, a missing name, the same
  place twice, an occupied place, a missing scene, playing, recording or an open dialog, read-only mode, no SSH (E2, E3, E4). The answer names **every** place that does
  not work, each with its reason, not only the first (D14).
- The selection is put back, as for one clip.
- A clip that does not arrive (the load says so, or the number of events is not the expected one) is removed and loaded once more. If that fails too, its place is left
  empty, the other clips stay, and the answer names it (E5).

**Scenes**

- A request that needs scenes beyond the last one is refused and names them. With `addScenes` (`--add-scenes`) the scenes up to the highest one asked for are added at the
  end, then the clips are written (E4). The description of the tool says that the assistant sets it only after the user's yes to the named scenes (D16).
- `addScenes` adds nothing if another reason refuses the request.

**Taking back** (on top of 066)

- All clips of one request are one step, newest step first; a write of one clip is a step as before (E6).
- All clips are looked at before the first one is removed. One that may not be ours (another name at its place, a project loaded since): nothing is removed, the answer
  names the place and the reason. One that was changed in a way that is seen: nothing is removed, the answer names every such clip; the user's yes removes all.
- A place that is empty is named in the answer, the others are removed (D15).
- Scenes added for the request are removed after its clips if they hold no clip and no scene was added or deleted since; else they stay and the answer says so (E7; D17).

Example answers (wording free, content binding):

```text
Written: 9 clips in scenes 1 to 3. Selection put back.
Nothing written. Audio track "Vocals": clip "Intro vocals" (scene 1). Occupied: Bass, scene 2 ("Verse bass"); Lead, scene 3 ("Hook").
Nothing written. Scenes 9 to 12 do not exist (the project has 8). They can be added at the end if the user wants.
Written: 8 of 9 clips. Missing: Lead, scene 3 ("Chorus lead"), it did not load twice; the place is empty.
Nothing removed. Changed since written: Bass, scene 2 ("Verse bass"). Say so to remove all 9 clips anyway.
Taken back: 9 clips and the scenes 9 to 12.
```

**Non-goals**

- Deleting clips to make room ([045](../045-tidy-clips-and-scenes/intent.md); D10), overwriting, audio clips (intent).
- Names for new scenes, new scenes between existing ones (intent; D6).
- Copies (`copyOf`) in a request of several clips: the intent asks for new parts; `write_clip` does copies.
- Adding scenes for a single `write_clip`.
- Taking back single clips of a request (E6).

## Acceptance criteria

`e2e` is the end-to-end test on the MPC in the test project, compared by a saved copy, group "Several clips". `npm test` uses a simulated MPC where the real one gives
no occasion. The test project needs an audio track; the group fails without one.

- [ ] **AK1** One request for 9 clips in 3 scenes, on drum, keygroup, plugin, MIDI and CV tracks, together more than 256 notes: every clip is in its place with name,
      length and notes, the selection is as before, the answer came within 5 s (E1) · e2e, the time is in the report.
- [ ] **AK2** A request with two good clips and one on an audio track: refused, the place and the reason are named, no dialog, the project is unchanged (E2) · e2e.
- [ ] **AK3** Each other reason of "Writing", and a request with three of them at once: nothing written, every place and reason named (E2) · `npm test`.
- [ ] **AK4** Two of three places hold a clip: both are named with the names of their clips, nothing is written (E3) · e2e.
- [ ] **AK5** A clip two scenes behind the last one, without `addScenes`: refused, the scenes are named, the project is unchanged (E4) · e2e.
- [ ] **AK6** The same with `addScenes`: two scenes more at the end, the clips are written, the scenes before are as they were (E4) · e2e.
- [ ] **AK7** The description of `write_clips` says that scenes are added only after the user's yes (E4) · `npm test` for the text; whether an assistant keeps to it cannot
      be tested.
- [ ] **AK8** A load that leaves a clip without notes once: the clip is there after the second try. Twice: its place is empty, the others stay, the answer names it. The same
      for a load that reports an error (E5) · `npm test`: the real MPC loads the files the tool makes; that it reports no error for a broken one is in the device test.
- [ ] **AK9** Two requests; take back: only the clips of the second are gone; again: those of the first (E6) · e2e.
- [ ] **AK10** A note added to one clip of a request; take back: refused, that clip is named, nothing removed. With the user's yes: all are gone (E6) · e2e.
- [ ] **AK11** One clip of a request renamed; take back, also with the yes: nothing removed, the place and the reason are named. The same after a project was loaded
      (E6) · e2e for the name, `npm test` for the load.
- [ ] **AK12** One clip of a request deleted; take back: the others are gone, the empty place is named (E6; D15) · e2e.
- [ ] **AK13** AK6, then take back: clips and both added scenes are gone, the project equals the one before (E7) · e2e.
- [ ] **AK14** AK6, then a clip of the user into one added scene, or a further scene added: take back removes the clips; a scene with a clip stays, and after a further
      scene all added ones stay; the answer says it (E7; D17) · e2e.

## Outcome

_After the build: for each expectation the proof or "not verified", findings, deviations._
