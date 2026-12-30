# 044 Ping diagnosis: decisions

## Challenge

- **The assistant tells it, not only the command `ping`** (user, 2026-12-29): while making music the user talks to the assistant, not to the
  terminal.
- **Cheaper way?** The local shell script does part of it today, but only on one computer, and the assistant does not know it.
- **If we do nothing?** Every broken connection costs several commands by hand, as on 2026-12-25: the cable was in, only the network was wrong.
- **Weak point:** when the MPC works, the checks must not make anything slower; they are only needed when it does not answer.
- **Conflicts with something we decided?** None known.

## Before the requirements (2026-12-30)

Found when the requirements were to be written. Nothing here is decided. Read in the code, nothing tried on the MPC (it was in use).

- **The approval does not hold:** the intent was from 2026-12-29 and had no numbered expectations
  ([spec.md](../../docs/process/spec.md#approving-the-intent)). It now has E1 to E4, taken from its old text and the challenge above; E2 is new. The
  card goes back to Intent, the requirements follow after the approval.

**What the tool says today**

| Missing                                      | Today                                                                                                                    |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| USB cable                                    | Named. But the tool only looks for the MIDI port, so an MPC that is switched off is reported as a missing cable too      |
| Permission for the port, port in use         | Named, with what to do                                                                                                   |
| Network                                      | Every cause gives the same "Offline: … not reachable", also when the laptop itself has no network or the name is unknown |
| SSH: host key, login, refused                | Named, each with what to do                                                                                              |
| Script not installed                         | Named when a song is read. `ping` says "does not answer", as it does not look at the files on the MPC                    |
| Script installed, but not loaded or outdated | Outdated is named. Otherwise one message lists all causes: app not running, two settings, version                        |

- **`ping` has changed since the follow-up was written:** since 035 it uses only the cable and never SSH. "Offline" now comes from the commands that
  read files; `ping` alone says nothing about the network.
- **So the gap is smaller than the intent sounds:** split "Offline", split "does not answer", and check the other way too (cable and network
  each tell something about the other).
- **What can be concluded:** cable there and network not: the MPC has power, so it is the network. Network there and cable not: it is the cable or the
  port. Neither: off or not connected, which cannot be told apart from the laptop (E2).
- **E1 for the assistant:** the texts for the assistant and for the terminal come from the same place (`src/messages.ts`).
- **E3:** the checks belong after a failure only. A failed connection already costs up to 5 s (`connectTimeoutSeconds`).

**Proposals for the requirements**

- The checks only read, and run by themselves after a failure. No new tool for the assistant.
- Host key hint: take host name and port from `ssh -G`, so that an alias or another port gets the right `ssh-keygen -R` (corrects the text of 020/D4).
  Tried on the laptop: `ssh -G` prints both without a connection.
- "Script installed but not loaded costs every read 10 s": not part of this spec, it is about speed and not about the reason. Back to the
  follow-ups.
- The local shell script can go only when 059 is built as well: it also looks for a new address.

**Open questions about the device**

- **T1** What does the laptop see over USB (device, MIDI port) while the MPC is off, starting, or running without its app? Decides whether "off", "cable"
  and "app not running" can be told apart.
- **T2** Which SSH error comes with Wi-Fi off, and which with developer mode off?
- **T3** Can the script read the address of the MPC and send it over the cable? Then a wrong address could be named at once, and
  [059](../059-find-mpc-address/intent.md) would hardly need a search. Not known whether a script may read such files.

T1 and T2 need the user at the MPC (switching off, Wi-Fi, app); T3 needs only a trial script.
