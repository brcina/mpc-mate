# 045 Tidy clips and scenes: decisions

One entry per decision, numbered D1, D2, … and never renumbered: other files refer to them (`NNN/D1`). Short: what was
decided, what else was possible, why this one. Newest at the bottom. Older specs keep their decisions in
[requirements.md](requirements.md).

## D1 The clips carry the name of the scene

- **Decided:** Names of scenes stay out. The name of a clip holds the name of its scene, e.g. `Drums Chorus`, `Bass Chorus`
  (user, 2026-12-29).
- **Instead of:** tapping the name in the Row Settings window by script or over the network.
- **Because:** the Lua API cannot set the name of a scene ([API gaps](../../docs/api-gaps.md)), the rest is a hack.
- **Consequence:** the scene itself keeps its name until the user types it on the MPC. The pattern "part, then scene" is a
  proposal of the assistant, open for the grill phase.

## D2 Moving clips belongs to this spec

- **Decided:** the assistant can move a clip into another scene, besides renaming clips, copying scenes and deleting (user, 2026-12-29).
- **Instead of:** leaving it out until later, as the assistant proposed.
- **Because:** the user needs it; the safety copy (D3) covers the risk.
- **Consequence:** the API has no move: copy the clip, check the copy, then delete the original. Never onto an occupied slot.

## D3 A safety copy before anything is changed

- **Decided:** before the assistant tidies up, it saves a safety copy of the open project (user, 2026-12-29).
- **Instead of:** relying on Undo, or on the copy that reading takes: that one is deleted from the MPC as soon as the laptop has it.
- **Because:** moving and deleting touch the work of the user.
- **Consequence:** no copy, no change: if saving fails, nothing is done. Where it lies, how many are kept and how it is restored
  is open.

## D4 Take back by deleting, not by Undo

- **Decided:** a scene or a clip that the assistant made is taken back by deleting it, not by going back in the undo history (user,
  2026-12-29).
- **Instead of:** `UndoToIndex` as in `take_back_clip` (008/D15).
- **Because:** Undo works only as long as nothing else was done, and would take changes of the user along.
- **Consequence:** the assistant deletes only what it made itself and what is still unchanged; otherwise it asks. A rename is taken
  back by setting the old name. What was deleted comes back only from the safety copy, or by Undo right afterwards by the user.

## D5 Any scene may be deleted after a yes

- **Decided:** the assistant may delete any scene once the user has said yes to it (user, 2026-12-29).
- **Instead of:** only scenes whose clips all lie in another scene with the same notes.
- **Because:** the safety copy (D3) covers a mistake.
- **Consequence:** before it asks, the assistant says which clips of the scene exist nowhere else.

## D6 One safety copy per tidying, the last three are kept

- **Decided:** one safety copy before each tidying, not before each step, in a folder of its own with the date in its name; the last
  three are kept (user, 2026-12-29).
- **Instead of:** one per step, or keeping all.
- **Because:** saving blocks the MPC for a moment, and a copy with samples can take 100 to 470 MB.
- **Consequence:** the oldest is deleted when a fourth is made; only copies the tool made itself are ever deleted.
