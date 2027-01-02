/** A tool call as a client makes it: over the protocol, to the server of `mpc-mate mcp`, with its schema (056). */
import { InMemoryTransport, LATEST_PROTOCOL_VERSION } from "@modelcontextprotocol/server";
import { startMcpServer } from "../../src/mcp.ts";
import type { Deps } from "../../src/source.ts";

export interface ToolAnswer {
  isError: boolean;
  text: string;
}

interface Reply {
  id?: number;
  result?: { isError?: boolean; content?: { text?: string }[] };
  error?: { message: string };
}

export async function callTool(deps: Deps, name: string, args: object): Promise<ToolAnswer> {
  const [client, server] = InMemoryTransport.createLinkedPair();
  const waiting = new Map<number, (reply: Reply) => void>();
  client.onmessage = (message) => {
    const reply = message as unknown as Reply;
    if (reply.id !== undefined) waiting.get(reply.id)?.(reply);
  };
  await client.start();
  // the server as the CLI starts it, with the other end of the pair instead of stdio
  const served = startMcpServer(deps, server);
  const request = async (id: number, method: string, params: object) => {
    const answered = new Promise<Reply>((resolve) => waiting.set(id, resolve));
    await client.send({ jsonrpc: "2.0", id, method, params: { ...params } });
    const reply = await answered;
    if (reply.error) throw new Error(`${method}: ${reply.error.message}`);
    return reply.result!;
  };
  try {
    await request(1, "initialize", {
      protocolVersion: LATEST_PROTOCOL_VERSION,
      capabilities: {},
      clientInfo: { name: "e2e", version: "1" },
    });
    await client.send({ jsonrpc: "2.0", method: "notifications/initialized" });
    const result = await request(2, "tools/call", { name, arguments: args });
    return { isError: result.isError === true, text: (result.content ?? []).map((c) => c.text ?? "").join("\n") };
  } finally {
    await client.close();
    await served;
  }
}
