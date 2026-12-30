/**
 * T1 and T2 of spec 056 over USB MIDI with the trial script. `node run.ts <dir> <step>`, <dir> a scratch folder.
 * Steps: safety <path> | t1 <beats…> | t2 <notes> <times> | copy <file> | clear <scenes…> | takeback. Needs MPC_IP. Test project only.
 */
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { requestText } from "../../../src/channel.ts";

const [dir, step, ...args] = process.argv.slice(2) as [string, string, ...string[]];
const src = resolve(import.meta.dirname, "../../../src");
// the port of mpc-mate with the letters of the trial script and room for the large requests of T2
writeFileSync(
  `${dir}/midi.ts`,
  readFileSync(`${src}/midi.ts`, "utf8")
    .replace("MAX_REQUEST_BYTES = 16384", "MAX_REQUEST_BYTES = 262144")
    .replace("REQUEST = 0x71", "REQUEST = 0x72")
    .replace("ANSWER = 0x61", "ANSWER = 0x62")
    .replace('"./errors.ts"', `"${src}/errors.ts"`),
);
const midi = await import(resolve(dir, "midi.ts"));
const port = await midi.openPort(midi.REAL_MIDI_ENV, 10_000);
const ssh = (command: string) => execFileSync("ssh", [`root@${process.env.MPC_IP}`, command], { maxBuffer: 1 << 28 });

async function send(cmd: string, fields: Record<string, unknown> = {}) {
  const id = randomUUID();
  const text = requestText(id, cmd, fields);
  const bytes = midi.requestMessage(text).length;
  port.drain();
  const from = performance.now();
  const reply = await port.request(id, text, 30_000);
  const ms = Math.round(performance.now() - from);
  const answer = reply.kind === "answer" ? reply.text.replace(`answer ${id} `, "") : reply.kind;
  return { id, ms, bytes, answer };
}

/** Time between the lines `rx` and `answer` of one request in the journal. */
function inScript(id: string): number | string {
  const lines = ssh(`journalctl -u acvs --no-pager -o short-unix --since '-2min' | grep -F '[t056]'`)
    .toString()
    .split("\n");
  const end = lines.findIndex((l) => l.includes(`answer ${id} `));
  const rx = lines.slice(0, end).findLast((l) => l.includes("[t056] rx "));
  if (end < 0 || !rx) return "?";
  return Math.round((parseFloat(lines[end]!) - parseFloat(rx)) * 1000);
}

async function copy(file: string) {
  const path = "/nvme/mpc-mate/t056.xpj";
  const saved = await send("t056save", { path });
  if (!saved.answer.startsWith("saved true")) throw new Error(`copy: ${saved.answer}`);
  writeFileSync(file, ssh(`cat ${path}`));
}

/** `count` notes spread over `beats`; with two notes: one in the first beat, one in the last. */
const spread = (count: number, beats: number) => {
  const gap = Math.floor((beats * 960) / count);
  return Array.from({ length: count }, (_, i) => [36 + (i % 48), i * gap, 0.8, Math.min(gap, 480)]);
};
const TRACK = "Lead";

if (step === "safety") console.log((await send("t056save", { path: args.join(" ") })).answer);
if (step === "copy") await copy(args[0]!);
if (step === "clear")
  for (const row of args.map(Number)) console.log((await send("t056clear", { track: TRACK, row })).answer);
if (step === "takeback") console.log((await send("takeback")).answer);
if (step === "t1") {
  for (const [i, beats] of args.map(Number).entries()) {
    const notes = [
      [60, 0, 0.8, 480],
      [72, (beats - 1) * 960, 0.8, 480],
    ];
    const r = await send("write", { track: TRACK, row: i + 1, pulses: beats * 960, notes });
    console.log(`beats=${beats} row=${i + 1} ms=${r.ms} ${r.answer}`);
  }
}
if (step === "t2") {
  const [count, times] = args.map(Number) as [number, number];
  for (let i = 1; i <= times; i++) {
    const r = await send("write", { track: TRACK, row: 1, pulses: 128 * 960, notes: spread(count, 128) });
    let inCopy: number | string = "?";
    if (r.answer.startsWith("written")) {
      await copy(`${dir}/t2.xpj`);
      inCopy = Number(
        execFileSync("python3", ["-I", resolve(import.meta.dirname, "clips.py"), `${dir}/t2.xpj`, "count"]),
      );
    }
    console.log(
      `notes=${count} run=${i} bytes=${r.bytes} answer_ms=${r.ms} script_ms=${inScript(r.id)} in_copy=${inCopy} ${r.answer}`,
    );
    console.log((await send("t056clear", { track: TRACK, row: 1 })).answer);
    if (r.answer === "none") break;
  }
}
port.close();
