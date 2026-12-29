# 055 Plugin database: decisions

## Challenge

- **One database, filled by hand first, automatically later** (user, 2026-12-29). 052 (category) and 053 (sound) use the same one.
- **Cheaper way?** Only a table for the drum synth. It would be built again for 052 and 053.
- **If we do nothing?** The assistant misses the hi-hat of the drum synth, as in daily use (2026-12-29).
- **Weak point: upkeep.** It only grows if telling it is easy: in the conversation, and only for what is really used.
- **Weak point: source.** Each entry says where it comes from (user, MPC, measured). Proposal: the user's entry counts first. For the category of a
  preset it is the other way round, the MPC counts first (user, 2026-12-29, [052](../052-preset-category/decisions.md)).
- **Conflicts with something we decided?** None. Takes the point "DrumSynth marked as drum machine" out of 042.
- **Another way to look:** a screenshot of the MPC ([follow-up](../../FOLLOW-UPS.md#operate-the-screen-of-the-mpc-over-the-network)) could show the knobs of a plugin and the drum chosen. Only if
  file and API do not give it.
- **Stored on the laptop** (user, 2026-12-29): the collection lies on the laptop, not on the MPC. mpc-mate runs there, a new entry needs no write to the
  device, and the entries are there without the MPC.
- **The category fallback belongs here** (user, 2026-12-29): where the MPC has no category for a preset, the user can tell one. [052](../052-preset-category/decisions.md)
  is built first, without it, and brings the way to recognise a preset (plugin, name and number).
- **Searching all presets is not part of this** (user, 2026-12-29): it is read from the MPC, not told by the user, so it is a
  [follow-up](../../FOLLOW-UPS.md#search-the-presets-of-the-mpc).
