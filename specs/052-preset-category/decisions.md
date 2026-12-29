# 052 Preset category: decisions

## Challenge

- **Two things, two specs** (user, 2026-12-29): looking up the category by the name of the preset, as the MPC does, is one; playing presets
  and building a database is the other ([053](../053-learn-preset-sounds/intent.md)).
- **Cheaper way?** Only the plugins whose category is in the file name of the preset. The preset that raised the wish is one of Homage, where no
  source is known yet; that is a question for the requirements.
- **If we do nothing?** The assistant asks or guesses (daily use, 2026-12-29).
- **Conflicts with something we decided?** None.
- **Plugin database** (user, 2026-12-29): where the MPC has no category, the entry of the user from [055](../055-plugin-database/intent.md)
  counts. So 055 comes first. (Replaced the same day, see "052 before 055".)
- **Another way to look:** a screenshot of the MPC ([follow-up](../../FOLLOW-UPS.md#operate-the-screen-of-the-mpc-over-the-network)) could show the category of a preset in the browser. Only if
  file and API do not give it.
- **What is read from the MPC wins** (user, 2026-12-29): if the MPC has a category for a preset, it counts, also when the user has an entry of
  their own in 055. The entry of the user only fills the gap.
- **052 before 055** (user, 2026-12-29): the MPC has a category for nearly every instrument preset (at most 2 without one per plugin, except
  Fabric Piano, Fabric Electric Piano and Flex Beat Player), so there is little for an entry of the user to fill. That fallback moves to
  055; until then such a sound is shown with an unknown category. The intent was changed for this and approved again.

## Requirements

- **Looked up on the MPC, no list on the laptop** (user, 2026-12-29): the category is read from the file names over SSH when a song is shown, only
  for the plugins in that song. A list kept on the laptop has little use: without the MPC there is no song to show either, except a local
  `.xpj`, whose categories are unknown then. It would also be outdated after a new plugin or expansion. A list of all presets comes with the
  [preset search](../../FOLLOW-UPS.md#search-the-presets-of-the-mpc), if at all.
- **Not over the Lua API:** it gives names of presets without a category, only for the selected track.
- **If Akai completes `mpc.filesystem`** (the user expects it, 2026-12-29): the functions in the SDK are `Read`, `Write`, `Delete` and
  `FileSizeMB`, none lists a folder. So SSH stays, unless a later version brings one.
- **Instruments only, effects later** (user, 2026-12-29): most effects have no category, and those that have one say what the preset is meant for
  ("Drums"), not what the sound is. The way is the same, so effects can be added without rebuilding.
