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
  but I found no function for the name of an effect: that needs the copy of the project. Corrected on 2026-12-30: 0.708 is 0.00 dB on the screen, see D5.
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

## Requirements (2026-12-30)

Written by the assistant after the approval, on the laptop only.

- **D1 A view of its own, not part of the overview.** — _because_ 008/D22 (user) keeps volumes out of the overview, and it would cost tokens in every conversation
  (004/D8: overview first, details on request). The same text for the assistant and the command line (004/D11).
- **D2 Everything from the copy of the project, nothing asked from the script.** — _because_ effect names, presets, routes and pads are only there; volume from the
  script as a second source could be from another moment than the rest (one way per task, 035/D1). Price: no answer while the MPC plays, as in the other views. Instead of: volume, pan
  and mute by script while it plays, which would give half an answer; 047 looks for one solution for all views.
- **D3 `MUTED` is the mute of the mixer, in all views.** — _because_ today's field was `false` in every project, also for the two tracks that are muted. The assistant would otherwise
  hear "muted" from the mix and nothing from the overview. It is a bug that comes to light here; repairing it in one place costs less than a spec of its own.
- **D4 All tracks and buses, the unused ones in one line.** — _because_ a project has 28 buses and outputs, mostly untouched, and leaving them out silently would read as "nothing
  there" ("Unknown stays visible"). A choice of tracks brings its buses along: whether the bass gets lost may be decided on `Bass Bus`. Outputs get no route: in the copy
  `Out 1/2` is routed to itself and every other output to `Out 1/2`, which would read as a connection that the user never made.
- **D5 dB as on the screen, by the formula 40 × log10(value) + 6.00.** — _because_ the user compares with the display (E1), and it gives the one pair measured there (-7.02) as well as 0.00 dB at the default. The linear
  reading (0.708 = -3 dB, from another project) gives -6.51 where the MPC showed -7.02.
- **D6 Solo is shown too.** Not named in the intent. — _because_ a soloed track silences all others, and "MUTED" alone would then give a wrong answer to "why do I not hear the bass?".
- **D7 Effects by slot, with `OFF` and `preset changed`; the unknown is named.** — _because_ a preset name alone claims more than is known once a knob was turned.
- **D8 Automation is a mark for the volume only (type 2, number 7), over all sequences.** — _because_ the intent asks only about volume that moves over time.
  A second mark for "other automation" would name controllers, pitch bend or program changes on plugin tracks, which do not move the mix. All sequences count, as the
  mix view is not tied to one; muted events do nothing and do not count. The sequence is not named: the intent asks only whether there is a movement.
- **D9 The limits are in the output and in the instructions.** — _because_ the intent asks for "says so instead of guessing", and a list of dB values looks like loudness.
- **D10 Pads only for one chosen kit, equal ones together, with a mark for layers turned down.** — _because_ a kit has up to 128 pads (016/D3 asks for exactly one kit as well). Without the mark for
  a layer that is turned down, muted or off, "the snare is set lower than the kick" could be wrong. The level of the layer itself is not shown: its scale is not known, and the intent asks for the pad.
- **D11 The test project gets two samples of our own.** — _because_ its kit has no sound, so E3 could not be checked on the MPC. Made by the build, as nothing of Akai goes into the repo
  (027/D2). Built after 048, which changes the same project.
