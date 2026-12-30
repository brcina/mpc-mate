# 044 Ping diagnosis: intent

**Kind:** improvement

- [ ] Approved by the user

Approved on 2026-12-29 without numbered expectations, which does not hold any more. New since then: E1 to E4 instead of one paragraph.

## Motivation

When the MPC does not answer, I only learn that it cannot be reached. Whether it is the cable, the Wi-Fi or something on the MPC I have to
find out myself, and that takes me out of the music.

## Expectations

- **E1** If the MPC does not answer, the assistant tells me the first thing that is missing (cable, network, access to the MPC, or our script
  on it) and what I should do.
- **E2** If it cannot tell two causes apart, for example "switched off" and "in another Wi-Fi", it says so and names both, instead of guessing.
- **E3** As long as the MPC answers, nothing gets slower.
- **E4** `ping` in the terminal tells me the same.

## Not included

- Repairing the connection or changing settings by itself.
- Looking for the MPC when it has a new address: that is [059](../059-find-mpc-address/intent.md).

## Effort

Small to medium: the single checks exist already in a script on one laptop, they become part of the tool and reach the assistant.
