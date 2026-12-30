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

## Challenge again (2026-12-30)

Found when the requirements were to be written. Nothing here is decided; the questions are for the user.

- **The approval does not hold:** the intent is from 2026-12-29 and has no numbered expectations
  ([spec.md](../../docs/process/spec.md#approving-the-intent)). The card goes back to Intent.
- **The reason for it has changed.** The intent says "I do not want it to do that unasked". One day later the user decided the opposite for changes: the
  assistant changes without asking, after a safety copy, and deletes only on the user's word
  ([045](../045-tidy-clips-and-scenes/decisions.md)/D10, [049](../049-change-notes-in-clips/decisions.md)/D14). The point "049 always asks until then"
  above is replaced by 049/D14.
- **What would be left of 062:** "never" (a song or a kind of action is off limits), and a rule per song. Nobody has named a case for it since.
- **The weak point stays.** A rule in the tool prevents mistakes of the assistant. It does not stop an assistant that runs commands on the laptop and
  changes the file with the rules.
- **Who waits:** 045, 050 and 061 depend on 062 on the board. 045 has its own rule (D10). The intents of 050 and 061 still demand a yes, also from
  2026-12-29 and without numbers.

**Proposal of the assistant: park 062.** The rule is written once, as an ADR that replaces
[ADR 0004](../../docs/adr/0004-write-only-to-new-clips.md): change without asking after a safety copy, delete only on the user's word, say
afterwards what was changed. — _because_ it covers what the user has decided, needs no settings, and frees three specs. The price: no song can be
locked, and the rule holds only because the assistant keeps to it.

**Questions for the user**

1. Park 062 and write the ADR instead?
2. If not: which song or which kind of action should be off limits or ask first, and is protection against mistakes enough?
3. Does "change without asking" also hold for settings (061) and for movements the user recorded (050)?
