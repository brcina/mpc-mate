# 060 Read the mix: decisions

## Challenge

- **Read first, change later** (user, 2026-12-29): reading is this spec, changing is [061](../061-change-settings/intent.md).
- **The real dB, not only the position of the fader** (user, 2026-12-29). A quiet sample stays quiet with the fader up, so the setting alone
  misleads.
- **Cheaper way?** Only the settings: volume and pan are read from the project file already, but not shown to the assistant. Useful as the
  first step.
- **If we do nothing?** Advice on the mix stays guesswork.
- **Weak points:** the real level needs the song to play and a way to measure each track; the same question as recording in
  [053](../053-learn-preset-sounds/decisions.md), and the measuring tool comes from [054](../054-sound-analysis-tools/intent.md). Shown only when the
  talk is about the mix, or it costs tokens in every answer.
- **Conflicts with something we decided?** 008/D22 left the volumes out of the overview; they need a place of their own.
