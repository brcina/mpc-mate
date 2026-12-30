# 060 Read the mix: intent

**Kind:** feature

- [ ] Approved by the user

## Motivation

The assistant does not know how my song is mixed. When I ask why the bass gets lost, it can only guess, because it sees neither how a track is
set nor how loud it really is.

## Expectations

**How it is set**

- **E1** When I ask about the mix, the assistant knows the volume in dB, the pan and the mute of every track, as the MPC shows them, also
  for the submixes, the returns and the main output. It knows which submix a track goes to and how much of it goes to the returns.
- **E2** It knows which effects lie on a track, in which order, whether they are on, and which preset is loaded. How the knobs of an effect are
  set it does not know, and it says so instead of guessing.
- **E3** For a drum kit it also knows volume, pan and effects of the single pads, so it can say that the snare is set lower than the kick.

**How loud it really is**

- **E4** After my yes the assistant measures a part of the song that I choose: the MPC plays each track alone, and the assistant then knows how
  loud each one really is in dB. It says before how long that takes. It can be heard in the room meanwhile.
- **E5** After measuring, everything on the MPC is set as before, also if I stop it in the middle or something fails.
- **E6** The assistant can say which track is too loud, too quiet or in the way of another, and names the numbers behind it. It always says whether
  it has measured or only knows the settings.

## Not included

- Changing settings: that is [061](../061-change-settings/intent.md).
- What the knobs of a plugin or an effect mean and how they are set.
- A complete analysis of the finished mix: that is [010](../010-mixdown-analysis/requirements.md).
- Volume that moves over time (automation): the assistant says only that there is some.

## Effort

Medium to large, in two steps: E1 to E3 are small. E4 to E6 need tries on the MPC first, and a measuring tool from
[054](../054-sound-analysis-tools/intent.md).
