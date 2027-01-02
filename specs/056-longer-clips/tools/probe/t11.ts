// T11: `node t11.ts <messages> | python3 t11.py ...`. Writes the messages of T10 `max` (400 notes, about 16 KB, with
// check sum) to stdout, each as: 36 bytes id, 4 bytes length (LE), the SysEx message.
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { requestText } from "../../../../src/channel.ts";
import { requestMessage } from "../../../../src/midi.ts";
import { notesFor } from "../../../../src/write.ts";

for (let n = 0; n < Number(process.argv[2]); n++) {
  const id = randomUUID();
  const notes = notesFor(
    Array.from({ length: 400 }, (_, i) => ({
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
  const message = requestMessage(`${body}\n--sum ${id} ${sum}`, 0x72);
  const length = Buffer.alloc(4);
  length.writeUInt32LE(message.length);
  if (!process.stdout.write(Buffer.concat([Buffer.from(id), length, message]))) await once(process.stdout, "drain");
}
