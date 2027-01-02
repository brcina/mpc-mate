// T9: `MPC_HOST=root@<MPC-IP> node t9.ts <scratch> typical|worst [pause ms]`, after `trial.sh install`. Sends the request text of a
// write with 65 536 notes in pieces and lets the script read it with one load. Writes nothing. The port stays open and the
// pieces go out as the tool would write them; the pause is waited after each piece.
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { requestText } from "../../../../src/channel.ts";
import { encodeRequest, fileDevice, MAX_REQUEST_BYTES } from "../../../../src/midi.ts";
import { notesFor } from "../../../../src/write.ts";

const [scratch, kind, pause = "0"] = process.argv.slice(2);
const count = 65536;
// typical: as T5 (512 beats, one velocity). worst: 40 000 beats, every velocity, no two starts or lengths alike.
const worst = kind === "worst";
const notes = notesFor(
  Array.from({ length: count }, (_, i) => ({
    note: 36 + (i % 48),
    start: Math.floor((i * (worst ? 40000 : 512) * 960) / count) / 960,
    length: (worst ? 1 + i : 7) / 960,
    velocity: worst ? 1 + (i % 127) : 100,
  })),
  undefined,
);
const id = "t9-" + kind;
const text = requestText(id, "write", {
  track: "Lead",
  row: 1,
  pulses: (worst ? 40000 : 512) * 960,
  types: ["Plugin"],
  notes,
});
const startsum = notes.reduce((sum, n) => sum + n[1]!, 0);

const port = execFileSync("amidi", ["-l"], { encoding: "utf8" }).match(/(hw:\S+)\s+MPC.*MIDI 1/)![1]!;
const trial = (ops: string, seconds: number) =>
  execFileSync(join(import.meta.dirname, "trial.sh"), ["send", ops, String(seconds)], { encoding: "utf8" });

console.log(trial("drop9 state:before", 15));
const size = 16000;
let pieces = 0;
const device = fileDevice(`/dev/snd/midiC${port.split(/[:,]/)[1]}D0`);
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const started = performance.now();
for (let at = 0; at < text.length; at += size, pieces++) {
  const piece = text.slice(at, at + size);
  let sum = 0;
  for (let i = 0; i < piece.length; i++) sum = (sum * 31 + piece.charCodeAt(i)) % 2147483647;
  const body = Buffer.from(`p9:${sum}:` + encodeRequest(piece));
  const message = Buffer.concat([Buffer.from([0xf0, 0x7d, 0x70]), body, Buffer.from([0xf7])]);
  if (message.length > MAX_REQUEST_BYTES) throw new Error("piece too large");
  for (let sent = 0; sent < message.length;) {
    const n = device.write(message.subarray(sent));
    sent += n;
    if (!n) await sleep(1);
  }
  await sleep(Number(pause));
}
device.close();
console.log(
  `${kind}: text ${text.length} bytes, ${pieces} pieces, startsum ${startsum}, pause ${pause} ms, sent in ${((performance.now() - started) / 1000).toFixed(1)} s`,
);
writeFileSync(join(scratch!, `${kind}.txt`), text);
console.log(trial(`load9:${text.length}:${worst ? "9375:16" : "15:2"} state:after`, 180));
