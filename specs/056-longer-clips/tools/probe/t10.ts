// T10: `node t10.ts <scratch> write|max|burst|small <messages>`, after mpct10 is installed. Sends messages the way a write of the
// tool does (port opened, one message, wait for the answer, port closed) and has the script compare a check sum. `write` is a
// write of 256 notes, `max` a message close to MAX_REQUEST_BYTES, `burst` is `max` without waiting (the control, as in T9).
// `small` is a write of 96 notes, about 4 KB. Writes nothing into the song. The text of every message without a good answer is kept in <scratch>.
import { randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { requestText } from "../../../../src/channel.ts";
import { fileDevice, findCard, openPort, REAL_MIDI_ENV, requestMessage } from "../../../../src/midi.ts";
import { notesFor } from "../../../../src/write.ts";

const [scratch, mode, total] = process.argv.slice(2) as [string, "write" | "max" | "burst" | "small", string];
const count = { write: 256, max: 400, burst: 400, small: 96 }[mode];
const KIND = 0x72;

function textFor(id: string, n: number): string {
  const notes = notesFor(
    Array.from({ length: count }, (_, i) => ({
      note: 36 + ((i + n) % 48),
      start: (i * 60 + (n % 60)) / 960,
      length: (1 + ((i * 7 + n) % 959)) / 960,
      velocity: 1 + ((i + n) % 127),
    })),
    undefined,
  );
  const body = requestText(id, "write", { track: "Lead", row: 1, pulses: 64 * 960, types: ["Plugin"], notes });
  let sum = 0;
  for (let i = 0; i < body.length; i++) sum = (sum * 31 + body.charCodeAt(i)) % 2147483647;
  return `${body}\n--sum ${id} ${sum}`;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const result = { ok: 0, bad: 0, none: 0, cut: 0 };
let bytes = 0;
const started = performance.now();
const burst = mode === "burst" ? fileDevice(`/dev/snd/midiC${findCard("/proc/asound")}D0`) : undefined;
for (let n = 0; n < Number(total); n++) {
  const id = randomUUID();
  const text = textFor(id, n);
  const message = requestMessage(text, KIND);
  bytes += message.length;
  if (burst) {
    writeFileSync(join(scratch, `burst-${id}.txt`), text);
    for (let sent = 0; sent < message.length;) {
      const w = burst.write(message.subarray(sent));
      sent += w;
      if (!w) await sleep(1);
    }
    continue;
  }
  const port = await openPort(REAL_MIDI_ENV, 5000);
  const reply = await port.request(id, text, 5000, KIND);
  port.close();
  const state = reply.kind !== "answer" ? reply.kind : reply.text.endsWith(" ok") ? "ok" : "bad";
  result[state]++;
  if (state !== "ok") {
    writeFileSync(join(scratch, `${state}-${id}.txt`), text);
    console.log(`message ${n}: ${state} ${id}`);
  }
}
if (burst) await sleep(2000);
burst?.close();
console.log(
  `${mode}: ${total} messages, ${bytes} bytes, ${(bytes / Number(total)).toFixed(0)} each, ${((performance.now() - started) / 1000).toFixed(0)} s, ${JSON.stringify(result)}`,
);
const port = await openPort(REAL_MIDI_ENV, 5000);
await port.request("stat", "stat", 500, KIND);
port.close();
