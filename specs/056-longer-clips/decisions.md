# 056 Longer clips: decisions

## Challenge

- **A spec of its own** (user, 2026-12-29): not part of 043 (messages) or 048 (track types), so that they can be worked on side by side.
- **Cheaper way?** Write several clips of 16 bars and play them one after the other. Clumsy, and not what the user wants.
- **If we do nothing?** Long parts have to be repeated or played in by hand (daily use, 2026-12-29).
- **Conflicts with something we decided?** Changes 008/D11 (1 to 16 bars). The 256 notes per write may become the next limit.
- **Many notes at once:** writing a part as a file could lift the limit of notes, see the input of [049](../049-change-notes-in-clips/requirements.md).

## Scope

Left to the assistant (user, 2026-12-30): keep it small, all notes of a part belong into one clip.

- **D1 The longest clip is 40 000 beats.** It replaces the limit of 64 beats, in the tool and in the script (changes 008/D11). Why: no technical reason for
  64 is known; 40 000 is the longest length measured (T1), more than five hours at 120 BPM. Enough and never reached in practice (user, 2026-12-30).
  Nothing above it is measured.
- **D2 The clip is as long as asked,** not as long as the sequence. Why: a clip of 2 bars shall loop in a sequence of 32; whoever wants the length of the sequence
  asks for it. The length is given, not counted from the notes: 32 bars with notes only in the first 8 are possible. Confirmed by the user, 2026-12-30: a free length is enough.
- **D3 The limit of notes per write stays for now.** It is raised only if a long clip on the MPC shows that more notes are needed and arrive in time. Why: writes
  of 256 notes already came close to the time for an answer ([BACKLOG.md](../../BACKLOG.md)).
  The measure is in T2 of [requirements.md](requirements.md#t2-how-many-notes-arrive-in-time-e1-d3).
- **D4 A limit of the MPC is reported as the MPC's.** If it raises an error, the script removes the clip and the answer gives the reason, as for every failed write
  (008/D17). If it shortens the clip in silence, the tool refuses anything above the length measured in T1 before it writes. Why: the script cannot read the
  length of a clip, and a saved copy after every write was given up for speed (035/D4). Up to 40 000 beats T1 saw neither an error nor a shorter clip. The number in the tool
  is the measured length (D1), not a known limit of the MPC.
- **D5 The protocol number goes up by one.** Why: an installed older script refuses more than 64 beats as a malformed request; the user has to be told
  that the script is outdated instead (AI requirements review).
- **D6 Built after 048.** Why: 048 changes the same places and its branch already compares clip lengths in the end-to-end test; and once the script with the new
  protocol number (D5) is on the MPC, a branch with the old number no longer reaches it ([design.md](design.md#what-depends-on-other-specs)).
- **D7 The check of AK6 does not fail before the code.** Why: one note more than allowed is refused already today (D3 keeps the limit). In the run before the
  code it is not reached either: the group "Long clips" stops at its first write (AK1).
