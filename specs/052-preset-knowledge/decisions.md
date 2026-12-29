# 052 Preset knowledge: decisions

## Challenge

- **Cheaper way?** Yes, as the first step: the user says it once, and it is kept per preset. The category from the file names of the presets
  comes along where the MPC has it; for the presets of Homage no source is known.
- **If we do nothing?** The user listens and explains again in every song (daily use, 2026-12-29).
- **Main risk:** it is open whether a preset can be played and recorded from outside at all; `mpc.exporter` crashed the app (006). A research
  before the second step.
- **Weak point:** a preset the user has changed no longer sounds as it was learned; whether the file says so reliably (`presetEdited`) is
  open.
- **Conflicts with something we decided?** None. [018](../018-song-notes/requirements.md) keeps notes per song, this per preset.
