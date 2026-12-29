# 059 Find the MPC's address: decisions

## Challenge

- **A spec of its own, not so important** (user, 2026-12-29), taken out of [044](../044-ping-diagnosis/intent.md).
- **Cheaper way?** Yes: give the MPC a fixed address in the router. Done once, it makes this spec unnecessary at home, but not on the road.
- **If we do nothing?** The address is entered by hand now and then.
- **Weak point:** a search asks other devices in the network as well. The MPC is recognised by its known host key, never by its name.
- **Conflicts with something we decided?** None known.
