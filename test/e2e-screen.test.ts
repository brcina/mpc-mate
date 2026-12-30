/** The client for the screen sharing and what is checked before a run, against a made-up server (065). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { findPassword, firstPictureAndSound, takePassword } from "../tools/e2e/ready.ts";
import { connectScreen, ScreenError, unlz4, type ScreenErrorKind } from "../tools/e2e/screen.ts";
import { screenServer, BLOCK, RATE, type Part, type ScreenServerOptions } from "./screen-server.ts";

async function open(o: ScreenServerOptions = {}, password = "secret") {
  const server = await screenServer(o);
  return { server, screen: await connectScreen({ ...server, password, limitMs: 200 }) };
}

const failsWith = (kind: ScreenErrorKind) => (err: unknown) => err instanceof ScreenError && err.kind === kind;

test("065: the picture is put together from raw, solid, LZ4 and zstd parts, and every update is acknowledged", async () => {
  const pixels = (n: number, colour: number) => Buffer.from(Array.from({ length: n }, () => [colour, 0, 0, 0]).flat());
  const parts: Part[] = [
    { x: 0, y: 0, w: 8, h: 4, codec: "solid", pixels: pixels(1, 1) },
    { x: 8, y: 0, w: 8, h: 4, codec: "raw", pixels: pixels(32, 2) },
    { x: 0, y: 4, w: 8, h: 4, codec: "lz4", pixels: pixels(32, 3) },
    { x: 8, y: 4, w: 8, h: 4, codec: "zstd", pixels: pixels(32, 4), quant: 2 },
  ];
  const { server, screen } = await open({ width: 16, height: 8, parts });
  assert.equal(await screen.still(50, 500), "still");
  const blue = (x: number, y: number) => screen.frame[(y * 16 + x) * 4];
  assert.deepEqual([blue(0, 0), blue(15, 3), blue(7, 7), blue(8, 4)], [1, 2, 3, 4]);
  await screen.close();
  assert.equal(server.acks(), 1);
});

test("065: the low bits the MPC drops from a colour are filled, so that white stays white", async () => {
  const pixels = Buffer.from(Array.from({ length: 32 }, () => [252, 128, 0, 0]).flat());
  const { screen } = await open({
    width: 8,
    height: 4,
    parts: [{ x: 0, y: 0, w: 8, h: 4, codec: "raw", pixels, quant: 2 }],
  });
  await screen.still(20, 500);
  const colour = [...screen.frame.subarray(0, 3)];
  await screen.close();
  assert.deepEqual(colour, [255, 130, 0]);
});

test('065: a closed port is "closed"', async () => {
  const taken = createServer();
  await new Promise<void>((resolve) => taken.listen(0, "127.0.0.1", resolve));
  const { port } = taken.address() as { port: number };
  await new Promise((resolve) => taken.close(resolve));
  await assert.rejects(
    connectScreen({ host: "127.0.0.1", port, password: "secret", limitMs: 200 }),
    failsWith("closed"),
  );
});

test("065: an LZ4 match may overlap what it writes", () => {
  // one literal, then eleven bytes from one back
  assert.equal(unlz4(Buffer.from([0x17, 65, 1, 0]), 12).toString(), "A".repeat(12));
  assert.throws(() => unlz4(Buffer.from([0x17, 65, 2, 0]), 12), failsWith("protocol"));
});

test("065: a picture that never gets still is good at the limit", async () => {
  const { screen } = await open({ width: 16, height: 8, moving: true });
  assert.equal(await screen.still(100, 300), "moving");
  await screen.close();
});

test("065: touch and keys arrive", async () => {
  const { server, screen } = await open();
  await screen.touch([[60, 52]], 20);
  await screen.touch(
    [
      [607, 411],
      [607, 450],
      [607, 500],
    ],
    5,
  );
  screen.press(28);
  await screen.close();
  assert.deepEqual(
    server.inputs.map((i) => [i.kind, i.x, i.y]),
    [
      [0, 60, 52],
      [2, 60, 52],
      [0, 607, 411],
      [1, 607, 450],
      [1, 607, 500],
      [2, 607, 500],
      [8, 28, 0],
      [9, 28, 0],
    ],
  );
});

test("065: sound comes in blocks with their position, a gap shows", async () => {
  const { screen } = await open({ gap: 96 });
  const recording = await screen.listen();
  await new Promise((resolve) => setTimeout(resolve, 50));
  recording.stop();
  assert.equal(recording.rate, RATE);
  assert.equal(recording.channels, 2);
  assert.deepEqual(
    recording.blocks.map((b) => b.position),
    [0, BLOCK + 96, 2 * BLOCK + 96],
  );
  await screen.close();
});

test("065: close resolves when the viewer is gone", async () => {
  const { server, screen } = await open();
  await screen.close();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(server.viewers(), 0);
});

const refusals: [string, ScreenServerOptions, string, ScreenErrorKind][] = [
  ["a wrong password", {}, "wrong", "login"],
  ["a connection closed at the login", { hangUp: "at-login" }, "secret", "login"],
  ["an answer from something that does not know the password", { impostor: true }, "secret", "protocol"],
  ["another viewer", { full: true }, "secret", "busy"],
  ["a connection closed before the hello", { hangUp: "before-hello" }, "secret", "closed"],
];
for (const [name, options, password, kind] of refusals) {
  test(`065: ${name} is "${kind}"`, async () => {
    // closed again if it gets through, so that the test ends
    await assert.rejects(
      open(options, password).then(({ screen }) => screen.close()),
      failsWith(kind),
    );
  });
}

test("065: after a break every later call throws", async () => {
  const { server, screen } = await open();
  await screen.still(10, 500);
  const waiting = assert.rejects(screen.still(1000, 2000), failsWith("closed"));
  server.cut();
  await waiting;
  assert.throws(() => screen.press(28), failsWith("closed"));
  await assert.rejects(screen.listen(), failsWith("closed"));
  await screen.close();
});

const git = (cwd: string, ...args: string[]) =>
  execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", ...args], {
    cwd,
    stdio: "ignore",
  });

test("065: the password comes from the environment, else .env, in a worktree also the one of the main folder", () => {
  const main = mkdtempSync(join(tmpdir(), "mpc-mate-env-"));
  const tree = join(mkdtempSync(join(tmpdir(), "mpc-mate-env-tree-")), "tree");
  git(main, "init", "-q");
  git(main, "commit", "-q", "--allow-empty", "-m", "x");
  git(main, "worktree", "add", "-q", tree);
  assert.equal(findPassword({}, tree), undefined);
  // only the value, as one line
  writeFileSync(join(main, ".env"), " of-main \n");
  assert.equal(findPassword({}, tree), "of-main");
  writeFileSync(join(tree, ".env"), "OTHER=1\nMPC_SCREEN_PASSWORD= of tree \n");
  assert.equal(findPassword({}, tree), "of tree");
  assert.equal(findPassword({ MPC_SCREEN_PASSWORD: " given " }, tree), "given");
  assert.equal(findPassword({ MPC_SCREEN_PASSWORD: "  " }, tree), "of tree");
  writeFileSync(join(tree, ".env"), "MPC_SCREEN_PASSWORD=\n");
  assert.equal(findPassword({}, tree), "of-main");
});

test("065: an MPC without a password is named as that", async () => {
  await assert.rejects(open({ unprotected: true, impostor: true }), /has no password.*set one on the MPC/);
});

test("065: a closed connection and a missing answer say what to do", async () => {
  const reason = async (o: ScreenServerOptions) => {
    const server = await screenServer(o);
    return firstPictureAndSound(() => connectScreen({ ...server, password: "secret", limitMs: 200 }), 200).then(
      () => "",
      (err: Error) => err.message,
    );
  };
  assert.match(await reason({ hangUp: "before-hello" }), /broke off.*Check that the MPC is on/s);
  assert.match(await reason({ noPicture: true }), /no picture from the MPC.*try again/s);
});

test("065: in .env `export` and spaces are allowed, and a line for another name is not the password", () => {
  const root = mkdtempSync(join(tmpdir(), "mpc-mate-e2e-env-"));
  const found = (text: string) => {
    writeFileSync(join(root, ".env"), text);
    return findPassword({}, root);
  };
  assert.equal(found("export MPC_SCREEN_PASSWORD=abc\n"), "abc");
  assert.equal(found("MPC_SCREEN_PASSWORD = abc\n"), "abc");
  assert.equal(found("OTHER=1\n"), undefined);
  assert.equal(found("export OTHER = 1\n"), undefined);
  assert.equal(found("pa=ss\n"), "pa=ss");
});

test("065: taking the password removes it from the environment", () => {
  const env: Record<string, string | undefined> = { MPC_SCREEN_PASSWORD: "abc", OTHER: "1" };
  assert.equal(takePassword(env, tmpdir()), "abc");
  assert.deepEqual(env, { OTHER: "1" });
});
