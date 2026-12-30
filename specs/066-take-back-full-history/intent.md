# 066 Take back full history: intent

**Kind:** bug

- [x] Approved by the user (2026-12-30; E2 and the sentence below it changed by the user in the discussion, 2026-12-30)

## Now

"Take back" stops working after a while. The MPC remembers only a limited number of steps for Undo, and two large writes of mpc-mate already fill that. From
then on, taking back the last write fails: the clip stays. It stays that way until the project is loaded again.

To make it happen: write two parts of about 250 notes each, then ask to take the last one back.

## Expected

- **E1** I can take back the last write, however much was done in the project before.
- **E2** If the clip itself was changed since, it stays and I am told. My other changes stay and do not stop it.

A full memory of the MPC makes no difference to either. If it cannot be told whether the clip was changed, it stays and I am told the reason: better a clip too many than my work removed.

## Must stay

- One request takes the whole write back.
- The assistant does not take back anything it did not write last.
- The selection on the MPC is put back afterwards.
- A write that fails leaves nothing behind.

## Not included

- A longer Undo memory: that is the MPC's.
- Taking back more than the last write.
