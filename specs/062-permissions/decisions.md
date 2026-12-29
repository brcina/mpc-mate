# 062 Permissions: decisions

## Challenge

- **Like the permission system of Claude Code, in the tool** (user, 2026-12-29): it lasts over sessions and can be set per project.
- **Cheaper way?** Leave it to the permission prompt of Claude Code. It knows only whole tools, not "rename yes, delete no", nothing of the song that
  is open, and it is switched off in auto mode.
- **If we do nothing?** 045, 049 and 061 each build a question of their own, or the user is asked about everything.
- **One for all:** 045, 049, 050 and 061 use it, so it is settled before the first of them is built. Exception: 049 is built without it and
  always asks until then (user, 2026-12-30, [049](../049-change-notes-in-clips/decisions.md)/D13).
- **Weak point:** the assistant can run commands on the laptop and could change a settings file. How a yes of the user is told apart from one the
  assistant claims is the main question of the requirements.
- **Conflicts with something we decided?** Touches 045/D5 and D8 (a yes per scene, one yes per list): these become the default. The rule itself
  probably needs an ADR.
