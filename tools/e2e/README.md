# How to write a check

For a new check this page and one group like yours in `groups.ts` are enough. Read the rest of `tools/e2e/` only if you
extend the framework. When and why: [build.md](../../docs/process/build.md#end-to-end-test).

## A group

A group is an `async function name(c: GroupContext)` in `groups.ts`, listed in `GROUPS` (`Interface` stays last). It
starts on the freshly loaded test project with the tracks `Lead`, `Lead 2`, `DrmSynth` and `Drums`. It fails by
throwing: `fail("what was expected, what was found")`.

Every check runs, whatever the ones before it found: one failure must not keep the checks behind it from running. A group
with several checks collects the failures and throws them together:

```ts
const failures: string[] = [];
const attempt = async (label: string, run: () => void | Promise<void>) => {
  try {
    await run();
  } catch (err) {
    failures.push(`${label}: ${textOf(err)}`);
  }
};
await attempt("AK1", async () => check(…));
if (failures.length) fail(failures.join("; "));
```

A new group also goes into `GROUPS` of `test/e2e.test.ts`. If it needs something the made-up MPC cannot do yet, extend
`test/e2e-mpc.ts`; `npm test` runs all groups against it.

While building, run only the groups of the changed parts: `npm run e2e -- --only <name in GROUPS>`. Before a release
the whole test runs.

## Reading and comparing values

Prefer this to pictures: it is exact and costs little.

```ts
await writeClip(c.deps, { track: "Lead", scene: 1, beats: 4, notes: testNotes(8) }); // the tool itself
const found = clipsOf(await c.save()); // saves the test project on the MPC and reads the file
check(difference([expected("Lead", 1, testNotes(8))], found));

const name = String(await c.mpc("mpc.tracks.normalTracks[#].Name", 0)); // `#` takes the arguments
await refused(writeClip(c.readOnly, input), "readOnly", "read-only mode");
```

`c.mpc` calls only entries of `calls.json`. A new one is tried on the device first and listed there with where it was
proven.

## Screen by hand

`npm run screen -- shot` takes a picture of the whole screen into `build/screen/`, without any script. For `show <screen>` and
`tap <screen> <name or x,y>` first `npm run screen -- on` (the script of the test comes onto the MPC, the installed one reloads),
afterwards `off`. Both send only with the test project open, `tap` only on the named screen, and save a picture of the result.

## Screen

Only when the expectation is about what is shown or operated.

```ts
await c.operate.show("Track Mixer"); // opens it and waits until the picture is still
await c.operate.tap("Track Mixer", "volume tab"); // also: drag, type, state
await c.ask("Track Mixer", "strips", "Are there four tracks?"); // a picture with its question
```

Screen and area are names of the map in `views.ts`; a new one gets its entry there, a menu also with what closes it.
Ask about the smallest area that answers the question. The questions are answered in "Outcome".

## Sound

```ts
const heard = await c.operate.record(async (position) => {
  await c.mpc("mpc.clipMatrix.TriggerClip", column, scene);
  await c.wait(1700);
  await c.operate.stop();
  await c.wait(1500);
});
// heard.sound, peak (dBFS), starts and end (seconds), gaps; position() is the second recorded last
```
