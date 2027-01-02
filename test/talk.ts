/**
 * The MCP server against a made-up MPC with the song Berlin-35, for a talk with a fresh assistant (048/D16); run by
 * hand. Every request that would have written is noted in the file `TALK_LOG` names.
 */
import { appendFileSync, readFileSync } from "node:fs";
import { startMcpServer } from "../src/mcp.ts";
import type { Deps } from "../src/source.ts";
import { copyStream, fakeMidi, listingText, local, ok, stateLine, tempEnv } from "./helpers.ts";

const xpj = readFileSync(new URL("fixtures/Berlin-35.xpj", import.meta.url));
const open = "/media/a/Projects/Berlin-35.xpj";
const now = Math.floor(Date.now() / 1000);

const midi = fakeMidi((r) => {
  if (r.cmd === "ping") return "pong 5";
  if (r.cmd === "state") return "refused outdated";
  if (r.cmd !== "write") return "saved";
  appendFileSync(process.env.TALK_LOG!, `${r.text}\n`);
  const notes = Object.keys(r.fields.notes as object).length;
  return `written slot=0,${String(r.fields.row)} notes=${notes} events=${notes} selection=restored name=set steps=1-2`;
});

const deps: Deps = {
  // one cache for the whole talk, as on a computer: the server is started anew for every turn
  env: tempEnv({ XDG_CACHE_HOME: `${process.env.TALK_LOG}.cache` }, {}),
  midi: midi.midi,
  now: () => new Date(),
  run: async (args, { input }) => {
    const script = input?.toString() ?? "";
    if (script.startsWith("# mpc-mate fetch")) return ok(copyStream(xpj, now, 100));
    if (script.startsWith("d='")) return ok("NODIR\n");
    if (!args.includes("sh")) return ok(xpj);
    const files = [{ path: open, mtime: local(2026, 11, 28, 11, 21), size: xpj.length }];
    return ok(listingText(open, [["/media/a", ""]], files) + stateLine(100, now, true, "start-1"));
  },
};

await startMcpServer(deps);
