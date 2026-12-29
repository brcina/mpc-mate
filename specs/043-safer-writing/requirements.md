# 043 Safer writing

**Area:** both · **Version:** v2 · **Depends on:** 008, 009, 035 · **Design:** –

## Goal

A refused write names the true reason, the assistant sees which tracks exist, and longer clips can be written.

## Open questions

Taken over from the follow-ups (2026-12-26), nothing decided.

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

### Clips longer than 64 beats

Found in the review of 035 (user, 2026-12-25): `write` takes 1 to 64 beats; more is refused with a message, nothing is cut.
No technical reason is known, the limit comes from the old rule of at most 16 bars (008/D11). Proposal: drop it in the
tool (`MAX_BEATS`) and in the script (`well_formed`, 61440 pulses), the limit of 256 notes stays. Then try a clip of 128
beats on the MPC. The length of the sequence as a fixed length was talked about and is not proposed: a clip of 2 bars
shall loop in a sequence of 32; the assistant sees the lengths in the overview and can suggest one.
Daily use (2026-12-29): 16 bars were too short for a lead; wanted is no limit at all. With longer clips the 256 notes per
write may become the next limit; the number is a guess, so measure the time of a write with more notes in the same session.

## Requirements

_Open: outcome of the grill phase._

## Acceptance criteria

- [ ] To be set in the grill phase.

## Outcome

_After the build: findings, deviations._
