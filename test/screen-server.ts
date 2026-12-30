/** A made-up screen sharing of the MPC on a free port: version 2 of the protocol, as far as the test of 065 uses it. */
import { createHmac, pbkdf2Sync, randomBytes } from "node:crypto";
import { createServer, type Socket } from "node:net";
import { zstdCompressSync } from "node:zlib";

/** One rectangle of an update; `pixels` are BGRX, row by row (one pixel for `solid`). */
export interface Part {
  x: number;
  y: number;
  w: number;
  h: number;
  codec: "raw" | "lz4" | "zstd" | "solid";
  pixels: Buffer;
  quant?: number;
}

export interface ScreenServerOptions {
  password?: string;
  width?: number;
  height?: number;
  /** The first update; without it the whole screen in one dark colour. */
  parts?: Part[];
  /** Accepts the login without knowing the password. */
  impostor?: boolean;
  /** The MPC has no password: it says so in the hello and accepts any login. */
  unprotected?: boolean;
  /** Says `server full` to a right login. */
  full?: boolean;
  /** Hangs up at this moment. */
  hangUp?: "before-hello" | "at-login" | "after-init";
  noPicture?: boolean;
  /** The picture never gets still. */
  moving?: boolean;
  /** Share Audio is off: no sound is offered. */
  noAudio?: boolean;
  /** Sound comes only as it is played: this at the start, a number is so many frames of silence, then what `play` sends. */
  live?: number | Buffer;
  /** Sound is offered but no block comes. */
  noSound?: boolean;
  /** Frames dropped between the first and the second block. */
  gap?: number;
  /** Called with each input; `true` makes the whole picture another one. */
  onInput?: (input: Input) => boolean | void;
}

export interface Input {
  kind: number;
  x: number;
  y: number;
}

export const RATE = 48000;
/** Frames of one block of sound. */
export const BLOCK = 480;

const message = (type: number, payload: Buffer = Buffer.alloc(0)) => {
  const head = Buffer.alloc(5);
  head[0] = type;
  head.writeUInt32LE(payload.length, 1);
  return Buffer.concat([head, payload]);
};
const text = (s: string) => Buffer.concat([Buffer.from([Buffer.byteLength(s)]), Buffer.from(s)]);

/** An LZ4 block of literals only, which every decoder has to take. */
function lz4(data: Buffer): Buffer {
  const head = [Math.min(data.length, 15) << 4];
  if (data.length >= 15) {
    let rest = data.length - 15;
    for (; rest >= 255; rest -= 255) head.push(255);
    head.push(rest);
  }
  return Buffer.concat([Buffer.from(head), data]);
}

function update(sequence: number, parts: Part[]): Buffer {
  const head = Buffer.alloc(7);
  head.writeUInt32LE(sequence);
  head.writeUInt16LE(parts.length, 5);
  const rects = parts.map((p) => {
    const codec = { raw: 0, lz4: 1, zstd: 2, solid: 3 }[p.codec];
    const data = p.codec === "lz4" ? lz4(p.pixels) : p.codec === "zstd" ? zstdCompressSync(p.pixels) : p.pixels;
    const r = Buffer.alloc(14);
    [p.x, p.y, p.w, p.h].forEach((v, i) => r.writeUInt16LE(v, i * 2));
    r[8] = codec;
    r[9] = p.quant ?? 0;
    r.writeUInt32LE(data.length, 10);
    return Buffer.concat([r, data]);
  });
  return message(5, Buffer.concat([head, ...rects]));
}

export async function screenServer(o: ScreenServerOptions = {}) {
  const password = o.password ?? "secret";
  const width = o.width ?? 1280;
  const height = o.height ?? 800;
  const key = pbkdf2Sync(password, "remote-screen/v1", 10000, 32, "sha256");
  const inputs: Input[] = [];
  const logins: boolean[] = [];
  const sockets = new Set<Socket>();
  let acks = 0;
  /** One per connection that listens; resolves when the client has read what was sent. */
  const listeners = new Map<Socket, (pcm: Buffer) => Promise<void>>();

  /** A connection that listens from now on: blocks with their position, and a ping behind them as a barrier. */
  const listener = (socket: Socket, pongs: Map<bigint, () => void>) => {
    let position = 0;
    let pings = 0n;
    return (pcm: Buffer) => {
      for (let at = 0; at < pcm.length; at += BLOCK * 4) {
        const data = pcm.subarray(at, at + BLOCK * 4);
        const head = Buffer.alloc(10);
        head.writeBigUInt64LE(BigInt(position));
        head.writeUInt16LE(data.length / 4, 8);
        position += data.length / 4;
        socket.write(message(15, Buffer.concat([head, data])));
      }
      const nonce = Buffer.alloc(8);
      nonce.writeBigUInt64LE(++pings);
      socket.write(message(9, nonce));
      return new Promise<void>((resolve) => pongs.set(pings, resolve));
    };
  };

  const serve = (socket: Socket) => {
    sockets.add(socket);
    socket.on("error", () => {});
    socket.on("close", () => sockets.delete(socket));
    socket.unref();
    if (o.hangUp === "before-hello") return void socket.end();
    const nonce = randomBytes(16);
    const hello = Buffer.alloc(8);
    hello.writeUInt32LE(0x52435352);
    hello.writeUInt16LE(2, 4);
    hello.writeUInt16LE(o.unprotected ? 0 : 1, 6);
    socket.write(message(1, Buffer.concat([hello, nonce])));

    let buf = Buffer.alloc(0);
    const pongs = new Map<bigint, () => void>();
    socket.on("close", () => {
      listeners.delete(socket);
      pongs.forEach((done) => done());
    });
    let pictures = 1;
    let timer: NodeJS.Timeout | undefined;
    socket.on("close", () => clearInterval(timer));
    const solid = (colour: number): Part => ({
      x: 0,
      y: 0,
      w: width,
      h: height,
      codec: "solid",
      pixels: Buffer.from([colour, colour, colour, 0]),
    });

    const handle = (type: number, p: Buffer) => {
      if (type === 2) {
        const proof = (label: string) =>
          createHmac("sha256", key).update(label).update(nonce).update(p.subarray(0, 16)).digest();
        const ok = proof("RSCR-client").equals(p.subarray(16, 48));
        logins.push(ok);
        if (o.hangUp === "at-login") return void socket.end();
        if (!ok) return void socket.end(message(3, Buffer.concat([Buffer.from([0]), text("wrong password")])));
        if (o.full) return void socket.end(message(11, text("server full")));
        socket.write(message(3, Buffer.concat([Buffer.from([1]), proof(o.impostor ? "another" : "RSCR-server")])));
        const size = Buffer.alloc(4);
        size.writeUInt16LE(width);
        size.writeUInt16LE(height, 2);
        const rest = [0, 7, ...(o.noAudio ? [] : [1])];
        socket.write(
          message(4, Buffer.concat([size, Buffer.from([32, 16, 8, 8, 8, 0, 8]), text("MPC"), Buffer.from(rest)])),
        );
        if (o.hangUp === "after-init") return void socket.end();
        socket.write(message(9, randomBytes(8)));
        if (!o.noPicture) socket.write(update(1, o.parts ?? [solid(40)]));
        if (o.moving) {
          let n = 1;
          timer = setInterval(() => socket.write(update(++n, [solid(n % 200)])), 20);
          timer.unref();
        }
      } else if (type === 6) {
        acks++;
      } else if (type === 10) {
        const n = p.readBigUInt64LE(0);
        pongs.get(n)?.();
        pongs.delete(n);
      } else if (type === 12) {
        for (let i = 0; i < p[0]!; i++) {
          const at = 1 + 8 * i;
          const input = { kind: p[at]!, x: p.readInt16LE(at + 2), y: p.readInt16LE(at + 4) };
          inputs.push(input);
          if (o.onInput?.(input)) socket.write(update(++pictures, [solid((40 + pictures * 60) % 250)]));
        }
      } else if (type === 13 && !p[0]) {
        listeners.delete(socket);
      } else if (type === 13 && !o.noSound) {
        const format = Buffer.alloc(6);
        format.writeUInt32LE(RATE);
        format[4] = 2;
        socket.write(message(14, format));
        if (o.live !== undefined) {
          const send = listener(socket, pongs);
          listeners.set(socket, send);
          void send(typeof o.live === "number" ? Buffer.alloc(o.live * 4) : o.live);
          return;
        }
        for (let n = 0, position = 0; n < 3; n++, position += BLOCK + (n === 1 ? (o.gap ?? 0) : 0)) {
          const head = Buffer.alloc(10);
          head.writeBigUInt64LE(BigInt(position));
          head.writeUInt16LE(BLOCK, 8);
          socket.write(message(15, Buffer.concat([head, Buffer.alloc(BLOCK * 4)])));
        }
      }
    };

    socket.on("data", (data) => {
      buf = Buffer.concat([buf, data]);
      while (buf.length >= 5 && buf.length >= 5 + buf.readUInt32LE(1)) {
        const length = buf.readUInt32LE(1);
        handle(buf[0]!, buf.subarray(5, 5 + length));
        buf = buf.subarray(5 + length);
      }
    });
  };

  const server = createServer(serve);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  server.unref();
  return {
    host: "127.0.0.1",
    port: (server.address() as { port: number }).port,
    password,
    inputs,
    logins,
    /** Frame updates acknowledged by the clients. */
    acks: () => acks,
    viewers: () => sockets.size,
    /** Sends stereo PCM16 to whoever listens (option `live`). */
    play: async (pcm: Buffer) => void (await Promise.all([...listeners.values()].map((send) => send(pcm)))),
    /** Breaks every connection, as a lost network would. */
    cut: () => sockets.forEach((s) => s.destroy()),
  };
}
