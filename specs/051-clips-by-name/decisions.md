# 051 Clips by name: decisions

## Challenge

- **Cheaper way?** Only tell the assistant to use names. Not enough: the overview shows no clip names, and a clip can only be asked for by
  its scene.
- **If we do nothing?** Mix-ups as in daily use (2026-12-29): the assistant spoke of scene 5, the clip lay in scene 3.
- **Weak point:** names are not unique, copies keep the name of the original. If a name fits several clips, the assistant has to name track and
  scene as well.
- **Conflicts with something we decided?** Changes the decision on names in 012 and makes `name` in `write_clip` (008) required. Takes up the
  follow-ups "Show all scene and clip names in the overview" and "Written clip found in another scene".

## Grill phase (user, 2026-12-30)

- **D1 The assistant chooses the names of the clips it writes, without asking**; a name from the user counts. — _because_ the user does not want to
  be asked (049/D14).
- **D2 When a name fits several clips or scenes, the assistant asks which one.** — _because_ otherwise it may hit the wrong one. An exception to
  changing without asking.
- **D3 Scene names are included**, not only clip names. — _because_ the MPC has them and the user talks about parts by name.
