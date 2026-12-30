# 059 Find the MPC's address: decisions

## Challenge

- **A spec of its own, not so important** (user, 2026-12-29), taken out of [044](../044-ping-diagnosis/intent.md).
- **Cheaper way?** Yes: give the MPC a fixed address in the router. Done once, it makes this spec unnecessary at home, but not on the road.
- **If we do nothing?** The address is entered by hand now and then.
- **Weak point:** a search asks other devices in the network as well. The MPC is recognised by its known host key, never by its name.
- **Conflicts with something we decided?** Yes, 003/D5, see below (corrected 2026-12-30, before: "None known").

## Before the requirements (2026-12-30)

Found when the requirements were to be written. Nothing here is decided. Read in the code and on the laptop, nothing tried on the MPC (it was
in use).

- **The approval does not hold:** the intent was from 2026-12-29 and had no numbered expectations
  ([spec.md](../../docs/process/spec.md#approving-the-intent)). It now has E1 to E5. New in it: what follows after the yes (E2), another device at
  the old address (E3), asking before a search in an unknown network (E4), the time (E5). The card goes back to Intent.
- **Conflict with 003/D5:** "no network scan in v1", because the MPC answers to its name `mpc-live-iii.local` (verified 2026-11-29), "so a new IP
  does not break anything". That name is the default of the tool.
- **So the cause is probably the setup:** the problem comes up where the config holds a fixed address instead of the name, which
  [setup.md](../../docs/setup.md) offers as a way around confirming the host key a second time. It is so on the user's laptop, and the host key is
  known there only under the address.

**Ways, the cheapest first**

| Way                                         | Solves                                          | Does not solve                                                      |
| ------------------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------- |
| Name in the config, host key confirmed once | A new address, at home and on the road, no code | Networks that do not pass on such names                             |
| Tool tries the name when the address fails  | The same, also with an address in the config    | The same networks                                                   |
| Search the network for the known host key   | Those networks too                              | Asks every device there; changes 003/D5                             |
| Script on the MPC sends its address by USB  | No search needed (044/T3)                       | Nothing without the cable; no function for it found in the SDK docs |

**Proposals for the requirements**

- The name first, the search only if the name leads nowhere.
- The key decides, never the name: SSH is told to expect the known key at the new address (`HostKeyAlias`). Otherwise the tool would stop there with
  "does not know the host key" (003/D16).
- It must also start when another device has the old address. That is not "Offline" today, but "host key has changed" (020/D4), "refuses SSH
  connections" or "login refused". A changed key at the old address stays a warning if the known key is not found elsewhere.
- After the yes the tool writes `host` into the config, the first time it writes there: only this value, the rest stays. With `MPC_HOST` set that would
  have no effect, so it says so instead.
- In the terminal the commands name the address found and how to enter it. The local shell script can go when 044 and 059 are built.

**To be checked**

- Does the name still lead to the MPC in the user's Wi-Fi, also after a new address?
- How long does a search take? Estimate, not measured: a few seconds for the 254 addresses of a home network. Larger networks are not searched.
- Does a factory reset or a firmware update change the host key (E3)?
