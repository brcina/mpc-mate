# 047 Reading undisturbed: decisions

## Challenge

- **Cheaper way?** A higher `copyMaxAgeSeconds` is only a setting, but then the assistant sees an old state more often without
  knowing it.
- **If we do nothing?** Every question about the content can block the screen, and the music has to stop for it (daily use,
  2026-12-29).
- **While the MPC plays:** the last copy is used and its age is named, instead of saving during playback (user, 2026-12-29).
- **A hash per clip** (idea of the user, 2026-12-29) shows exactly which clips differ between two copies. It cannot replace
  the copy: the script cannot read the notes of a clip, so it cannot build the hash on the MPC. Whether a new copy is needed has to
  come from a sign of the running app, such as the number of undo steps (Q4 in
  [040](../040-lua-api-probe/requirements.md)). In doubt the state counts as changed.
- **Conflicts with something we decided?** Changes 007/D6, which refuses to read while the MPC plays. Takes up the follow-ups
  "Save a copy only when something changed", "Read notes while the MPC plays" and "State id in the source line". The way without
  any copy stays in [029](../029-read-notes-from-app/requirements.md); if it works, most of this is no longer needed.
- **029 first** (user, 2026-12-29). If the notes can be read live, the hash per clip can be made without a copy, and only what the
  live way does not give still needs one.
