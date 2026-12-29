# 051 Clips by name: decisions

## Challenge

- **Cheaper way?** Only tell the assistant to use names. Not enough: the overview shows no clip names, and a clip can only be asked for by
  its scene.
- **If we do nothing?** Mix-ups as in daily use (2026-12-29): the assistant spoke of scene 5, the clip lay in scene 3.
- **Weak point:** names are not unique, copies keep the name of the original. If a name fits several clips, the assistant has to name track and
  scene as well.
- **Conflicts with something we decided?** Changes the decision on names in 012 and makes `name` in `write_clip` (008) required. Takes up the
  follow-ups "Show all scene and clip names in the overview" and "Written clip found in another scene".
