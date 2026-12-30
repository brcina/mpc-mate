# 055 Plugin database: decisions

## Challenge

- **One database, filled by hand first, automatically later** (user, 2026-12-29). 052 (category) and 053 (sound) use the same one.
- **Cheaper way?** Only a table for the drum synth. It would be built again for 052 and 053.
- **If we do nothing?** The assistant misses the hi-hat of the drum synth, as in daily use (2026-12-29).
- **Weak point: upkeep.** It only grows if telling it is easy: in the conversation, and only for what is really used.
- **Weak point: source.** Each entry says where it comes from (user, MPC, measured). Proposal: the user's entry counts first. For the category of a
  preset it is the other way round, the MPC counts first (user, 2026-12-29, [052](../052-preset-category/decisions.md)).
- **Conflicts with something we decided?** None. Takes the point "DrumSynth marked as drum machine" out of 042.
- **Another way to look:** a screenshot of the MPC ([follow-up](../../BACKLOG.md#operate-the-screen-of-the-mpc-over-the-network)) could show the knobs of a plugin and the drum chosen. Only if
  file and API do not give it.
- **Stored on the laptop** (user, 2026-12-29): the collection lies on the laptop, not on the MPC. mpc-mate runs there, a new entry needs no write to the
  device, and the entries are there without the MPC.
- **The category fallback belongs here** (user, 2026-12-29): where the MPC has no category for a preset, the user can tell one. [052](../052-preset-category/decisions.md)
  is built first, without it, and brings the way to recognise a preset (plugin, name and number).
- **Searching all presets is not part of this** (user, 2026-12-29): it is read from the MPC, not told by the user, so it is a
  [follow-up](../../BACKLOG.md#search-the-presets-of-the-mpc).

## Intent reopened (2026-12-30)

The approval of 2026-12-29 has no numbered expectations and does not hold any more
([spec.md](../../docs/process/spec.md#approving-the-intent)); the requirements were not written. The intent is rewritten with E1 to E6 and
waits for the user. From the old text or from decisions of the user: E1 (without writing), E2, E3, E6. New proposals of the assistant:

- **Writing by drum** in E1: [048](../048-write-on-every-track-type/decisions.md) D4 keeps note numbers on drum plugins only until this spec
  knows the sounds.
- **Seeing, correcting and deleting** (E4): otherwise something misheard stays in every song.
- **Changed presets** (E5): answers the open question in the requirements, for the preset and with a hint.
- **Knobs only for the drum synth** (E6): the old text left open for which plugins.

Challenged again:

- **The drum may not have to be told at all.** The drum synth `Multi` has eight drums, each with a setting "Model", the type of drum
  emulated (user guide 3.10, p. 441 to 443). If it is among the values in the project file, the tool reads the drum itself, also after the user has
  exchanged it. Not checked. Then the collection is needed for E2 to E5, no longer for E1.
- **Are the knobs (E6) worth it now?** They cost the most, and no finding of daily use asks for them (F16 is the hi-hat, F15 the sound of
  presets). Proposal: a spec of its own, once [061](../061-change-settings/intent.md) needs them.
- **Cheaper: the memory of the assistant itself?** It holds only for that one assistant and is not tied to the preset. The same reason as in
  [018](../018-song-notes/requirements.md).
