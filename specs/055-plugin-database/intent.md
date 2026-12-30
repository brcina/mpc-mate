# 055 Plugin database: intent

**Kind:** feature

- [ ] Approved by the user

## Motivation

The assistant does not know the plugins of my MPC. On the drum synth it sees only a note such as "D-2" and does not know that a
hi-hat plays there, and it cannot tell what the knobs of a plugin do or how they are set. I have to explain it, again in every song.

## Expectations

- **E1** On the drum synth the assistant knows which drum a note plays ("D-2, hi-hat"), as it does for the pads of a drum kit. It takes
  that drum into account in its advice and can write a beat there when I speak of drums instead of notes. Where it does not know the
  drum, it says so and does not guess.
- **E2** I say something about a plugin or a preset once in the conversation ("this one has a rhythm of its own"). The assistant keeps it, says
  in one sentence what it has kept, and knows it in every song and every new conversation, also when the MPC is off.
- **E3** What I have said counts before what the tool has found out by itself. Only for the category the MPC counts first, mine
  fills the gap where it has none. The assistant can tell me where something comes from.
- **E4** I can ask what is kept about a plugin or a preset, correct it and have it deleted.
- **E5** What I say about a preset holds for that preset in every song. If I have changed the preset in a song, the assistant says that it
  may sound different here.
- **E6** For the drum synth the assistant can tell what the knobs that matter do and how they are set in my song.

## Not included

- Filling the collection by itself with how presets sound: that is [053](../053-learn-preset-sounds/intent.md).
- Facts that hold for one song only ("the 808 is in F"): that is [018](../018-song-notes/requirements.md).
- The knobs of other plugins, and all knobs of the drum synth.
- Turning knobs.
- Searching all presets of the MPC.

## Effort

Medium: the collection itself is small. The largest part is E6, finding out which value belongs to which knob takes tries on the MPC.
