# 044 Ping diagnosis: intent

**Kind:** improvement

- [x] Approved by the user (2026-12-29)

## Motivation

When the MPC does not answer, I only learn that it cannot be reached. Whether it is the cable, the Wi-Fi or something on the MPC I have to
find out myself, and that takes me out of the music.

## Result

If the MPC does not answer, the assistant tells me what is missing and what I should do. I do not have to search myself.

## Not included

- Repairing the connection or changing settings by itself.
- Looking for the MPC when it has a new address: that is [059](../059-find-mpc-address/intent.md).

## Effort

Small to medium: the single checks exist already in a script on one laptop, they become part of the tool and reach the assistant.
