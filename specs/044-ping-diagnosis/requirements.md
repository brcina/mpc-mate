# 044 Ping diagnosis

**Area:** code · **Version:** v2 · **Depends on:** 035 · **Design:** –

## Goal

When the MPC does not answer, the assistant and `mpc-mate ping` name the first thing that is missing and what to do about it.

## Open questions

Taken over from the follow-ups (2026-12-26), nothing decided. Looking for a new address moved to
[059](../059-find-mpc-address/requirements.md) (user, 2026-12-29).

### `ping` says why the MPC does not answer

Found while setting up the manual test of 035 (user, 2026-12-25): `mpc-mate ping` only said "Offline: … not reachable",
although the cable was plugged in and only the network was wrong. Finding the cause took several commands by hand. Wanted:
`ping` checks step by step and names the first thing that is missing with what to do: USB device, MIDI ports, network,
SSH, script and its version. A
local shell script outside the repo does this today and is the template; it goes away once `ping` can do it. After 035,
because `ping` goes over the cable there and SSH becomes a check of its own.

## Requirements

_Open: outcome of the grill phase._

## Acceptance criteria

- [ ] To be set in the grill phase.

## Outcome

_After the build: findings, deviations._

## Input for the grill phase

Moved from the follow-ups on 2026-12-29, nothing decided:

### Script installed but not loaded costs every read 10 s

A script that is installed but not loaded (not yet started, or the enhancement is off) costs every read 10 s; remembering that for a
while would help (007 review)

### Changed host key hint with an SSH alias or port

Changed host key hint (020/D4) names `ssh-keygen -R <host name>`. With an SSH config alias or a port other than
22, `known_hosts` holds the real host name or `[host]:port`, so the hint removes nothing. Resolve the target with
`ssh -G <host>` or mention the cases. (Code review of 020, 2026-12-11)
