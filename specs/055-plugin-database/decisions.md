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

## Answers of the user (2026-12-30)

- **E1 to E5 are approved.** The knobs (old E6) are taken out and become a [follow-up](../../BACKLOG.md#knobs-of-a-plugin) for a spec of their own.
- **What the user says about a preset also holds in the song in which it was changed**, with the hint (E5).
- **The assistant also keeps what is explained in passing**, reports it in one sentence, and it can be deleted (E2, E4).

## Requirements

D1 is the user's; D2 to D14 are decided by the assistant, unless an entry names the user.

- **D1 No knobs in this spec** (user, 2026-12-30). — _because_ they cost the most and no finding of daily use asks for them. [061](../061-change-settings/intent.md)
  names this spec as the condition for the knobs of plugins; from now on that is the follow-up.
- **D2 The kind of each drum is read from the project, not told and not taken from a table per preset.** What cannot be read is unknown, not guessed. —
  _because_ the file has a parameter "Instrument" per drum ([research](requirements.md#research)), so it is right for every preset, also one of
  the user. Instead of: assuming the same order for all presets, which fits the four seen but would be wrong without a sign if one differs.
  The number of values is checked, as a firmware update may move them.
- **D3 The drum stands behind the note, with the number of the drum only if two drums would have the same name.** — _because_ the user asked for "D-2, hi-hat", and two hi-hats
  could not be told apart otherwise. All eight are listed in the overview, so that a beat can be written on drums that have no notes yet.
- **D4 Writing keeps note numbers; a note without a drum is written and named.** Follows 048/D2 and D13, replaces the "until 055" of 048/D4. Instead of:
  drums by name in the write. — _because_ the assistant has the list and names would be ambiguous with two hi-hats.
- **D5 Entries are sentences, plus two fixed kinds: category and name of a drum.** — _because_ the tool has to compare these two with what it reads itself (E3); everything else only
  the assistant reads. Each entry has a source from the start, so that 053 can add measured ones. No list is shipped: nobody would maintain it.
- **D6 Kept are lasting statements of the user about a plugin or preset, also in passing** (user, 2026-12-30). What is said about this song only is not, nor
  what the assistant concludes itself (assistant). — _because_ a wrong entry follows the user into every song, and a guess of the assistant would come back
  as the word of the user. Facts of a song belong to 018.
- **D7 A preset is plugin, name and category of the MPC, not its number.** The assistant passes on the category from the overview when keeping. — _because_ the number moves with an expansion (052/D9) and the name alone is not
  unique ("Spit Bass"). Without a category an entry holds for all of that name: rather shown once too often, with a remark, than lost. An unknown name is kept with a remark, not
  refused, as the MPC may be off or another song open.
  Instead of: the tool asking the MPC for the category while keeping, which would fail with the MPC off (E2). For the same reason an entry with a category is shown when the
  category of the preset is not known at that moment, with a remark; only another category of the MPC rules it out. The guesses of 052/D8 (`probably …`) do not count, as they
  name several presets.
- **D8 Correcting and deleting happen at once, the answer repeats the old text.** — _because_ the user has asked for it, and with the old text it can be
  kept again. No question per step, as in 046/D16. Numbers are never given again: an old "#4" from another conversation would otherwise delete the
  wrong entry without a question.
- **D9 Entries stand in the overview only, the hint about a changed preset only at entries of the preset.** — _because_ every conversation starts with the overview
  (004/D8), and repeating them costs tokens at every view. A plugin does not sound different because a preset was changed.
- **D10 The user goes first, except for the category** (user, 2026-12-29), and a contradiction stays visible. For `category User` the entry of the user counts, as announced in
  052/D7. — _because_ the assistant could not say where something comes from if only the winner were shown. For the names of drums it stays visible in the overview only: a told name ("open hi-hat") nearly always differs from
  the kind read, and both in every row of a grid would be noise.
- **D11 One file in the data folder of the user, not in the cache and not in the configuration.** Adds a third folder to 003/D13. — _because_ the cache may
  be deleted, and what was told cannot be made again; the configuration is written by hand. A damaged file is never overwritten, for the same reason.
- **D12 On a single drum synth plugin every note counts as its one drum.** — _because_ the plugin has only one, so a warning about notes without a drum would have no
  basis. Q4 checks it; if some notes are silent there, this decision is taken again before the design is finished.
- **D13 One category per preset and one name per drum, the new one replaces the old one; sentences stand side by side.** — _because_ the tool shows these two in the place of its own
  value and must know which one counts, and keeping in passing (D6) brings repetitions. Whether two sentences contradict each other only the assistant can judge, so it
  gets to see the earlier ones. Instead of: asking the user each time, which D8 rules out as well.
- **D14 What is kept but not in the song is announced in one line, not listed.** — _because_ E2 promises it for every new conversation, and an assistant that does not know of an entry
  does not ask for it. All texts in every overview would cost tokens without end as the collection grows (D9).

## Requirements review (2026-12-30)

13 findings, 9 real, 4 noise. Worked in: Q2 can stop E1 and then goes back to the user; where the category comes from and what holds without it (D7); entries outside
the song (D14); repetitions (D13); numbers (D8); single plugins (D12, Q4); where a told name stands (D10); an unknown drum in a conversation (AK21); the card
waits for 048. The intent is unchanged.
