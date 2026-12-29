# 045 Tidy clips and scenes: decisions

One entry per decision, numbered D1, D2, … and never renumbered: other files refer to them (`NNN/D1`). Short: what was
decided, what else was possible, why this one. Newest at the bottom. Older specs keep their decisions in
[requirements.md](requirements.md).

## D1 The clips carry the name of the scene

- **Decided:** Names of scenes stay out. The name of a clip holds the name of its scene, e.g. `Drums Chorus`, `Bass Chorus`
  (user, 2026-12-29).
- **Instead of:** tapping the name in the Row Settings window by script or over the network.
- **Because:** the Lua API cannot set the name of a scene ([API gaps](../../docs/api-gaps.md)), the rest is a hack.
- **Consequence:** the scene itself keeps its name until the user types it on the MPC. The pattern "part, then scene" is a
  proposal of the assistant, open for the grill phase.
