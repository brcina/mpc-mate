/** Hearing: the measuring on made-up signals, recording over the screen sharing, and the group Sound (065). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { operator } from "../tools/e2e/operate.ts";
import { connectScreen } from "../tools/e2e/screen.ts";
import { measure, seconds } from "../tools/e2e/sound.ts";
import { fakeE2eMpc, type FakeOptions } from "./e2e-mpc.ts";
import { screenServer, type ScreenServerOptions } from "./screen-server.ts";

const RATE = 44100;
/** A part of a signal: seconds, level in dBFS (undefined is digital silence). */
type Part = [seconds: number, db?: number];

/** Stereo blocks of 256 frames of a square wave, with `skip` frames dropped before the block `at`. */
function signal(parts: Part[], skip = 0, at = 0) {
  const amplitudes = parts.flatMap(([s, db]) =>
    Array.from({ length: Math.round(s * RATE) }, () => (db === undefined ? 0 : Math.round(32768 * 10 ** (db / 20)))),
  );
  const blocks = [];
  for (let first = 0, n = 0; first < amplitudes.length; first += 256, n++) {
    const some = amplitudes.slice(first, first + 256);
    const pcm = Buffer.alloc(some.length * 4);
    some.forEach((a, f) => {
      // one channel is enough for a sound
      pcm.writeInt16LE(f % 2 ? -a : a, f * 4 + 2);
    });
    blocks.push({ position: 1000 + first + (skip && n >= at ? skip : 0), pcm });
  }
  return { rate: RATE, channels: 2, blocks };
}

const near = (got: number | undefined, want: number) =>
  assert.ok(got !== undefined && Math.abs(got - want) <= 0.0051, `${got} is not ${want}`);

test("065: level, start and end of a sound, and no gaps", () => {
  const s = signal([[0.5], [1, -12], [0.3, -70], [0.2]]);
  const heard = measure(s);
  assert.equal(heard.sound, true);
  assert.ok(Math.abs(heard.peak + 12) < 0.05, String(heard.peak));
  assert.equal(heard.starts.length, 1);
  near(heard.starts[0], 0.5);
  near(heard.end, 1.5);
  assert.equal(heard.gaps, 0);
  near(seconds(s), 2);
});

test("065: a second note into the fading of the first is a start of its own", () => {
  const heard = measure(signal([[0.2], [0.1, -6], [0.3, -30], [0.5, -50], [0.1, -6], [0.3, -40], [0.2]]));
  assert.equal(heard.starts.length, 2, heard.starts.join());
  near(heard.starts[0], 0.2);
  near(heard.starts[1], 1.1);
});

test("065: within 0.3 s after a start there is no other", () => {
  const heard = measure(signal([[0.2], [0.05, -6], [0.15], [0.05, -6], [0.5]]));
  assert.equal(heard.starts.length, 1, heard.starts.join());
});

test("065: a rise is a start only over -30 dBFS and by 20 dB", () => {
  const starts = (before: number, then: number) => measure(signal([[0.2], [0.4, before], [0.1, then], [0.2]])).starts;
  assert.equal(starts(-58, -35).length, 1, "below -30 dBFS");
  assert.equal(starts(-20, -8).length, 1, "12 dB only");
  assert.equal(starts(-50, -12).length, 2);
});

test("065: what sounds from the first block starts at 0; without silence behind it there is no end", () => {
  const heard = measure(signal([[0.5, -20]]));
  assert.deepEqual(heard.starts, [0]);
  assert.equal(heard.end, undefined);
  assert.equal(measure(signal([[0.5, -20], [0.09]])).end, undefined);
});

test("065: below -60 dBFS is silence; dropped frames are counted", () => {
  const heard = measure(signal([[0.5, -61]], 96, 3));
  assert.equal(heard.sound, false);
  assert.deepEqual(heard.starts, []);
  assert.equal(heard.end, undefined);
  assert.equal(heard.gaps, 96);
});

/** An operator alone against the made-up server. */
async function alone(options: ScreenServerOptions) {
  const server = await screenServer(options);
  const op = operator({
    open: () => connectScreen({ ...server, limitMs: 200 }),
    command: async () => undefined,
    mpc: async () => undefined,
    outDir: mkdtempSync(join(tmpdir(), "mpc-mate-e2e-sound-")),
    wait: async () => {},
  });
  return { server, op };
}

test("065: a recording takes what is played, and the position says where it is", async () => {
  const { server, op } = await alone({ live: 4800 });
  let before = 0;
  const heard = await op.operate.record(async (position) => {
    before = position();
    await server.play(Buffer.alloc(4800 * 4, 0x20));
    assert.equal(position(), 0.2);
    await server.play(Buffer.alloc(9600 * 4));
  });
  await op.release();
  assert.equal(before, 0.1);
  assert.deepEqual(heard.starts, [0.1]);
  near(heard.end, 0.2);
});

test("065: a recording with gaps fails with that reason", async () => {
  const { op } = await alone({ gap: 96 });
  await assert.rejects(
    // the server sends its blocks right away
    op.operate.record(() => new Promise((resolve) => setTimeout(resolve, 100))),
    /the recording has gaps \(2 ms\)/,
  );
  await op.release();
});

test("065: a check that fails while recording ends the recording", async () => {
  const server = await screenServer({ live: 4800 });
  let stopped = 0;
  const op = operator({
    open: async () => {
      const screen = await connectScreen({ ...server, limitMs: 200 });
      const listen = screen.listen.bind(screen);
      screen.listen = async () => {
        const recording = await listen();
        const stop = recording.stop;
        recording.stop = () => {
          stopped++;
          stop();
        };
        return recording;
      };
      return screen;
    },
    command: async () => undefined,
    mpc: async () => undefined,
    outDir: mkdtempSync(join(tmpdir(), "mpc-mate-e2e-sound-")),
    wait: async () => {},
  });
  await assert.rejects(
    op.operate.record(async () => {
      throw new Error("the check failed");
    }),
    /the check failed/,
  );
  await op.release();
  assert.equal(stopped, 1);
});

async function failedSound(o: FakeOptions) {
  const mpc = fakeE2eMpc(o);
  await mpc.e2e();
  return mpc.lines.find((l) => / Sound\b/.test(l) && /^(ok|FAILED|not run) /.test(l))!;
}

for (const [name, o, why] of [
  ["a sound before the launch", { sound: { early: true } }, /no silence before the launch/],
  ["a start 0.7 s after the launch", { sound: { delay: 0.7 } }, /the start comes .* s after the launch/],
  ["a clip that is over before the stop", { sound: { over: 1.2 } }, /before the stop/],
  ["a sound that goes on after the stop", { sound: { tail: 1.35 } }, /s after the stop/],
  ["a sound that never ends", { sound: { endless: true } }, /no end/],
  ["a second note half a second late", { sound: { shift: 0.5 } }, /two notes: expected two starts/],
  ["no tempo", { faults: { noTempo: true } }, /two notes: expected two starts/],
  ["notes of every velocity equally loud", { sound: { flat: true } }, /velocity: expected 20 to be 6 dB quieter/],
] as const)
  test(`065: the group Sound fails with ${name}`, async () => {
    assert.match(await failedSound(o as FakeOptions), why);
  });

// measured on the MPC: the stop works at once, the quiet rest of the sound takes up to 0.85 s to fall below -60 dBFS
test("065: a sound that fades out within a second of the stop passes", async () => {
  assert.match(await failedSound({ sound: { tail: 0.85, tailLevel: 0.005 } }), /^ok +Sound$/);
});

test("065: if a check fails while its clip plays, tidying up stops it", async () => {
  const mpc = fakeE2eMpc({ faults: { launchFails: true } });
  await mpc.e2e();
  assert.match(mpc.lines.join("\n"), /^FAILED {2}Sound:/m);
  assert.equal(mpc.playing(), false);
});

test("065: silence where sound is expected fails the group with the hint at the volume", async () => {
  const mpc = fakeE2eMpc({ mute: true });
  await mpc.e2e();
  const text = mpc.lines.join("\n");
  assert.match(text, /^FAILED  Sound: scene 1: silent; is the volume of the MPC turned up\?/m, text);
});

test("065: a rise counts only where it begins, so a note within 0.3 s gives no late start", () => {
  const starts = (rest: number) => measure(signal([[0.2], [0.05, -6], [rest, -45], [0.05, -6], [0.5]])).starts;
  assert.equal(starts(0.21).length, 1, starts(0.21).join());
  const two = starts(0.25);
  assert.equal(two.length, 2, two.join());
  near(two[1], 0.5);
});

test("065: a value that is a table is an error of the check", async () => {
  const mpc = fakeE2eMpc({ faults: { tableTempo: true } });
  await mpc.e2e();
  assert.match(mpc.lines.join("\n"), /^FAILED {2}Sound: mpc\.project\.BPM: a table cannot be read/m);
});
