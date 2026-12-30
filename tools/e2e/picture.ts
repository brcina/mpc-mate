/** Cut out, scale down, PNG, share of changed pixels (065, "Seeing"). Only calculates; frames are BGRX, row by row. */
import { crc32, deflateSync } from "node:zlib";

export interface Area {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Picture {
  width: number;
  height: number;
  /** RGB, row by row. */
  rgb: Buffer;
}

/** The area of the frame, `scale` pixels averaged into one in each direction; an odd last row or column is kept. */
export function cut(frame: Buffer, frameWidth: number, area: Area, scale: 1 | 2): Picture {
  const height = frame.length / 4 / frameWidth;
  if (area.x < 0 || area.y < 0 || area.x + area.w > frameWidth || area.y + area.h > height)
    throw new Error(`the area ${area.x},${area.y} ${area.w}x${area.h} is outside of the picture`);
  const w = Math.ceil(area.w / scale);
  const h = Math.ceil(area.h / scale);
  const rgb = Buffer.alloc(w * h * 3);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const sum = [0, 0, 0];
      let n = 0;
      for (let dy = 0; dy < scale && y * scale + dy < area.h; dy++)
        for (let dx = 0; dx < scale && x * scale + dx < area.w; dx++, n++) {
          const at = ((area.y + y * scale + dy) * frameWidth + area.x + x * scale + dx) * 4;
          for (let c = 0; c < 3; c++) sum[c]! += frame[at + 2 - c]!;
        }
      for (let c = 0; c < 3; c++) rgb[(y * w + x) * 3 + c] = Math.round(sum[c]! / n);
    }
  return { width: w, height: h, rgb };
}

export function png({ width, height, rgb }: Picture): Buffer {
  // each row starts with its filter, 0 for none
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y++) rgb.copy(raw, y * (width * 3 + 1) + 1, y * width * 3, (y + 1) * width * 3);
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const length = Buffer.alloc(4);
    const sum = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    sum.writeUInt32BE(crc32(body));
    return Buffer.concat([length, body, sum]);
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width);
  head.writeUInt32BE(height, 4);
  head[8] = 8; // bits per value
  head[9] = 2; // RGB
  return Buffer.concat([
    Buffer.from("89504e470d0a1a0a", "hex"),
    chunk("IHDR", head),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/** The share of the pixels of the area that differ between two frames of the same size. */
export function changed(before: Buffer, after: Buffer, frameWidth: number, area: Area): number {
  let n = 0;
  for (let y = area.y; y < area.y + area.h; y++)
    for (let x = area.x; x < area.x + area.w; x++) {
      const at = (y * frameWidth + x) * 4;
      if (before[at] !== after[at] || before[at + 1] !== after[at + 1] || before[at + 2] !== after[at + 2]) n++;
    }
  return n / (area.w * area.h);
}
