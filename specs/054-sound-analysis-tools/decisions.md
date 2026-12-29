# 054 Sound analysis tools: decisions

## Challenge

- **Why a spec of its own?** Two specs wait for the same answer: 053 (sound of presets) and 010 (mixdown).
- **Platforms:** Linux is a must, macOS and Windows are a wish (user, 2026-12-29). Between equally good tools the one that runs everywhere
  is taken.
- **Cheaper way?** Measure a few simple values ourselves. Only if no tool fits, or if one brings far more along than we need.
- **If we do nothing?** 053 and 010 would each choose a tool on their own.
- **Candidates, from memory, not checked:** librosa (Python), Essentia (C++ and Python), Meyda (JavaScript), ffmpeg. To compare: what they
  measure, platforms, license, and what they add to the project (a second language).
- **Conflicts with something we decided?** Perhaps [ADR 0002](../../docs/adr/0002-typescript-node-no-build.md) (TypeScript, few
  dependencies), if the best tool needs Python.
