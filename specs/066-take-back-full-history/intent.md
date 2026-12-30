# 066 Take back full history: intent

**Kind:** bug

- [x] Approved by the user (2026-12-30)

## Now

"Take back" stops working after a while. The MPC remembers only a limited number of steps for Undo, and two large writes of mpc-mate already fill that. From
then on, taking back the last write fails: the clip stays. It stays that way until the project is loaded again.

To make it happen: write two parts of about 250 notes each, then ask to take the last one back.

## Expected

- **E1** I can take back the last write, however much was done in the project before.
- **E2** If something else was changed since that write, nothing is taken back and I am told, as today. My own work is never removed or undone with it.

If both cannot be had once the MPC's memory is full, E2 goes first: better refused with the reason than the wrong thing undone.

## Must stay

- One request takes the whole write back.
- The assistant does not take back anything it did not write last.
- The selection on the MPC is put back afterwards.
- A write that fails leaves nothing behind.

## Not included

- A longer Undo memory: that is the MPC's.
- Taking back more than the last write.
