# 060 Read the mix: intent

**Kind:** feature

- [x] Approved by the user (2026-12-30)

## Motivation

The assistant does not know how my song is mixed. When I ask why the bass gets lost, it can only guess, because it sees neither how a track is
set.

## Expectations

- **E1** When I ask about the mix, the assistant knows the volume in dB, the pan and the mute of every track, as the MPC shows them, also
  for the submixes, the returns and the main output. It knows which submix a track goes to and how much of it goes to the returns.
- **E2** It knows which effects lie on a track, in which order, whether they are on, and which preset is loaded. How the knobs of an effect are
  set it does not know, and it says so instead of guessing.
- **E3** For a drum kit it also knows volume, pan and effects of the single pads, so it can say that the snare is set lower than the kick.

## Not included

- How loud a track really is: the MPC shows it, but a script cannot read it. It waits for an API update
  ([list](../../BACKLOG.md#waiting-for-an-api-update)).
- Changing settings: that is [061](../061-change-settings/intent.md).
- What the knobs of a plugin or an effect mean and how they are set.
- A complete analysis of the finished mix: that is [010](../010-mixdown-analysis/requirements.md).
- Volume that moves over time (automation): the assistant says only that there is some.

## Effort

Small.
