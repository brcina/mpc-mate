# 060 Read the mix: intent

**Kind:** feature

- [x] Approved by the user (2026-12-29)

## Motivation

The assistant does not know how my song is mixed. When I ask why the bass gets lost, it can only guess, because it sees neither how a track is
set nor how loud it really is.

## Result

The assistant knows how each track is set, with volume, pan and effects as the MPC shows them, and how loud it really is in dB. So it can say
which track is too loud, too quiet or in the way of another.

## Not included

- Changing settings: that is [061](../061-change-settings/intent.md).
- What the knobs of a plugin mean: that is [055](../055-plugin-database/intent.md).
- A complete analysis of the finished mix: that is [010](../010-mixdown-analysis/requirements.md).

## Effort

Medium to large, in two steps: reading the settings is small, how to get the real loudness of a track has to be researched first.
