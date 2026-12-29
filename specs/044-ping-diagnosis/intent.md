# 044 Ping diagnosis: intent

**Kind:** improvement

- [ ] Approved by the user

_Draft (2026-12-26), not yet talked over with the user._

## Job story

When the MPC does not answer, I want one command that tells me what is missing, so I can go on making music instead of
searching for the cause.

## Why

Today `ping` only says that the MPC is not reachable. Whether it is the cable, the network or the script has to be found out by
hand.

## Afterwards

`mpc-mate ping` names the first thing that is missing and what to do about it.

## Not included

Repairing the connection or changing the config by itself.

## Challenge

- **Cheaper way?** A local shell script does part of it today, but only on one computer.
- **If we do nothing?** Every broken connection costs several commands by hand.
- **Conflicts with another spec?** None known.

## Worth

_Open: to be settled with the user._
