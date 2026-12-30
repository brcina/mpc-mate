# 059 Find the MPC's address: intent

**Kind:** improvement

- [ ] Approved by the user

Approved on 2026-12-29 without numbered expectations, which does not hold any more. New since then: E1 to E5 instead of one sentence.

## Motivation

Sometimes the MPC gets a new address in the Wi-Fi, and then the tool does not find it any more, although it is switched on and connected. I
have to look up the new address on the MPC and enter it.

## Expectations

- **E1** If the MPC has a new address and is in the same network as my computer, the assistant finds it by itself as soon as it needs the
  MPC. I do not have to look anything up on the MPC.
- **E2** It tells me the new address and asks once. After my yes it goes on with what I wanted, and the address also holds in later
  sessions. Without my yes nothing changes.
- **E3** It offers only my own MPC, never another device, also not one that has the same name or now has the old address. If it cannot
  recognise my MPC for certain, for example after a factory reset, it says so.
- **E4** Without asking it searches only in the network where it last reached my MPC. In any other network, for example in a café, it asks
  me before it searches.
- **E5** If it does not find the MPC, it says so after a few seconds, and what I should check. As long as the MPC answers, nothing gets slower.

## Not included

- Changing the setting without my yes.
- Finding an MPC that is in another network than my computer, or in a guest Wi-Fi that keeps devices apart.
- Finding out why the MPC does not answer: that is [044](../044-ping-diagnosis/intent.md).

## Effort

Small if the name of the MPC is enough, medium with a search: where it may search and how it recognises my MPC for certain needs care.
