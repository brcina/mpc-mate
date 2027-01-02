# 066 Take back full history: intent

**Kind:** bug

- [x] Approved by the user (2026-12-30; E2 and the sentence below it changed by the user in the discussion, 2026-12-30; E1, E2 and what belongs to them changed in the discussion, 2027-01-01; E2 on a moved clip, confirmed by the user, 2027-01-02)

## Now

"Take back" stops working after a while. The MPC remembers only a limited number of steps for Undo, and two large writes of mpc-mate already fill that. From
then on, taking back the last write fails: the clip stays. It stays that way until the project is loaded again.

To make it happen: write two parts of about 250 notes each, then ask to take the last one back.

## Expected

- **E1** I can take back what was written, however much was done in the project before: the last write, said once more the one before, and so on.
- **E2** If it can be seen that I have changed the clip since, I am told before it is removed, and I decide whether it goes anyway. My other changes do not stop it; a clip that they have moved (scenes or tracks) or whose track they have renamed is not looked for and stays.

A full memory of the MPC makes no difference to either. If the clip may not be ours any more (another name at its place, a project loaded since), it stays and I am told the reason: nothing can overrule that.

A changed number of notes is always seen. A note that was only moved or changed is seen if the project was saved after that change; taking back does not save by itself.

## Must stay

- One request takes the whole write back.
- The assistant takes back only what it wrote itself, newest first.
- The selection on the MPC is put back afterwards.
- A write that fails leaves nothing behind.

## Not included

- A longer Undo memory: that is the MPC's.
- Picking an older write out of the middle.
