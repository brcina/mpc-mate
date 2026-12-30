# 060 Read the mix: decisions

## Challenge

- **Read first, change later** (user, 2026-12-29): reading is this spec, changing is [061](../061-change-settings/intent.md).
- **The real dB, not only the position of the fader** (user, 2026-12-29). A quiet sample stays quiet with the fader up, so the setting alone
  misleads.
- **Cheaper way?** Only the settings, as the first step. Corrected on 2026-12-30: the volume and pan our code reads (`track.volume`,
  `track.pan`) are not the fader; see below.
- **If we do nothing?** Advice on the mix stays guesswork.
- **Weak points:** the real level needs the song to play and a way to measure each track; the same question as recording in
  [053](../053-learn-preset-sounds/decisions.md), and the measuring tool comes from [054](../054-sound-analysis-tools/intent.md). Shown only when the
  talk is about the mix, or it costs tokens in every answer.
- **Conflicts with something we decided?** 008/D22 left the volumes out of the overview; they need a place of their own.

## Looked up before the new intent (2026-12-30, laptop only, nothing tried on the MPC)

- **The fader is `program.mixable.volume`.** In a copy of a song with a finished mix (2026-12-29) `track.volume` is 1.0 on every track, with `volumeKnown: false`,
  while `program.mixable.volume` differs from track to track. `mixable` also holds pan, mute, solo, four sends, the route to a submix and the
  effects. `docs/xpj-format.md` calls `track.volume` the fader position; to be checked on the device and corrected.
- **Effects:** name, order, on or off, preset name and "preset edited" are readable. The knobs lie in an opaque `state`.
- **Pads of a drum kit** have a `mixable` of their own, with volume, pan and effects.
- **Without a save** the script interface gives volume, dB, pan, mute, solo, sends and whether an effect slot is on (Lua API reference; 0.708 is -3 dB),
  but I found no function for the name of an effect: that needs the copy of the project.
- **No level meter found** in the script interface. The real loudness has to be recorded. [065](../065-e2e-screenshot/research.md) records the
  output of the MPC over the network (needs Remote Screen with Share Audio on), so far only in the end-to-end test.
- **Risks of measuring with solo:** the effects on the main output work on the recording too (the song looked at has a compressor and a maximizer there,
  which lift a quiet track), and ducking may not react to a silenced kick. The other way is Audio Mixdown with "Separate Tracks"
  (User Guide 3.10.1, p. 104): one file per track, but the user has to start it on the screen, or the tool has to tap there.
- **"In the way of another"** cannot be told from loudness alone: it needs lows, mids and highs per track, hence the tool from 054.

## Real loudness dropped (user, 2026-12-30)

E4 to E6 are gone: no measuring by recording and no screenshot of the mixer (too hacky). The mixer shows the peak level next to the fader, but
neither the SDK nor the probe of 040 has a function that reads it. It waits in [BACKLOG.md](../../BACKLOG.md#waiting-for-an-api-update). The
points above about measuring no longer apply.
