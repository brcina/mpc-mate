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

## Challenge again (2026-12-30)

Found when the requirements were to be written. Nothing here is decided.

- **The approval does not hold:** the intent is from 2026-12-29 and has no numbered expectations
  ([spec.md](../../docs/process/spec.md#approving-the-intent)). The card goes back to Intent. E1 to E3 are the old "Result", E5 is the point
  "Platforms" above with the cost added. New, proposed by the assistant: "a movement or rhythm of its own" in E2 (from the motivation of
  [053](../053-learn-preset-sounds/intent.md)) and E4 (what [010](../010-mixdown-analysis/requirements.md) asks for).
- **Still worth it?** Yes. 053 and 010 still wait for the same answer, and nothing built since measures more than level, starts and end.
- **What has changed:** recording by hand is probably not needed any more. Since [065](../065-e2e-screenshot/requirements.md) the end-to-end test
  records the main output of the MPC over the network as uncompressed 16-bit sound and names gaps. Not tried for this purpose. It hears the
  whole output, so a sound has to play alone, and effects on the way out are part of it.
- **For 053:** the same way could settle its main risk, recording. To be looked at there.
- **Weak point:** three sounds show whether a tool is usable, not how often it is wrong. Sounds with a known answer (a made-up tone of known pitch
  and length) can be added on the laptop, without the user.
- **The candidates are still unchecked.** The licence counts too: this repo is MIT and public.

**Questions for the user:**

1. Do E1 to E5 say what you want? If so, tick the box in [intent.md](intent.md).
2. Keep the whole mix (E4) in here? Proposal: yes. It costs one more recording, and otherwise 010 might need a second tool.
3. May the tool need a second language such as Python on the laptop? Proposal: yes, if it is clearly better, and only for those who
   use the measuring. Otherwise one that fits [ADR 0002](../../docs/adr/0002-typescript-node-no-build.md) is taken.
4. Which sounds? Proposal: the assistant picks a bass, a pad and a pluck in the test project. If you want certain presets, name them.
