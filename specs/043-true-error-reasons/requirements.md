# 043 True error reasons

**Area:** both · **Version:** v2 · **Depends on:** 008, 009, 035 · **Design:** –

## Goal

A refused write names the true reason.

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

### Where the reason is wrong today

Read in the code on `main`, 2026-12-30; not tried on the MPC.

| What happens                                                       | What the user is told                           | Where                          |
| ------------------------------------------------------------------ | ----------------------------------------------- | ------------------------------ |
| Playing or recording cannot be read                                | a dialog or menu is open                        | `busy`                         |
| The list of tracks, or the name of the track, cannot be read       | no such track                                   | `track_named`                  |
| The type of the track cannot be read                               | not a plugin track                              | `write_clip`                   |
| The slot cannot be read                                            | it holds a clip                                 | `write_clip`                   |
| The clip to copy cannot be read                                    | there is no clip to copy                        | `write_clip`                   |
| The number of scenes or the history cannot be read before a write  | request malformed or history not readable       | `write_clip`                   |
| History, slot or notes cannot be read before taking back           | the history changed                             | `take_back`                    |
| The clip cannot be selected before taking back                     | look at the matrix, though nothing was changed  | `take_back`                    |
| Saving the copy fails, and the script sends the reason of the MPC  | saving failed, ask again; the reason is dropped | `takeCopy` in `src/channel.ts` |
| Saving takes longer than allowed                                   | saving failed                                   | `takeCopy`                     |
| Another project was loaded meanwhile (007/D9)                      | saving failed                                   | `parseCopy`, `src/source.ts`   |
| Fetching the copy fails over SSH, or the copy is cut or unreadable | saving failed; the `stderr` is dropped          | `parseCopy`, `src/source.ts`   |

Whether anything was changed (E3) is missing in the messages for an unknown track or scene, a slot that is taken, a wrong type of track, a
missing clip to copy, and a refused take back (`describeRefusal` in `src/messages.ts`).

### To find out on the MPC

Not tried: the MPC was in use by the build of 048.

- **T1 What does `Save` do when the drive is full?** The SDK only promises true or false, no reason. Either it returns false, raises an error, or
  returns true and leaves a cut file. Until then a full drive can only be told by looking at the free room over SSH, which
  [045](../045-tidy-clips-and-scenes/decisions.md)/D25 needs too. Open: how to try it without filling the user's drive.
- **T2 What does `Save` do when its folder is missing or cannot be written to?**

## Requirements

_Open: outcome of the grill phase._

## Acceptance criteria

- [ ] To be set in the grill phase.

## Outcome

_After the build: findings, deviations._

## Input for the grill phase

Moved from the follow-ups on 2026-12-29, nothing decided:

### 007: every device error becomes saving failed

007: every device error of the channel becomes `saving failed / ask again`, also lasting ones (`mkdir /nvme/mpc-mate`
fails, the SSD is full, `stat` fails). Add the `stderr` to the message or a reason of its own. (AI review of 007,
2026-12-20)
