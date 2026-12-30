/**
 * Client for the screen sharing of the MPC (065): login, the current picture, touch and keys, the stream of sound. It
 * knows nothing of screens, menus or checks. Protocol: features/protocols/screen-sharing of the MPC SDK, version 2.
 */
import { createHmac, pbkdf2Sync, randomBytes, timingSafeEqual } from "node:crypto";
import { connect, type Socket } from "node:net";
import { zstdDecompressSync } from "node:zlib";

export const SCREEN_PORT = 7447;
/** Each step of the login, the first picture and the first block of sound. */
export const SCREEN_LIMIT_MS = 5000;
/** A tap holds this long. */
const TAP_MS = 60;

const HELLO = 1;
const AUTH = 2;
const AUTH_RESULT = 3;
const SERVER_INIT = 4;
const FRAME_UPDATE = 5;
const FRAME_ACK = 6;
const PING = 9;
const PONG = 10;
const BYE = 11;
const INPUT = 12;
const AUDIO_CONTROL = 13;
const AUDIO_FORMAT = 14;
const AUDIO = 15;
const MAX_LENGTH = 64 * 1024 * 1024;

export type ScreenErrorKind = "login" | "busy" | "closed" | "timeout" | "protocol";

export class ScreenError extends Error {
  readonly kind: ScreenErrorKind;
  constructor(kind: ScreenErrorKind, message: string) {
    super(message);
    this.kind = kind;
  }
}

export type Point = [x: number, y: number];

export interface Recording {
  readonly rate: number;
  readonly channels: number;
  /** PCM16, interleaved; `position` counts frames, so a jump shows what the MPC dropped. */
  readonly blocks: { position: number; pcm: Buffer }[];
  /** No block is added afterwards. Throws if the connection broke off meanwhile. */
  stop: () => void;
}

export interface Screen {
  readonly width: number;
  readonly height: number;
  /** BGRX, always the newest. */
  readonly frame: Buffer;
  /** Waits for a picture that has not changed for `quietMs`; at the limit a moving one is good enough. */
  still: (quietMs?: number, limitMs?: number) => Promise<"still" | "moving">;
  /** Down, moves, up; one point is a tap. */
  touch: (points: Point[], stepMs: number) => Promise<void>;
  /** A Linux key code. */
  press: (key: number) => void;
  /** Resolves with the first block of sound. */
  listen: () => Promise<Recording>;
  /** Resolves when the connection is closed: the MPC allows one viewer. */
  close: () => Promise<void>;
}

export type OpenScreen = () => Promise<Screen>;

export interface ScreenOptions {
  host: string;
  password: string;
  port?: number;
  limitMs?: number;
}

/** One LZ4 block, not a frame. */
export function unlz4(src: Buffer, size: number): Buffer {
  const out = Buffer.alloc(size);
  const bad = () => new ScreenError("protocol", "a broken LZ4 block");
  let i = 0;
  let o = 0;
  const more = (n: number) => {
    let b: number;
    do {
      if (i >= src.length) throw bad();
      b = src[i++]!;
      n += b;
    } while (b === 255);
    return n;
  };
  while (i < src.length) {
    const token = src[i++]!;
    let literals = token >> 4;
    if (literals === 15) literals = more(literals);
    if (i + literals > src.length || o + literals > size) throw bad();
    src.copy(out, o, i, i + literals);
    i += literals;
    o += literals;
    if (i >= src.length) break;
    if (i + 2 > src.length) throw bad();
    const offset = src.readUInt16LE(i);
    i += 2;
    let length = token & 15;
    if (length === 15) length = more(length);
    length += 4;
    if (offset === 0 || offset > o || o + length > size) throw bad();
    // byte by byte: a match may overlap what it writes
    for (let k = 0; k < length; k++, o++) out[o] = out[o - offset]!;
  }
  if (o !== size) throw bad();
  return out;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

class Client implements Screen {
  width = 0;
  height = 0;
  frame = Buffer.alloc(0);
  private readonly socket: Socket;
  private readonly limitMs: number;
  private readonly key: Buffer;
  private readonly nonce = randomBytes(16);
  private serverNonce: Buffer | undefined;
  private passwordRequired = true;
  private accepted = false;
  private audio = false;
  private format: { rate: number; channels: number } | undefined;
  private recording: Recording["blocks"] | undefined;
  private updates = 0;
  private changedAt = 0;
  private failed: ScreenError | undefined;
  private chunks: Buffer[] = [];
  private have = 0;
  private need = 5;
  /** Called after every message and on a failure. */
  private readonly waiting = new Set<() => void>();
  private readonly gone: Promise<void>;

  constructor(o: ScreenOptions) {
    this.limitMs = o.limitMs ?? SCREEN_LIMIT_MS;
    this.key = pbkdf2Sync(o.password, "remote-screen/v1", 10000, 32, "sha256");
    this.socket = connect({ host: o.host, port: o.port ?? SCREEN_PORT });
    this.socket.setNoDelay(true);
    this.socket.on("data", (data) => this.receive(data));
    this.socket.on("error", (err) => this.lost(err.message));
    this.socket.on("end", () => this.lost("the MPC closed it"));
    this.gone = new Promise((resolve) => this.socket.on("close", () => resolve()));
    void this.gone.then(() => this.lost("it was closed"));
  }

  /** Resolves when the MPC has taken the login and said how its screen looks. */
  async open(): Promise<void> {
    await this.until(() => this.serverNonce !== undefined, this.limitMs, "no hello from the MPC");
    await this.until(() => this.accepted, this.limitMs, "no answer to the login");
    await this.until(() => this.width > 0, this.limitMs, "the MPC did not say how its screen looks");
  }

  async still(quietMs = 300, limitMs = 3000): Promise<"still" | "moving"> {
    const since = Date.now();
    const end = since + limitMs;
    for (;;) {
      this.check();
      const now = Date.now();
      const quietAt = Math.max(this.changedAt, since) + quietMs;
      if (this.updates > 0 && now >= quietAt) return "still";
      if (now >= end) {
        if (this.updates > 0) return "moving";
        throw new ScreenError("timeout", `no picture from the MPC within ${limitMs / 1000} s`);
      }
      await this.next((this.updates > 0 ? Math.min(quietAt, end) : end) - now);
    }
  }

  async touch(points: Point[], stepMs: number): Promise<void> {
    const [first, ...moves] = points;
    if (!first) return;
    this.input(0, ...first);
    if (moves.length === 0) await sleep(TAP_MS);
    for (const point of moves) {
      await sleep(stepMs);
      this.input(1, ...point);
    }
    this.input(2, ...(moves.at(-1) ?? first));
  }

  press(key: number): void {
    this.input(8, key, 0);
    // without the release the MPC holds the key and drops the next press of it
    this.input(9, key, 0);
  }

  async listen(): Promise<Recording> {
    this.check();
    const none = `no sound data from the MPC within ${this.limitMs / 1000} s`;
    // without the setting Share Audio the MPC offers none
    if (!this.audio) throw new ScreenError("timeout", `${none} (it offers no sound)`);
    const blocks: Recording["blocks"] = [];
    this.recording = blocks;
    this.send(AUDIO_CONTROL, Buffer.from([1, 0x01]));
    await this.until(() => blocks.length > 0 && this.format !== undefined, this.limitMs, none);
    const { rate, channels } = this.format!;
    return {
      rate,
      channels,
      blocks,
      stop: () => {
        this.check();
        this.recording = undefined;
        this.send(AUDIO_CONTROL, Buffer.from([0, 0x01]));
      },
    };
  }

  async close(): Promise<void> {
    if (!this.failed) {
      this.failed = new ScreenError("closed", "the connection to the screen is closed");
      const reason = Buffer.from("done");
      this.socket.end(message(BYE, Buffer.concat([Buffer.from([reason.length]), reason])));
      const timer = setTimeout(() => this.socket.destroy(), this.limitMs);
      await this.gone;
      clearTimeout(timer);
    }
    this.socket.destroy();
    await this.gone;
  }

  private check(): void {
    if (this.failed) throw this.failed;
  }

  /** Until the next message, a failure or `ms`. */
  private next(ms: number): Promise<void> {
    return new Promise((resolve) => {
      const done = () => {
        clearTimeout(timer);
        this.waiting.delete(done);
        resolve();
      };
      const timer = setTimeout(done, Math.max(1, ms));
      this.waiting.add(done);
    });
  }

  private async until(ok: () => boolean, ms: number, late: string): Promise<void> {
    const end = Date.now() + ms;
    for (;;) {
      if (ok()) return;
      this.check();
      const left = end - Date.now();
      if (left <= 0) throw new ScreenError("timeout", late);
      await this.next(left);
    }
  }

  private fail(error: ScreenError): void {
    this.failed ??= error;
    this.socket.destroy();
    for (const done of [...this.waiting]) done();
  }

  private lost(why: string): void {
    // the MPC may refuse attempts after a wrong password by closing instead of answering
    if (this.serverNonce && !this.accepted)
      this.fail(new ScreenError("login", "the MPC closed the connection at the login"));
    else this.fail(new ScreenError("closed", `the connection to the screen broke off (${why})`));
  }

  private send(type: number, payload: Buffer): void {
    this.check();
    this.socket.write(message(type, payload));
  }

  private input(kind: number, x: number, y: number): void {
    const p = Buffer.alloc(9);
    p[0] = 1;
    p[1] = kind;
    p.writeInt16LE(x, 3);
    p.writeInt16LE(y, 5);
    this.send(INPUT, p);
  }

  /** Puts the chunks together only when a whole message is there: a picture comes in many of them. */
  private receive(data: Buffer): void {
    this.chunks.push(data);
    this.have += data.length;
    if (this.have < this.need) return;
    let buf = Buffer.concat(this.chunks);
    try {
      this.need = 5;
      while (buf.length >= 5 && !this.failed) {
        const type = buf[0]!;
        const length = buf.readUInt32LE(1);
        if (type < HELLO || type > AUDIO || length > MAX_LENGTH)
          throw new ScreenError("protocol", `the MPC sent something unknown (type ${type}, ${length} bytes)`);
        if (buf.length < 5 + length) {
          this.need = 5 + length;
          break;
        }
        this.handle(type, buf.subarray(5, 5 + length));
        buf = buf.subarray(5 + length);
      }
      this.chunks = [buf];
      this.have = buf.length;
      for (const done of [...this.waiting]) done();
    } catch (err) {
      this.fail(
        err instanceof ScreenError
          ? err
          : new ScreenError("protocol", `a message of the MPC could not be read (${(err as Error).message})`),
      );
    }
  }

  private handle(type: number, p: Buffer): void {
    if (type === HELLO) {
      if (p.readUInt32LE(0) !== 0x52435352 || p.readUInt16LE(4) !== 2)
        throw new ScreenError("protocol", "what answers is not version 2 of the screen sharing");
      this.serverNonce = Buffer.from(p.subarray(8, 24));
      this.passwordRequired = (p.readUInt16LE(6) & 1) !== 0;
      // raw, LZ4, zstd and solid
      this.send(AUTH, Buffer.concat([this.nonce, this.proof("RSCR-client"), Buffer.from([0x0f])]));
    } else if (type === AUTH_RESULT) {
      if (!p[0]) throw new ScreenError("login", "the MPC refused the login");
      const proof = p.subarray(1, 33);
      if (proof.length !== 32 || !timingSafeEqual(proof, this.proof("RSCR-server")))
        throw new ScreenError(
          "protocol",
          // only asked once the proof does not fit: such an MPC accepts every login
          this.passwordRequired
            ? "what answers does not know the password"
            : "the screen of the MPC has no password; set one on the MPC and the same one on this computer",
        );
      this.accepted = true;
    } else if (type === BYE) {
      const reason = p.subarray(1, 1 + (p[0] ?? 0)).toString("utf8");
      if (reason === "server full") throw new ScreenError("busy", reason);
      throw new ScreenError("closed", `the MPC ended the connection (${reason})`);
    } else if (type === PING) {
      this.send(PONG, Buffer.from(p));
    } else if (!this.accepted) {
      throw new ScreenError("protocol", `the MPC sent type ${type} before the login`);
    } else if (type === SERVER_INIT) {
      this.init(p);
    } else if (type === FRAME_UPDATE) {
      this.update(p);
    } else if (type === AUDIO_FORMAT) {
      if (p[5] !== 0) throw new ScreenError("protocol", `sound in another codec than asked for (${p[5]})`);
      this.format = { rate: p.readUInt32LE(0), channels: p[4]! };
    } else if (type === AUDIO) {
      this.recording?.push({ position: Number(p.readBigUInt64LE(0)), pcm: Buffer.from(p.subarray(10)) });
    }
  }

  private proof(label: string): Buffer {
    return createHmac("sha256", this.key).update(label).update(this.serverNonce!).update(this.nonce).digest();
  }

  private init(p: Buffer): void {
    const width = p.readUInt16LE(0);
    const height = p.readUInt16LE(2);
    // 32 bits with red at 16, green at 8 and blue at 0, 8 bits each, as an MPC sends
    if (!width || !height || !p.subarray(4, 11).equals(Buffer.from([32, 16, 8, 8, 8, 0, 8])))
      throw new ScreenError("protocol", "a screen or pixel format other than that of an MPC");
    const rotation = 12 + p[11]!;
    if (p[rotation] !== 0) throw new ScreenError("protocol", "a turned screen");
    this.audio = !!p[rotation + 2];
    this.width = width;
    this.height = height;
    this.frame = Buffer.alloc(width * height * 4);
    this.updates = 0;
  }

  private update(p: Buffer): void {
    let at = 7;
    for (let left = p.readUInt16LE(5); left > 0; left--) {
      const x = p.readUInt16LE(at);
      const y = p.readUInt16LE(at + 2);
      const w = p.readUInt16LE(at + 4);
      const h = p.readUInt16LE(at + 6);
      const codec = p[at + 8]!;
      const quant = p[at + 9]!;
      const length = p.readUInt32LE(at + 10);
      if (x + w > this.width || y + h > this.height)
        throw new ScreenError("protocol", "a part of the picture outside of the screen");
      const size = w * h * 4;
      let pixels = p.subarray(at + 14, at + 14 + length);
      at += 14 + length;
      if (codec === 1) pixels = unlz4(pixels, size);
      else if (codec === 2) pixels = zstdDecompressSync(pixels, { maxOutputLength: size || 1 });
      else if (codec === 3) pixels = Buffer.alloc(size, pixels);
      else if (codec !== 0) throw new ScreenError("protocol", `a part of the picture in an unknown codec (${codec})`);
      if (pixels.length !== size) throw new ScreenError("protocol", "a part of the picture of the wrong size");
      if (quant) {
        // the low bits that were dropped are filled with the high ones, so that white stays white
        const filled = Buffer.from(pixels);
        for (let i = 0; i < size; i++) filled[i] = (filled[i]! & ~((1 << quant) - 1)) | (filled[i]! >> (8 - quant));
        pixels = filled;
      }
      for (let row = 0; row < h; row++)
        pixels.copy(this.frame, ((y + row) * this.width + x) * 4, row * w * 4, (row + 1) * w * 4);
    }
    const ack = Buffer.alloc(4);
    ack.writeUInt32LE(p.readUInt32LE(0));
    this.send(FRAME_ACK, ack);
    this.updates++;
    this.changedAt = Date.now();
  }
}

function message(type: number, payload: Buffer): Buffer {
  const head = Buffer.alloc(5);
  head[0] = type;
  head.writeUInt32LE(payload.length, 1);
  return Buffer.concat([head, payload]);
}

/** Connects and logs in; the caller closes. */
export async function connectScreen(o: ScreenOptions): Promise<Screen> {
  const client = new Client(o);
  try {
    await client.open();
  } catch (err) {
    await client.close();
    throw err;
  }
  return client;
}
