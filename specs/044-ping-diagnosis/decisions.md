# 044 Ping diagnosis: decisions

## Challenge

- **The assistant tells it, not only the command `ping`** (user, 2026-12-29): while making music the user talks to the assistant, not to the
  terminal.
- **Cheaper way?** The local shell script does part of it today, but only on one computer, and the assistant does not know it.
- **If we do nothing?** Every broken connection costs several commands by hand, as on 2026-12-25: the cable was in, only the network was wrong.
- **Weak point:** when the MPC works, the checks must not make anything slower; they are only needed when it does not answer.
- **Conflicts with something we decided?** None known.
