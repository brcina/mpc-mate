# 038 Manual test

What is tried by hand before this is merged: what to do and what should be seen, in order. The user and the AI
assistant go through it together. Nothing is ticked or written here; the result goes into "Outcome" of
[requirements.md](requirements.md).

## Before you start

1. MPC on, USB cable plugged in, playback stopped, no dialog open.
2. Open a song that has samples and **save it**. In this test it is called "your song".
3. The assistant notes the checksum of its file.

## Test 1: a run with a song open (E1, E2, E4)

1. Change the tempo of your song by one step. Do **not** save.
2. In the folder `mpc-mate` run `npm run e2e`. Do not touch the MPC until it is finished.

You should see:

- First the place of the safety copy, with the name of your song, date and time.
- One line per group, all `ok`: Install, Write, Copy, Refuse, Take back. Below them the times.
- On the MPC the test project is open, with the tracks `Drums`, `DrmSynth`, `Lead`, `Lead 2`.

3. On the MPC open the safety copy: Browser → Places → Internal → `mpc-mate-safety`.

You should see and hear:

- It opens without a warning about missing samples, has the changed tempo and sounds like your song.

4. Open your song again from its usual place.

You should see:

- The old tempo.

The assistant checks:

- The checksum of the file of your song is the same as before.
- The app was not restarted, and the script of the test is gone from the MPC.
- `mpc-mate list` does not show the safety copy.

## Test 2: a song that was never saved (E4)

1. Begin a new project on the MPC, add a track, do not save.
2. Run `npm run e2e`.

You should see:

- All groups `ok`. The safety copy is called `unnamed` with date and time.

3. Open this copy on the MPC.

You should see:

- The project with your track.

## Test 3: the MPC is not free (E5)

1. Open your song and press Play. Run `npm run e2e`.
2. Stop. Open a dialog or a menu on the MPC. Run it again.
3. Close it. Pull the USB cable. Run it again, then plug the cable back in.

You should see:

- Each time the test does not start and names the reason: playing, dialog, cable.
- Your song stays open.

The assistant checks:

- No new safety copy, and nothing installed.

## Test 4: something is broken (E2, E3)

1. The assistant breaks taking back in the script on purpose and says which line.
2. With your song open, run `npm run e2e`.

You should see:

- `FAILED  Take back`, with what was expected and what was found. The other groups are `ok`.
- You understand from this line what does not work.
- How to get back to the script of `main`.

3. The assistant puts the line back.

The assistant checks:

- The exit code is not 0, and the project file of the group is in `build/e2e/`.

## Test 5: slow answers (E6)

1. The assistant sets the limit from 100 ms to 1 ms for this run.
2. Open your song and run `npm run e2e`.

You should see:

- A warning that the MPC answers slowly, with the measured time. All groups are still `ok`.

3. The assistant sets the limit back and installs the finished script.

The assistant checks:

- This was the fourth run with a song open. There are three safety copies, the one from test 1 is gone, nothing else in the folder has changed. If you
  saved the copy in test 1 again, it is still there.
- After one more run with the test project open, these three are still there.

## Test 6: the workflow (E7)

1. Read the new passage in `CONTRIBUTING.md` and the picture in `docs/workflow.md`; the assistant opens both.

You should see:

- The test runs before you test by hand, the assistant asks first whether the MPC is free, and `manual-test.md` keeps only what needs you.

## At the end

1. Open your song. Delete the copies in `mpc-mate-safety` if you do not want them.
