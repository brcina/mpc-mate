# 053 Learn preset sounds: decisions

## Challenge

- **Two things, two specs** (user, 2026-12-29): see [052](../052-preset-category/decisions.md).
- **The tool measures, the assistant interprets** (user, 2026-12-29). Measuring costs no tokens and gives the same result every time; the
  assistant only reads a short line per preset.
- **Cheaper way?** The user says once how a preset sounds, and it is kept in the same collection. Works without recording and could be the first
  step.
- **If we do nothing?** The user listens and explains again in every song (daily use, 2026-12-29).
- **Main risk:** it is open whether a preset can be played and recorded from outside at all; `mpc.exporter` crashed the app (006). Research
  first.
- **Weak point:** a preset the user has changed no longer sounds as it was learned.
- **Conflicts with something we decided?** None. [018](../018-song-notes/requirements.md) keeps notes per song, this per preset.
