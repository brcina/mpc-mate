# 042 Key of tuned pads: intent

**Kind:** improvement

- [x] Approved by the user (2026-12-29)

## Motivation

Some pads of my drum kits hold a melody or a bass, tuned to fit the song. The assistant does not always see the tuning and takes the key of
the sample for the key I hear. Its advice on melody and harmony can then be wrong without me noticing.

## Result

The assistant knows in which key a sample on a pad really sounds, the same as the MPC shows it. If the key of a sample is not known, it
says so.

## Not included

- Finding out the key of a sample by listening: the key that the MPC has stored is used.
- Changing the tuning of a pad.
- The drum synth: that is [055](../055-plugin-database/intent.md).

## Effort

Small to medium: the values are in the project already, but which of them the MPC counts has to be checked on the device.
