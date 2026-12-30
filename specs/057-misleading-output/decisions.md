# 057 Misleading output: decisions

## Challenge

- **A spec of its own** (user, 2026-12-29), taken out of [042](../042-key-of-tuned-pads/intent.md): it needs no device and should not wait for it.
- **Cheaper way?** Explain both in the description of the tool. That costs tokens in every conversation and is overlooked more easily.
- **If we do nothing?** Both misreadings came up in tests (2026-11-30 and 2026-12-11) and can happen again.
- **Conflicts with something we decided?** Changes the format of notes from 012.

## Intent reopened (2026-12-30)

The approval of 2026-12-29 has no numbered expectations and does not hold any more
([spec.md](../../docs/process/spec.md#approving-the-intent)); the requirements were not written. The intent is rewritten with E1 to E5 and
waits for the user. From the old text: E1, E2, E3 and the first half of E5. New proposals of the assistant:

- **The instrument as a third source** in E2: the shift adds up track, sequence and the Global transpose of a keygroup (015/D1), the old text named
  only two.
- **An unreadable key in the name of a scene** (E4): from the follow-ups in [requirements.md](requirements.md). The overview shows it for a sequence, but
  not for a scene.
- **The name on the MPC** in E5: the project file stores roots with sharps, and the user guide 3.10.1 gives "A–G#" as the range of a key. That the
  screen names notes with sharps too is likely, not checked. Without the second name the user would look for an Eb that the MPC does not show.
- **Only in a key that is set** (E5): with an estimate alone the names stay as they are today, since the estimate may be wrong.

Challenged again:

- **Is E5 worth it?** It is the largest part, as notes, chords, scales and pitch classes are named in several places. It helps only in keys written
  with flats. Proposal: keep it. The cheaper way, spelling only the scale in the key line, would leave Eb there and D# in the notes below it, which is a new
  misreading.
- **A likely cause for E3:** the line above the notes of a track says `sounds like D# minor`, without the word "estimate" (`src/render.ts`,
  `renderMelodic`). The instructions call the estimate a hint already, and the tests of 024 still found it taken for the key.
- **Pad Perform cannot say E flat.** The key arrives as `D# Major`, which nobody writes that way. Open for the user: read it as E flat major?
- **Writing is not touched:** `write_clip` takes note numbers, not names.
