# 064 Lua reference for firmware 3.11: intent

**Kind:** improvement

- [x] Approved by the user (2026-12-29)

## Motivation

Our reference lists what a script can do on the MPC, and new features are planned with it. It still describes firmware 3.10, but my MPC runs
3.11. In one place it is wrong by now: it says that a script cannot read or write files, and since 3.11 there are functions for that. Whoever
relies on it drops ideas that may work.

## Result

The reference describes 3.11: what is new is in it, and each entry shows whether Akai documents it, whether we tried it, and where the two
disagree. When Akai publishes a new version of its documentation, one command brings the reference up to date.

## Not included

- Trying the new functions on the MPC: the reference says what Akai documents, not that it works. Trying is part of
  [040](../040-lua-api-probe/requirements.md).
- A list of our own, read from the MPC (the idea of [030](../030-own-list-of-lua-names/requirements.md), dropped for this spec). If a
  firmware comes without new documentation from Akai, the reference stays at the old version until then.
- New abilities of mpc-mate itself: only the documentation changes.

## Effort

Small: Akai's documentation is on the laptop already, almost all names are the same as in 3.10, and the MPC is not needed.
