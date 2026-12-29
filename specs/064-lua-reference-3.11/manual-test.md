# 064 Manual test

What is tried by hand before this is merged: what to do and what should be seen, in order. The user and the AI
assistant go through it together. Nothing is ticked or written here; the result goes into "Outcome" of
[requirements.md](requirements.md). The MPC is not needed.

## Before you start

1. The assistant opens `docs/lua-api/reference.md` of the branch.

## Test 1: files (E1)

1. Go to `mpc.filesystem` by the table of contents.

You should see:

- The four functions `Delete`, `Write`, `Read`, `FileSizeMB`, each with a description that you understand.
- At `Read` the warning about spaces and line breaks, as not tried.

The assistant checks:

- "out of reach" is not said about these functions anywhere, and they are listed only once.

## Test 2: where it comes from (E2)

1. Read the introduction, then look at the last column of `mpc.sequencer`.
2. Look at `Volume` and `VolumeDB` of a track.

You should see:

- Without asking you can tell what Akai documents for 3.11 and what somebody tried.
- `Volume` can be written, `VolumeDB` only read.

## Test 3: disagreement (E3)

1. Go to `SetCurrentTrack` in `mpc.tracks` and to the tests below the table.

You should see:

- First the result of the test with its firmware, then what the SDK says.

## Test 4: a new SDK (E4)

1. The assistant runs `npm run lua-sdk` on the SDK as it is.
2. It runs the command on a copy of the SDK in which one function was added, one changed and one removed.

You should see:

- First: nothing has changed.
- Then: exactly these three, by name.

The assistant checks:

- Afterwards `sdk.json` is as it was before (`git status`).
