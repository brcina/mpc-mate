# 052 Preset category: decisions

## Challenge

- **Two things, two specs** (user, 2026-12-29): looking up the category by the name of the preset, as the MPC does, is one; playing presets
  and building a database is the other ([053](../053-learn-preset-sounds/intent.md)).
- **Cheaper way?** Only the plugins whose category is in the file name of the preset. The preset that raised the wish is one of Homage, where no
  source is known yet; that is a question for the requirements.
- **If we do nothing?** The assistant asks or guesses (daily use, 2026-12-29).
- **Conflicts with something we decided?** None.
- **Plugin database** (user, 2026-12-29): where the MPC has no category, the entry of the user from [055](../055-plugin-database/intent.md)
  counts. So 055 comes first.
- **Another way to look:** a screenshot of the MPC ([follow-up](../../FOLLOW-UPS.md#operate-the-screen-of-the-mpc-over-the-network)) could show the category of a preset in the browser. Only if
  file and API do not give it.
- **What is read from the MPC wins** (user, 2026-12-29): if the MPC has a category for a preset, it counts, also when the user has an entry of
  their own in 055. The entry of the user only fills the gap.
