/** Seeing and operating: what the group Screen does against a made-up MPC, and the pictures (065). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { inflateSync } from "node:zlib";
import { GROUPS, Mismatch, type GroupContext } from "../tools/e2e/groups.ts";
import { operator } from "../tools/e2e/operate.ts";
import { changed, cut, png } from "../tools/e2e/picture.ts";
import { connectScreen } from "../tools/e2e/screen.ts";
import { fakeE2eMpc, type FakeOptions } from "./e2e-mpc.ts";
import { screenServer, type ScreenServerOptions } from "./screen-server.ts";

/** Width, height and the RGB rows of a PNG the test has written. */
function unpack(data: Buffer) {
  const width = data.readUInt32BE(16);
  const height = data.readUInt32BE(20);
  const raw = inflateSync(data.subarray(41, 41 + data.readUInt32BE(33)));
  const rows = Array.from({ length: height }, (_, y) => [
    ...raw.subarray(y * (width * 3 + 1) + 1, (y + 1) * (width * 3 + 1)),
  ]);
  return { width, height, rows };
}

test("065: an area is cut out, halved and written as PNG", () => {
  // 4 × 2 pixels, BGRX: blue is 10 times the column, red the row
  const frame = Buffer.from([0, 1].flatMap((y) => [0, 1, 2, 3].flatMap((x) => [x * 10, 0, y, 0])));
  assert.deepEqual(unpack(png(cut(frame, 4, { x: 1, y: 0, w: 3, h: 2 }, 1))), {
    width: 3,
    height: 2,
    rows: [
      [0, 0, 10, 0, 0, 20, 0, 0, 30],
      [1, 0, 10, 1, 0, 20, 1, 0, 30],
    ],
  });
  // two by two into one, the odd last column alone
  assert.deepEqual(unpack(png(cut(frame, 4, { x: 1, y: 0, w: 3, h: 2 }, 2))), {
    width: 2,
    height: 1,
    rows: [[1, 0, 15, 1, 0, 30]],
  });
  assert.throws(() => cut(frame, 4, { x: 2, y: 0, w: 3, h: 1 }, 1), /outside/);
  const other = Buffer.from(frame);
  other[0] = 99;
  assert.equal(changed(frame, other, 4, { x: 0, y: 0, w: 4, h: 2 }), 1 / 8);
});

/** An operator alone, with the state the script would report. */
async function alone(state: string, options: ScreenServerOptions = {}) {
  const now = { state };
  const commands: string[] = [];
  const server = await screenServer(options);
  const outDir = mkdtempSync(join(tmpdir(), "mpc-mate-e2e-operate-"));
  const op = operator({
    open: () => connectScreen({ ...server, limitMs: 200 }),
    command: async (cmd) => {
      commands.push(cmd);
      return cmd === "stop" ? "stopped" : now.state;
    },
    mpc: async () => undefined,
    outDir,
    wait: async () => {},
  });
  return { server, op, outDir, now, commands };
}

const MAIN = "state mode=Main%20Mode popup=No%20Popup playing=no record=0 project=yes";

for (const [name, state, found] of [
  ["another screen", MAIN, /expected Track Mixer.*found Main Mode/],
  ["a menu over the screen", MAIN.replace("No%20Popup", "Mode%20Select"), /found Mode Select over Main Mode/],
  [
    "another project",
    MAIN.replace("Main%20Mode", "Track%20Mixer").replace("project=yes", "project=no"),
    /another project/,
  ],
] as const)
  test(`065: with ${name} no input is sent`, async () => {
    const { server, op } = await alone(state);
    await assert.rejects(op.operate.tap("Track Mixer", "volume tab"), found);
    await assert.rejects(op.operate.drag("Track Mixer", "fader Lead 2"), found);
    await assert.rejects(op.operate.type("Track Mixer", "volume tab", "e"), found);
    await assert.rejects(op.ask("Track Mixer", "strips", "Anything?"), found);
    assert.deepEqual(op.pictures, []);
    await op.release();
    assert.deepEqual(server.inputs, []);
  });

const SETTINGS = MAIN.replace("No%20Popup", "Track%20Settings");
/** The inputs as kind, x, y. */
const sent = (inputs: { kind: number; x: number; y: number }[]) => inputs.map((i) => [i.kind, i.x, i.y]);
const keys = (inputs: { kind: number; x: number }[]) => inputs.filter((i) => i.kind === 8).map((i) => i.x);
/** A screen that changes with every release of a touch, as when the keyboard opens. */
const opening: ScreenServerOptions = { onInput: (i) => i.kind === 2 };

test("065: a character without a key is refused before anything is sent", async () => {
  const { server, op } = await alone(SETTINGS, opening);
  await assert.rejects(op.operate.type("Track Settings", "name", "eä"), /no key for "ä"/);
  await op.release();
  assert.deepEqual(server.inputs, []);
});

test("065: if the screen is another one once the keyboard is open, no key is sent", async () => {
  const then = { change: () => {} };
  const { server, op, now } = await alone(SETTINGS, {
    onInput: (i) => {
      if (i.kind !== 2) return false;
      then.change();
      return true;
    },
  });
  then.change = () => (now.state = SETTINGS.replace("project=yes", "project=no"));
  await assert.rejects(op.operate.type("Track Settings", "name", "e"), /another project/);
  await op.release();
  assert.deepEqual(keys(server.inputs), []);
});

test("065: Backspace and Esc have their codes, and tidying up closes the keyboard Esc leaves open", async () => {
  const { server, op } = await alone(SETTINGS, opening);
  await op.operate.type("Track Settings", "name", "\b", "esc");
  assert.deepEqual(keys(server.inputs), [14, 1]);
  const before = server.inputs.length;
  await op.tidy();
  await op.release();
  // the back arrow of the keyboard comes first
  assert.deepEqual(sent(server.inputs.slice(before, before + 2)), [
    [0, 40, 55],
    [2, 40, 55],
  ]);
});

test("065: tidying up stops the playback", async () => {
  const { server, op, commands } = await alone(MAIN.replace("playing=no", "playing=yes"));
  await op.tidy();
  await op.release();
  assert.ok(commands.includes("stop"), commands.join());
  assert.deepEqual(server.inputs, []);
});

test("065: in another project tidying up sends nothing", async () => {
  const other = MAIN.replace("No%20Popup", "Mode%20Select")
    .replace("playing=no", "playing=yes")
    .replace("project=yes", "project=no");
  const { server, op, commands } = await alone(other);
  await op.tidy();
  await op.release();
  assert.deepEqual(commands, ["state"]);
  assert.deepEqual(server.inputs, []);
});

test("065: an input refused for another reason does not count as the refusal of the group Screen", async () => {
  let popup = "No Popup";
  const context = {
    operate: {
      show: async () => {},
      state: async () => ({ mode: "Main Mode", popup, playing: false, record: false, project: true }),
      tap: async (want: string) => {
        if (want === "Track Mixer") throw new Mismatch("the state cannot be read (no answer)");
        popup = want === "Main Mode" ? "Mode Select" : "No Popup";
      },
    },
    wait: async () => {},
  } as unknown as GroupContext;
  await assert.rejects(GROUPS.find((g) => g.name === "Screen")!.run(context), /state cannot be read/);
});

test("065: a picture that never gets still is taken at the limit, and the report says so", async () => {
  const { op } = await alone(MAIN, { moving: true });
  await op.ask("Main Mode", "menu", "Anything?");
  await op.release();
  assert.equal(op.pictures[0]!.question, "Anything? (still moving)");
});

async function run(o: FakeOptions = {}) {
  const mpc = fakeE2eMpc(o);
  const code = await mpc.e2e();
  return { mpc, code, text: mpc.lines.join("\n") };
}

const size = (file: string) => {
  const { width, height } = unpack(readFileSync(file));
  return `${width}x${height}`;
};

test("065: the group Screen passes and leaves three pictures with their questions", async () => {
  const { mpc, text } = await run();
  assert.match(text, /^ok +Screen$/m);
  assert.match(text, /^To be looked at: 3 pictures$/m);
  const names = ["screen-strips.png", "screen-strip-lead-2.png", "screen-strips-2.png"];
  assert.deepEqual(
    names.map((n) => size(join(mpc.outDir, n))),
    ["319x368", "80x368", "319x368"],
  );
  for (const n of names) assert.match(text, new RegExp(`^ +\\S*${n} +\\S.*\\?$`, "m"));
});

test("065: if the on-screen keyboard does not open, no key is sent and the check fails", async () => {
  const { mpc, text } = await run({ faults: { noKeyboard: true } });
  assert.match(text, /^FAILED {2}Screen: the on-screen keyboard did not open; no key was sent/m);
  assert.deepEqual(mpc.keys, []);
});

test("065: a failed check leaves a full picture, its menu is closed and the next group runs", async () => {
  // the keyboard stays away: Track Settings is open when the check fails
  const { mpc, text } = await run({ faults: { noKeyboard: true } });
  assert.equal(size(join(mpc.outDir, "screen-failure.png")), "1280x800");
  assert.match(text, /^Picture of the failure: \S*screen-failure\.png$/m);
  assert.match(text, /^ok {6}Sound$/m);
  assert.doesNotMatch(text, /Ended early|Not tidied up/);
  // closed by its button
  const inputs = await mpc.inputs();
  assert.ok(inputs.some((i) => i.x === 1152 && i.y === 90));
});

test("065: the picture of a failure is taken before anything is tidied up", async () => {
  const taken: boolean[] = [];
  const { mpc } = await run({
    faults: { noKeyboard: true },
    // the button that closes Track Settings
    onInput: (i, outDir) => {
      if (i.kind === 0 && i.x === 1152 && i.y === 90) taken.push(existsSync(join(outDir, "screen-failure.png")));
    },
  });
  assert.deepEqual(taken, [true], mpc.lines.join("\n"));
});

test("065: a connection that breaks off in a group fails this group only", async () => {
  const { mpc, text } = await run({ faults: { cutAtDrag: true } });
  assert.match(text, /^FAILED {2}Screen: the connection to the screen broke off/m);
  // the picture of the failure comes over a new connection
  assert.equal(size(join(mpc.outDir, "screen-failure.png")), "1280x800");
  assert.match(text, /^ok {6}Sound$/m);
  assert.doesNotMatch(text, /Ended early/);
});

test("065: if the picture of a failure cannot be had, the report says why and is complete", async () => {
  const mpc = fakeE2eMpc({ faults: { cutAtDrag: true } });
  let opened = 0;
  await mpc.e2e({
    openScreen: async () => {
      // the first is the look before the run, the second the one of the group; then no more
      if (++opened > 2) throw new Error("no screen for you");
      return mpc.openScreen();
    },
  });
  const text = mpc.lines.join("\n");
  assert.match(text, /^No picture of the failure of Screen: no screen for you$/m);
  assert.match(text, /^FAILED {2}Screen: the connection to the screen broke off/m);
  assert.match(text, /To be looked at: 2 pictures/);
  assert.match(text, /The test project is open on the MPC\./);
});

test("065: a keyboard that opens too late is closed when its menu stays open", async () => {
  // the picture does not change, so the keyboard is not seen
  const { server, op, now } = await alone(SETTINGS);
  await assert.rejects(op.operate.type("Track Settings", "name", "e"), /did not open/);
  const before = server.inputs.length;
  let backTapped = false;
  now.state = SETTINGS;
  const tidied = op.tidy();
  // the menu closes only once the back arrow of the keyboard was tapped
  const watch = setInterval(() => {
    const inputs = server.inputs.slice(before);
    backTapped ||= inputs.some((i) => i.x === 40 && i.y === 55);
    if (backTapped && inputs.at(-1)?.x === 1152 && inputs.at(-1)?.kind === 2) now.state = MAIN;
  }, 2);
  await tidied;
  clearInterval(watch);
  await op.release();
  assert.deepEqual(
    sent(server.inputs.slice(before)).filter(([kind]) => kind === 0),
    [
      [0, 1152, 90],
      [0, 40, 55],
      [0, 1152, 90],
    ],
  );
});

test("065: while the keyboard is open after Esc, no input is sent", async () => {
  const { server, op } = await alone(SETTINGS, opening);
  await op.operate.type("Track Settings", "name", "e", "esc");
  const before = server.inputs.length;
  await assert.rejects(op.operate.tap("Track Settings", "close"), /keyboard is still open/);
  await assert.rejects(op.operate.type("Track Settings", "name", "e"), /keyboard is still open/);
  await op.release();
  assert.equal(server.inputs.length, before);
});

test("065: tidying up looks at the state last, after the wait for the picture", async () => {
  const menu = MAIN.replace("No%20Popup", "Mode%20Select");
  const server = await screenServer();
  let connected = false;
  const op = operator({
    open: async () => {
      connected = true;
      return connectScreen({ ...server, limitMs: 200 });
    },
    // by the time the connection stands, another project is open
    command: async () => (connected ? menu.replace("project=yes", "project=no") : menu),
    mpc: async () => undefined,
    outDir: tmpdir(),
    wait: async () => {},
  });
  await op.tidy();
  await op.release();
  assert.deepEqual(server.inputs, []);
});

test("065: the picture of a failure says if it was still moving", async () => {
  const { op } = await alone(MAIN, { moving: true });
  const picture = await op.failure("screen-failure");
  await op.release();
  assert.match(picture, /screen-failure\.png \(still moving\)$/);
});

test("065: the picture of an early end is ended.png", async () => {
  const { text } = await run({ faults: { noReady: true } });
  assert.match(text, /^Picture of the end: \S*ended\.png$/m);
});
