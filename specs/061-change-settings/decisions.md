# 061 Change settings: decisions

## Challenge

- **After [060](../060-read-mix/intent.md)** (user, 2026-12-29): the assistant has to know a setting before it changes it.
- **Cheaper way?** The user turns the knob; for one setting that is quick. It pays off with several at once.
- **If we do nothing?** The assistant suggests, the user sets.
- **Weak point:** it changes something the user has set. So: ask first, name the old value, be able to put it back.
- **Conflicts with something we decided?** Nothing against it so far: ADR 0004 is about clips. A rule for settings is needed.
