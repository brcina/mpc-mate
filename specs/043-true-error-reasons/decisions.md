# 043 True error reasons: decisions

## Challenge

- **Only the reasons of errors** (user, 2026-12-29). Longer clips are now [056](../056-longer-clips/intent.md); the tracks in the current state are
  [058](../058-all-tracks-at-a-glance/intent.md).
- **Cheaper way?** None: the reason is lost in the script, so it has to be kept there.
- **If we do nothing?** Nothing wrong is written; only the messages mislead. This weighs more once 045, 048 and 049 write more.
- **Conflicts with something we decided?** None.

## Challenge again (2026-12-30)

Found when the requirements were to be written. Nothing here is decided.

- **The approval does not hold:** the intent is from 2026-12-29 and has no numbered expectations
  ([spec.md](../../docs/process/spec.md#approving-the-intent)). The card goes back to Intent. The two sentences of "Result" are now E1 and E3; E2 and
  E4 are new, proposed by the assistant.
- **Still worth it?** Yes. The code gives more wrong reasons than the follow-ups named
  ([table](requirements.md#where-the-reason-is-wrong-today)), and in one case the reason reaches the laptop and is dropped there.
- **Overlap:** a silent MPC belongs to [044](../044-ping-diagnosis/intent.md). [066](../066-take-back-full-history/requirements.md) rebuilds the check
  of the history in `take_back`; whoever is built second adapts to the other.

**Question for the user:** do E1 to E4 say what you want? If so, tick the box in [intent.md](intent.md).
