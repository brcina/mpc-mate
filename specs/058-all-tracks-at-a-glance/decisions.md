# 058 All tracks at a glance: decisions

## Challenge

- **A spec, not a follow-up** (user, 2026-12-29), taken out of [043](../043-true-error-reasons/intent.md).
- **Cheaper way?** The overview names every track already (008/D22), but it may need a new copy, and saving that blocks the screen for a
  moment.
- **If we do nothing?** The assistant asks for the overview, or learns the tracks from a refused write.
- **Weak point:** the answer is read often; with up to 64 tracks it can get long and cost tokens each time.
- **Conflicts with something we decided?** Touches 009/D4 and the state line of 035.
