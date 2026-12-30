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

## Requirements phase (assistant, 2026-12-30)

- **D4 The overview lists every scene in use and every clip in it with its name, clips without audible notes included and marked.** Changes 012/D5
  for the overview: until now a clip without audible notes, and a scene with only such clips, is left out. Scenes without a clip and without a
  name of their own are summed up in one line. — _because_ E1 says all, and a clip left out reads as an empty slot.
- **D5 "Clips" are those of the clip matrix.** Arrange clips are not listed by name. — _because_ there is one per track and sequence, so sequence and
  track name it already; as 049/D16.
- **D6 A clip can be read by its name alone**, narrowed by track or scene if wanted. The whole name counts, upper and lower case do not. A name that
  only fits in part is never taken, but offered. — _because_ project names work the same way (003/D14); the assistant can choose from what is offered.
- **D7 If a name fits several, the tool returns the places and no notes**, for scenes as well. Changes 012/D13: until now the first scene with the name is
  taken without a word. A scene given as a figure is always the number, even if another scene is named "1". — _because_ of D2; default names are figures,
  and "scene 5" means the number.
- **D8 `write_clip` requires a name, for copies too.** Changes 008/D14: the tool no longer makes up "<track> copy", and a new clip no longer keeps the
  name the MPC gives. — _because_ only the assistant knows what it has written (E3).
- **D9 The assistant's names follow "part, then scene"** (045/D1), with a word on what is special if needed: `Bass Chorus`, `Bass Chorus octaves`. If the
  scene has only a default name, the word on what is special takes its place. It avoids names that exist already. These are rules in the tool
  description, not checks: a name from the user counts, even if it exists twice. — _because_ a check would need a copy before each write, which
  035/D4 dropped.
- **D10 Finding a moved clip means looking it up again by its name.** The tools remember no places; the assistant looks up before it names a place from
  earlier in the conversation or uses it for a write. — _because_ the assistant knows the old place from the conversation, and the
  copy shows the new one.
- **D11 A copy from before a command of the tool that changes the project is not used again**, also when the outcome of the command is unknown.
  Changes 007/D5. Today these are write and take back; it holds for later ones too (045, 049). — _because_ such a command can
  change what places and names do not show, e.g. notes (049) or colours (045). Moves by the user: D15.
- **D12 No check of the name in the script when a clip is copied.** `copyOf` keeps track and scene. — _because_ a wrong copy lands in an empty slot
  and can be taken back, and the look-up of D10 comes right before it with the present places (D15). What
  is left is a move between the look-up and the write.

## Requirements review (assistant, 2026-12-30)

8 findings, all real. Two led to a decision, one to a question for the user (Q2 in the requirements).

- **D13 A clip on an audio track is marked as a recording**, not as one in which no note plays. Asked for by name, it gives its place and says that it
  holds no notes. — _because_ "no note plays" reads as silent, and the recording is heard.
- **D14 A name that exists more than once does not prove a place.** The assistant compares what it knows of the clip, else it asks; a scene without a
  name of its own is found by its clips. No mark is kept per clip. — _because_ after a move another clip with the same name can lie at the old place,
  and the copy holds nothing else that tells copies apart.

## Answer to Q2 (user, 2026-12-30)

- **D15 Where clips and scenes lie now is asked from the script; the copy stays for the notes.** A copy younger than 30 s is used again only if its places and
  names are still the present ones, else a new one is taken, also when the script cannot say them. Changes 007/D5, and 007/D6 for places: they can be
  told while the MPC plays. — _because_ the user accepts the 30 s only if the API has nothing faster, and it has: a request takes about 50 ms (ADR 0012) and
  saves nothing, while a new copy for each look-up disturbs (047). The price is one more command in the script. Not measured yet for the whole matrix and for
  scene names (T1, T2); a bad result means more copies, not other expectations.

## Design phase (assistant, 2026-12-30)

- **D16 Without the USB cable a young copy is no longer used for the overview, a scene or a clip.** Changes 035 for `material`: until now a copy younger than 30 s
  needed no cable. The arrangement of a sequence still does not need one. — _because_ without the script nobody knows whether the places still hold (D15).
- **D17 A clip asked for by name gives its places in every case in which the MPC refuses a copy**: while it plays, records or shows a dialog. — _because_ the
  script can read them in all three, and the user is in the same situation. The requirements only ask for playing.
- **D18 A change is noted on this computer, the copy is not deleted.** — _because_ 048 reads the last copy for the pads of a drum kit, however old it is, and because
  the command line and the assistant are two programs that share the copy.
- **D19 The protocol stays 4.** An older script does not know the new question; the tool then takes a new copy each time. — _because_ of the same reason as in 048: with 5 the
  old script would refuse even the safety copy of `npm run e2e`.
