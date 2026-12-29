# 043 Safer writing

**Area:** both · **Version:** v2 · **Depends on:** 008, 009, 035 · **Design:** –

## Goal

A refused write names the true reason, and the assistant sees which tracks exist.

## Open questions

Taken over from the follow-ups (2026-12-26), nothing decided. The point about longer clips is a spec of its own now:
[056](../056-longer-clips/requirements.md) (user, 2026-12-29).

### Script: checks before a write lose the reason of the MPC

Found in the review of 035 (user, 2026-12-25): the helper `read` in `src/mpc/mpcmate.lua` catches an error of the MPC and
returns `nil`, so the text of the error is lost. In the checks of `write_clip`, `track_named` and `take_back` an error then
looks like a missing value, e.g. "track unknown" for a track that exists. Nothing wrong is written, only the message
misleads. Wanted:

- The checks before the first change call the MPC directly, inside one shared `pcall`; an error becomes "failed, nothing
  changed" with the reason (`why`), as `make_clip` does it already.
- `read` stays where a missing value is an answer: in `state` (the other values still arrive), in `busy` (in doubt nothing
  is done) and while rolling back (a second error must not stop the cleaning up).

Open: does one track whose name cannot be read stop every write, or only a write whose track was not found (proposal)? A
change of its own, not part of 041 (user, 2026-12-26). Afterwards repeat on the device: writing, refusals, take back.

### The current state names only started clips, not all tracks

Found in the manual test of 035 (2026-12-20): `mpc-mate state` and the "in front of you" line name the selected track and
the clips that are started, so a track without a started clip (here `Lead`) does not appear, and the assistant cannot
tell from it which tracks exist. The track names came only from a refused `write` ("Tracks: …"). To talk over with the
user: should `state` also list the tracks (name and type, from `normalTracks`; the script knows both), and how long may
the line get with 8 to 64 tracks. Touches 009/D4 and the state line of 035.

## Requirements

_Open: outcome of the grill phase._

## Acceptance criteria

- [ ] To be set in the grill phase.

## Outcome

_After the build: findings, deviations._
