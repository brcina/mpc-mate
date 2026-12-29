# 052 Manual test

What is tried by hand before this is merged: what to do and what should be seen, in order. The user and the AI
assistant go through it together. Nothing is ticked or written here; the result goes into "Outcome" of
[requirements.md](requirements.md).

## Before you start

1. The MPC is on and connected by USB, the test project `mpc-mate-test` is open.
2. The assistant has connected the MCP server of the branch.
3. Load these presets, each on a plugin track of its own: Homage "Dim Dog" and "Epic Upright", Jura "Stratosphere" (expansion Jura Midnight
   Moods), OPx-4 any preset of an "Icicle" group.
4. On one more Jura track load "Spit Bass" and save it as a preset of your own under the same name; on another save any bass sound as "My Warm Bass".

## Test 1: category as on the MPC (E1)

1. Ask: "Which sounds are in my song?"
2. Look at the categories on the screen of the MPC.

You should see:

- "Dim Dog" is a Bass, "Stratosphere" has the category the MPC shows.
- For the Icicle preset: how does the screen write the category? The assistant says `Icicle-…`.

## Test 2: no category (E2)

1. Ask: "What kind of sound is Epic Upright?"

You should see:

- The assistant says that the category is unknown and proposes none from the name.

## Test 3: your own presets (E3)

1. Ask: "What kind of sounds are Spit Bass and My Warm Bass?"

You should see:

- "Spit Bass": User, probably Bass Thump or Bass Bright, because presets of the same name are there.
- "My Warm Bass": User, by its name probably a bass, said as a guess.

## Test 4: changed preset (E1)

1. Turn a knob on "Dim Dog" and ask again.

You should see:

- Still Bass.

## Test 5: local file

1. The assistant shows a local `.xpj` on the command line.

You should see:

- The song, with the line `Preset categories not read: local file.`

The assistant checks:

- The preset folders on the MPC are unchanged.
- How long the overview takes with and without the lookup.

## Test 6: collision (E1, E2)

1. Delete your two test presets on the MPC. The tracks that use them stay in the project.
2. Ask again: "Which sounds are in my song?"

You should see:

- The assistant tells you that two presets no longer fit: "My Warm Bass" is not found, "Spit Bass" is not clear, because several have this name.
- "My Warm Bass" is `category unknown`, "Spit Bass" `category unknown, probably Bass Thump or Bass Bright`.
- When you ask once more, it does not repeat the message.
