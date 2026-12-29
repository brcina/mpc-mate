# 053 Learn preset sounds: decisions

## Challenge

- **Two things, two specs** (user, 2026-12-29): see [052](../052-preset-category/decisions.md).
- **The tool measures, the assistant interprets** (user, 2026-12-29). Measuring costs no tokens and gives the same result every time; the
  assistant only reads a short line per preset.
- **Cheaper way?** The user says once how a preset sounds, and it is kept in the same collection. Works without recording and could be the first
  step.
- **If we do nothing?** The user listens and explains again in every song (daily use, 2026-12-29).
- **Main risk: recording, not playing** (user, 2026-12-29). Playing should work, as the tool is connected over USB MIDI like any controller;
  not tried yet. Ways to record, none checked, in the order in which the research tries them:
  1. Sound over USB to the laptop, if the MPC offers it. Nothing to install.
  2. The MPC records itself, and the file is fetched over SSH. Open: can a script start it, and the recording lands in the project.
  3. A plugin of our own on the track (idea of the user), with the official SDK. It hears only this sound and could measure by itself,
     but has to be built, installed and maintained, and a fault can crash the app.
- **Open:** only the preset loaded on the track can be played. Going through many presets needs a way to switch them from outside.
- **Weak point:** a preset the user has changed no longer sounds as it was learned.
- **Conflicts with something we decided?** None. [018](../018-song-notes/requirements.md) keeps notes per song, this per preset.
- **Fills the plugin database** ([055](../055-plugin-database/intent.md)) automatically instead of a collection of its own (user, 2026-12-29).
- **Found by reading, not tried** (2026-12-29): the SDK names USB audio to a computer for the MPC Live III, which makes the first way to record
  likely. The API can load the next preset and give the names of presets without loading them, which would answer the open point about
  switching. The values in the plugin state could show whether a preset was changed.
