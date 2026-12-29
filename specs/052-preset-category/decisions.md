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
  Fabric Piano, Fabric Electric Piano and Flex Beat Player; Ring The Alarm has none either, not checked whether it is an instrument), so there is little for an entry of the user to fill. That fallback moves to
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

The entries D1 to D9 sum up the rules for the build. D1, D7, D8 and D9 are decisions of the user; D2 to D6 come from the device test and the
requirements review (2026-12-29) and are proposals of the assistant.

## D1 Looked up on the MPC each time

- **Decided:** the file names are read over SSH when a song is shown, only for its instrument plugins; no list on the laptop (user, 2026-12-29).
- **Because:** see above; the measured 0.1–0.2 s need no cache.

## D2 Number and name have to lead to the same file

- **Decided:** `programNumber` is the position, counted from 0, among the `.xpl` files of the factory presets in name order (`INIT.xpl` after the
  numbered ones), followed by those of the expansion. The category counts only if the file there has exactly the name of the preset.
- **Instead of:** the name alone (ambiguous, "Spit Bass" of Jura; a preset of the user can have the name of a factory preset), or the name as a
  second way when the number does not fit.
- **Because:** no category is better than a wrong one. A wrong one stays possible only if positions have shifted and a preset of the same name
  lies exactly there.

## D3 Written as in the file name

- **Decided:** everything between the number and the name, unchanged.
- **Instead of:** one spelling for all, or leaving out `Preview`.
- **Because:** nothing to maintain. For `Icicle-Lead` the SDK speaks of a group and a folder; how the screen shows them is not checked.

## D4 "None" and "not looked up" are different

- **Decided:** `category unknown` means that the MPC was asked and gave none. If it was not asked, one line gives the reason. A local `.xpj` is
  never looked up.
- **Because:** otherwise the assistant would say the MPC has none although nobody looked. A local file does not contact the MPC today, and it may
  come from another device.

## D5 The assistant does not guess

- **Decided:** the instructions of the MCP server change: the category counts, not the name.
- **Because:** today they call the name a hint at the role, against E2.

## D6 Live state without category

- **Decided:** "In front of you" and the live state stay as they are.
- **Instead of:** having the script send the number too (`PluginPresetIndex` exists in the API).
- **Because:** the track list of the song has the category; the script need not change for it.

## D7 Presets of the user: "User" and a guess from the name

- **Decided** (user, 2026-12-29): `category User`, as on the MPC, plus a quick match of the name to the category it could belong to.
- **How** (proposal of the assistant): mpc-mate shows only `category User`; the assistant makes the guess and says that it is one. A preset
  is one of the user if its number lies behind the factory and expansion presets and its file is in the folder of the user's presets.
- **Instead of:** `category unknown (own preset)` (recommended by the assistant), or matching the words in mpc-mate: that needs a word list,
  and the assistant understands names such as "Sub Thing" better.
- **Because:** "User" alone does not tell the sound, and the user chose the name, so it says more than that of a factory preset.
- **Consequence:** the intent changed and is approved again. An entry of the user in [055](../055-plugin-database/intent.md) will replace the guess.

## D8 The same name elsewhere is an assumption

- **Decided** (user, 2026-12-29): if the preset stands somewhere else in a category, an assumption may be made from it.
- **How** (proposal of the assistant): only among the presets of the same plugin, exactly the same name, shown as `probably …` with all
  categories found, without `Preview`. For presets of the user and when number and name do not fit (D2). A preset that was found but has no
  category stays `category unknown`, as the intent says.
- **Instead of:** searching all plugins: the same name there is another sound, and all folders would have to be read.
- **Because:** it costs nothing, the names are read anyway, and it is a better hint than the wording of the name.

## D9 A collision is noticed and resolved

- **Decided** (user, 2026-12-30): if number and name collide, for example because a new expansion has moved the numbers, mpc-mate notices
  it and tries to refresh. Replaces the last part of D2 and the second case of D8.
- **How** (proposal of the assistant): it looks for the name among all presets of the plugin, those of the user included. Exactly one file:
  found, its category is shown without `probably`. Several: `category unknown, probably …`. None: `category unknown`.
- **Instead of:** taking a new copy of the project: the file names are read fresh at every view and the copy is at most 30 seconds old, so
  only the number stored in the song can be out of date. Correcting it there would be a write to the song.
- **Because:** a name that exists once in the plugin leaves no doubt which preset is meant, unless the right one was deleted.
- **The user is told** (user, 2026-12-30): one line in the result names the presets concerned and what came of it; the assistant passes it on,
  once per conversation, as the line comes back at every view as long as the song holds the old number.
