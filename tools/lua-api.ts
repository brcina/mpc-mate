/** Writes docs/lua-api/reference.md from api.json, sdk.json and notes.json (028, 064). */
import { writeFileSync } from "node:fs";
import { loadJoined, loadNotes, luaReference, REFERENCE_PATH, staleNotes } from "./lua-api/reference.ts";

const api = loadJoined();
const notes = loadNotes();
writeFileSync(REFERENCE_PATH, await luaReference(api, notes));
console.log(`wrote ${REFERENCE_PATH.pathname}`);

const stale = staleNotes(api, notes);
if (stale.length > 0)
  console.warn(`skipped, in notes.json but not in this firmware (remove or rename):\n  ${stale.join("\n  ")}`);
