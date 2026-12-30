# 058 All tracks at a glance: decisions

## Challenge

- **A spec, not a follow-up** (user, 2026-12-29), taken out of [043](../043-true-error-reasons/intent.md).
- **Cheaper way?** The overview names every track already (008/D22), but it may need a new copy, and saving that blocks the screen for a
  moment.
- **If we do nothing?** The assistant asks for the overview, or learns the tracks from a refused write.
- **Weak point:** the answer is read often; with up to 64 tracks it can get long and cost tokens each time.
- **Conflicts with something we decided?** Touches 009/D4 and the state line of 035.

## Intent reopened (2026-12-30)

The approval of 2026-12-29 has no numbered expectations and does not hold any more
([spec.md](../../docs/process/spec.md#approving-the-intent)); the requirements were not written. The intent is rewritten with E1 to E4 and
waits for the user. From the old text: E1 and the first sentence of E3. New proposals of the assistant:

- **Also while the MPC plays, records or shows a dialog** (E2): the state is answered then already (009/D3), the overview is refused. This is
  where the list helps most.
- **No fitting track, or two with the same name** (E3): the script writes to the first track of that name it finds (`track_named` in
  `src/mpc/mpcmate.lua`), so a list with a name in it twice must lead to a question.
- **Nothing left out silently** (E4): follows 009/D3, what cannot be read is named as unknown.

Found by reading, nothing tried on the MPC:

- **Name and type of every track can be read without saving:** `mpc.tracks.normalTracks[i]` has `Name` and `Type`, `Count` says how many there
  are (SDK, `api-reference.md`). There are at most 128. The script reads names and types this way already when it writes.
- **Which plugin or preset is loaded is not among them.** `PluginPresetName` exists for the selected track only. So tracks with names
  like "Track 3" cannot be told apart by this list, only by the overview.
- **The type is that of the MPC:** a drum machine plugin reads `Plugin`, not drum. Whether CV is Melodic or Drum is not said either (048).
- **Length:** estimated, not measured, 5 to 10 tokens per track, so about 500 for 64 tracks. The transport allows about 500 kB.

Challenged again:

- **Is a list at every look too long?** Proposal: always list all of them, without a second request for it. The usual song has few tracks, and an
  assistant that has to ask for the list may leave it out and guess.
- **The overview names all tracks already** (008/D22), so its "In front of you" line should not repeat them, except when the copy is refused.
  To be settled in the requirements.
- **The tempo of the selected sequence** (follow-up in [requirements.md](requirements.md)) has nothing to do with the tracks. Proposal: not here, back to
  the follow-ups. The SDK describes `mpc.currentSequence.GetBPM()` for it, not tried.
