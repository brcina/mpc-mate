import { test } from "node:test";
import assert from "node:assert/strict";
import { InMemoryTransport, LATEST_PROTOCOL_VERSION } from "@modelcontextprotocol/server";
import { startMcpServer } from "../src/mcp.ts";
import type { Deps } from "../src/source.ts";
import { fakeMidi, tempEnv, type ScriptReply } from "./helpers.ts";

const WRITTEN = "written slot=0,3 notes=256 events=256 selection=restored name=none steps=1-9";
const notes = Array.from({ length: 256 }, (_, i) => ({ note: 60, start: i / 64, length: 0.01, velocity: 100 }));
const args = { track: "Lead", scene: 3, beats: 8, notes };

interface Message {
  id?: number;
  method?: string;
  params?: { progressToken?: string | number; progress?: number; total?: number; message?: string };
  result?: { content: { text: string }[] };
}

const settle = async () => {
  for (let i = 0; i < 50; i++) await new Promise((resolve) => setImmediate(resolve));
};

/** A `write_clip` call over the protocol, with the answer of the script held back until `answer` is called. */
async function call(
  meta: object,
  sendings: ScriptReply[] = [],
  { count = notes.length, refuseProgress = false } = {},
) {
  let answer!: (reply: ScriptReply) => void;
  const held = new Promise<ScriptReply>((resolve) => (answer = resolve));
  let sent = 0;
  const midi = fakeMidi(() => sendings[sent++] ?? held, { ping: "pong 5" });
  const deps: Deps = {
    env: tempEnv({}, null),
    midi: midi.midi,
    now: () => new Date(0),
    run: async () => {
      throw new Error("a write needs no SSH call");
    },
  };
  const [client, server] = InMemoryTransport.createLinkedPair();
  const got: Message[] = [];
  if (refuseProgress) {
    const send = server.send.bind(server);
    server.send = (message, options) =>
      "method" in message && message.method === "notifications/progress"
        ? Promise.reject(new Error("not sent"))
        : send(message, options);
  }
  client.onmessage = (message) => void got.push(message as unknown as Message);
  await client.start();
  const served = startMcpServer(deps, server);
  await client.send({
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: { protocolVersion: LATEST_PROTOCOL_VERSION, capabilities: {}, clientInfo: { name: "t", version: "1" } },
  });
  await client.send({ jsonrpc: "2.0", method: "notifications/initialized" });
  await client.send({
    jsonrpc: "2.0",
    id: 2,
    method: "tools/call",
    params: { name: "write_clip", arguments: { ...args, notes: notes.slice(0, count) }, ...meta },
  });
  await settle();
  return {
    answer,
    progress: () => got.filter((m) => m.method === "notifications/progress").map((m) => m.params!),
    result: () => got.find((m) => m.id === 2)?.result?.content[0]!.text,
    close: async () => {
      await client.close();
      await served;
    },
  };
}

test("056/AK27: a client that asks for progress is told each part, then every 5 s the time passed and expected", async (t) => {
  t.mock.timers.enable({ apis: ["setInterval"] });
  const c = await call({ _meta: { progressToken: "p" } }, ["refused damaged"]);
  const parts = ["sent part 1 of 3", "sent part 2 of 3", "sent part 3 of 3"];
  // the first sending came back damaged, so the parts are counted from 1 again
  assert.deepEqual(
    c.progress().map((p) => p.message),
    [...parts, ...parts],
  );
  for (const seconds of [5, 10]) {
    t.mock.timers.tick(5000);
    await settle();
    assert.equal(c.progress().at(-1)!.message, `waiting for the MPC: about ${seconds} s passed, about 4 s expected`);
  }
  const values = c.progress().map((p) => p.progress);
  assert.deepEqual(
    values,
    values.map((_, i) => i + 1),
  );
  assert.ok(c.progress().every((p) => p.progressToken === "p" && p.total === undefined));
  c.answer(WRITTEN);
  await settle();
  assert.match(c.result()!, /^Written/);
  t.mock.timers.tick(20_000);
  await settle();
  assert.equal(c.progress().length, 8, "nothing after the answer");
  await c.close();
});

test("056/AK27: a client that does not ask gets no notification and the same answer", async (t) => {
  t.mock.timers.enable({ apis: ["setInterval"] });
  const c = await call({});
  t.mock.timers.tick(15_000);
  c.answer(WRITTEN);
  await settle();
  assert.match(c.result()!, /^Written/);
  assert.deepEqual(c.progress(), []);
  await c.close();
});

test("056/AK27: a write in one message reports no part, only the wait; 0 is a progress token", async (t) => {
  t.mock.timers.enable({ apis: ["setInterval"] });
  const c = await call({ _meta: { progressToken: 0 } }, [], { count: 1 });
  assert.deepEqual(c.progress(), []);
  t.mock.timers.tick(5000);
  await settle();
  const [report, ...more] = c.progress();
  assert.match(report!.message!, /^waiting for the MPC: about 5 s passed, about 1 s expected$/);
  assert.equal(report!.progressToken, 0);
  assert.deepEqual(more, []);
  c.answer(WRITTEN);
  await settle();
  await c.close();
});

test("056/AK27: nothing is reported after a wait without answer or after an error", async (t) => {
  t.mock.timers.enable({ apis: ["setInterval"] });
  for (const end of [{ reply: "none" }, { throws: { kind: "noCable" } }] satisfies ScriptReply[]) {
    const c = await call({ _meta: { progressToken: "p" } }, [end], { count: 1 });
    assert.ok(c.result(), "the call has ended");
    t.mock.timers.tick(20_000);
    await settle();
    assert.deepEqual(c.progress(), []);
    await c.close();
  }
});

test("056/AK27: a notification that cannot be sent changes nothing about the write", async (t) => {
  t.mock.timers.enable({ apis: ["setInterval"] });
  const c = await call({ _meta: { progressToken: "p" } }, [], { refuseProgress: true });
  t.mock.timers.tick(5000);
  await settle();
  c.answer(WRITTEN);
  await settle();
  assert.match(c.result()!, /^Written/);
  await c.close();
});
