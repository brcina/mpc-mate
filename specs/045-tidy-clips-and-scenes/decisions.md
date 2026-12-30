# 045 Tidy clips and scenes: decisions

One entry per decision, numbered D1, D2, … and never renumbered: other files refer to them (`NNN/D1`). Short: what was
decided, what else was possible, why this one. Newest at the bottom. Older specs keep their decisions in
[requirements.md](requirements.md).

## Challenge

- **Cheaper way?** Doing it by hand on the MPC. Fine for one name, not for a whole song.
- **If we do nothing?** Nothing breaks; the names stay wrong, and talking about parts by name does not work well.
- **Conflicts with something we decided?** Yes: so far the assistant never touches clips of mine. This is the first time that it can
  delete my work, hence the safety copy.

## D1 The clips carry the name of the scene

- **Decided:** Names of scenes stay out. The name of a clip holds the name of its scene, e.g. `Drums Chorus`, `Bass Chorus`
  (user, 2026-12-29).
- **Instead of:** tapping the name in the Row Settings window by script or over the network.
- **Because:** the Lua API cannot set the name of a scene ([API gaps](../../docs/api-gaps.md)), the rest is a hack.
- **Consequence:** the scene itself keeps its name until the user types it on the MPC. The pattern is
  "part, then scene" (user, 2026-12-29).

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
- **Consequence:** the assistant deletes only what it made itself and what is still unchanged; otherwise it leaves it and says so (D10). A rename is taken
  back by setting the old name. What was deleted comes back only from the safety copy, or by Undo right afterwards by the user.

## D5 Any scene may be deleted after a yes (the yes: changed by D10)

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

## D7 Two scenes with the same name are told apart by their clips

- **Decided:** a copied scene keeps the name of its source; its clips get a number, e.g. `Drums Verse 2`, and the assistant names the
  number of the scene as well (user, 2026-12-29).
- **Instead of:** asking the user to rename the copy on the MPC each time.
- **Because:** a script cannot set the name (D1).

## D8 One yes for the whole list (the yes: changed by D10)

- **Decided:** the assistant shows everything it will rename, copy, move and delete as one list; after one yes, safety copy and all
  steps run (user, 2026-12-29).
- **Instead of:** a yes for each step.
- **Because:** tidying one song took about 15 steps in the first real case.
- **Consequence:** one list is one tidying in the sense of D6. If a step fails, the tool stops, says what was done and what
  not, and leaves the rest.

## D9 Only while the MPC stands still

- **Decided:** no tidying while the MPC plays or records, or with a dialog open (user, 2026-12-29).
- **Because:** the safety copy cannot be saved then anyway (007/D6).

## D10 No question before a change; deleting only on the user's word

- **Decided:** the assistant renames, copies and moves without asking first. The safety copy (D3) comes before, and afterwards it says briefly
  what it changed. It deletes a clip or a scene only when the user has told it to delete that one; then it does not ask again. What it
  would delete by its own judgement it only names (user, 2026-12-30). Changes D4, D5 and D8.
- **Instead of:** one yes for the whole list.
- **Because:** the user does not want to be asked. A changed clip is heard at once, a missing scene perhaps only days later, when its safety
  copy may already be gone (D6).
- **Consequence:** the safety copy is the only protection against a misunderstanding, so there is still no change without it.

## D11 "Tidy up" alone only names clips

- **Decided:** without further words the assistant only names clips that the user has not named. Names the user chose stay. Moving,
  copying, colouring and deleting happen on the user's word (user, 2026-12-30). Narrows D10.
- **Instead of:** moving and copying by its own judgement.
- **Because:** where a clip belongs is a musical decision. The user wants the assistant to have the tools.

## D12 The part comes from the scene or from the user

- **Decided:** a clip is named after its track and its part, e.g. `Bass Chorus`. The part is the name of the scene or what the user says;
  without both the clip is left and the assistant says so (user, 2026-12-30).
- **Instead of:** guessing the part from the notes.
- **Because:** a guessed name sounds sure and can be wrong, then the user does not find the part.

## D13 Colours belong to this spec

- **Decided:** the assistant can set the colour of a scene and of a track (user, 2026-12-30).
- **Instead of:** a colour per clip: a script cannot set it (SDK, `ui-assets/docs/colours.md`). Painting it over Live Control shows it on
  the screen only and is a hack.
- **Consequence:** `SetRowColour` and `SetTrackColour` are not tried on the device yet.

## D14 How to tidy up is the assistant's part, not the tool's

- **Decided:** the tool gives abilities and protection. What is named how, which names stay and when something is moved or deleted is
  decided by the assistant in the conversation; D11 and D12 are hints to it, what the user says counts more (user, 2026-12-30).
- **Instead of:** the rules as fixed behaviour of the tool.
- **Because:** they would be rigid, and the tool cannot tell whether the user typed a name or what the user said.
- **Consequence:** those rules are not guaranteed. The safety copy (D3) covers a mistake.
- **Also the assistant's part:** to delete only what the user told it to (D10) and to say afterwards what was changed and what not
  (user, 2026-12-30). Neither is an expectation of the tool.

## D15 Tracks can be renamed

- **Decided:** renaming tracks belongs to this spec (user, 2026-12-30).
- **Instead of:** leaving names of tracks out.
- **Because:** the name of a clip starts with the name of its track (D12).
- **Consequence:** `SetTrackName` is not tried on the device yet, nor what depends on the name of a track.

## Requirements (assistant, 2026-12-30)

- **D16 The safety copy is made as in 038, in a folder of its own on the internal drive.** — _because_ that way is proven: a renamed copy showed under Places > Internal and opened
  with its samples (user, 038/D9). Apart from the copies of the end-to-end test, or its runs would push out the user's. A copy the user has saved again is theirs and does not count as
  one of the three (as 038/D13). Amends [ADR 0009](../../docs/adr/0009-read-the-open-project-from-a-copy.md): a copy may stay on the MPC.
- **D17 A list that is refused leaves no safety copy.** — _because_ three refused lists in a row would push out the three copies that matter (D6).
- **D18 All places in a list mean the state before the list; the tool chooses the order.** — _because_ deleting or inserting a scene moves the numbers of the ones below, and a list that has to
  reckon with that goes wrong easily. Price: a list cannot use a place it frees itself, e.g. to swap two clips; that takes two lists.
- **D19 The whole list is checked before the first step.** Instead of stopping at the first bad step. — _because_ half a tidied song is worse than none, and most mistakes can be seen beforehand.
- **D20 What is compared is the content, not only the name.** A clip or scene in the list has to be as the assistant read it. — _because_ a name does not prove a place (051/D14; Berlin-32 has seven
  clips named `Chorus`). A change elsewhere in the song does not stop the list, or E7 would get in the way for no reason.
- **D21 The original of a moved clip goes only after the copy was read back and found equal.** — _because_ a script cannot read notes, so only a further copy of the project shows whether something was
  lost. Price: one more save per list that moves. Lists without a move do not pay it.
- **D22 A copied scene goes behind the last scene in use, unless the call names a place.** Instead of right behind its source. — _because_ then no scene gets another number. In use means: it has a clip or
  a name of its own. A colour alone does not count: Tuzla 1 has one on its empty scene 5.
- **D23 No command of its own for taking back.** The answer gives the old names, colours and places, and the assistant puts them back with another list. Settles D4: "only what is unchanged" is covered by
  D20. `take_back_clip` stays as it is for a clip just written (008/D15).
- **D24 A track does not get the name of another track.** — _because_ the project file points to tracks by name (SDK, project outline), and so do our commands.
- **D25 At least 1 GB has to be free on the internal drive.** — _because_ the largest samples folder seen has 470 MB (007). The figure is an estimate and a setting. The check afterwards
  that the copy is complete holds in any case.
- **D26 The answer names what differs in the other scene.** If the scenes have tempos of their own that differ, a moved clip can play at another speed; the tool says so and does not refuse. — _because_ the
  clip is the same, only its surroundings are not, and the user chose the place.

## Notes

- Taking back by deleting and the free room on the SSD came from the follow-ups (2026-12-29), see [requirements](requirements.md#input-for-the-grill-phase).
