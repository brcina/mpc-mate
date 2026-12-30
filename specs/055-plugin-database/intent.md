# 055 Plugin database: intent

**Kind:** feature

- [x] Approved by the user (2026-12-30, with E6 taken out)

## Motivation

The assistant does not know the plugins of my MPC. On the drum synth it sees only a note such as "D-2" and does not know that a
hi-hat plays there. I have to explain it, again in every song.

## Expectations

- **E1** On the drum synth the assistant knows which drum a note plays ("D-2, hi-hat"), as it does for the pads of a drum kit. It takes
  that drum into account in its advice and can write a beat there when I speak of drums instead of notes. Where it does not know the
  drum, it says so and does not guess.
- **E2** I say something about a plugin or a preset once in the conversation ("this one has a rhythm of its own"), also only in passing. The
  assistant keeps it without being asked to, says in one sentence what it has kept, and knows it in every song and every new conversation,
  also when the MPC is off.
- **E3** What I have said counts before what the tool has found out by itself. Only for the category the MPC counts first, mine
  fills the gap where it has none. The assistant can tell me where something comes from.
- **E4** I can ask what is kept about a plugin or a preset, correct it and have it deleted.
- **E5** What I say about a preset holds for that preset in every song. If I have changed the preset in a song, the assistant says that it
  may sound different here.

## Not included

- Filling the collection by itself with how presets sound: that is [053](../053-learn-preset-sounds/intent.md).
- Facts that hold for one song only ("the 808 is in F"): that is [018](../018-song-notes/requirements.md).
- What the knobs of a plugin do and how they are set, also on the drum synth: a spec of its own later
  ([follow-up](../../BACKLOG.md#knobs-of-a-plugin)).
- Searching all presets of the MPC.

## Effort

Medium: the collection itself is small. The open part is E1, whether the tool can read the drums of the drum synth itself takes tries on the MPC.
