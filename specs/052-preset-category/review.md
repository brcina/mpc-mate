# 052 Preset category: AI review

What a second AI found in the code. The kinds are explained in "Findings of the AI review" in `CONTRIBUTING.md`.

| Date       | Model | Reviewed  | Important | Small | Dropped | Missed |
| ---------- | ----- | --------- | --------- | ----- | ------- | ------ |
| 2026-12-30 | Opus  | the build | 0         | 4     | 2       | 0      |

Also tried: the lookup against the real file lists of the MPC (`samples/052-presets/`, local) with every instrument preset of the sample
projects. All 28 are found by number and name, none collides.

## Important

None.

## Small

All settled on the branch.

1. If a preset of the user had a hyphen in its name ("My-Spit Bass"), the part before it was named as a possible category when "Spit Bass" was
   not clear (`probably … or My`). Proof: `052/D8: a hyphen in the name of a user's preset makes no category` failed before the fix.
2. The instructions explained `probably …` only for `category unknown`, although it also stands behind `category User`.
3. Five behaviours could be broken without a test of 052 noticing: `Preview` left out of an assumption, the order of several expansions, two factory
   folders, the reason "the MPC does not answer", a local file without contact to the MPC (only seen by a test of 016). Each has a test now,
   tried with the behaviour broken on purpose.
4. Docs: the new module was missing in the project structure and in two diagrams of `docs/architecture.md`, although the task was ticked.

## Dropped

1. Some preset files have a space at the end of the name (`0154-Keys-Crystal Breath .xpl`). If the project stores the name without it, the preset
   would be reported as not found. No proof: no sample project uses such a preset. It is a [follow-up](../../FOLLOW-UPS.md#presets-with-a-space-at-the-end-of-the-name).
2. For a plugin without a folder on the MPC the line asks "new expansion?", which is not the reason there. This is what the design says, and the
   preset is rightly named as not found.

## Missed

None so far.
