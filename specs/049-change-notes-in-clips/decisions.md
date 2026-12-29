# 049 Change notes in clips: decisions

## Challenge

- **Cheaper way?** The assistant can read a clip and write a thinned-out version note by note already, on plugin tracks. It is slow, and the
  new clip has no automation.
- **If we do nothing?** The user deletes and changes notes by hand on the MPC (daily use, 2026-12-29).
- **What happens to the original?** It stays, or is replaced if the user wants that (user, 2026-12-29).
- **Can a copy be edited, so that the automation stays?** (user, 2026-12-29) `CopyClip` copies notes, length and loop; automation was not
  checked. Notes of the copy cannot be changed directly: the functions that change or delete want the string of the event,
  and the API gives it only for notes it has just made. Possible way, not tried: Q10 in
  [040](../040-lua-api-probe/requirements.md).
- **Conflicts with something we decided?** Replacing the original changes
  [ADR 0004](../../docs/adr/0004-write-only-to-new-clips.md) (existing clips are never modified) and needs a new ADR: only after a yes of the
  user, with a safety copy as in 045.
