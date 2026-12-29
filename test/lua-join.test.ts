import { test } from "node:test";
import assert from "node:assert/strict";
import { join } from "../tools/lua-api/join.ts";
import { type Api, loadApi, loadSdk, luaReference } from "../tools/lua-api/reference.ts";
import type { Sdk } from "../tools/lua-api/sdk.ts";

const path = { name: "path", type: "string" };
const api: Api = {
  firmware: "2",
  seen: "1",
  tables: {
    mpc: { functions: {}, properties: {} },
    "mpc.a": {
      functions: {
        Gap: { params: [{ name: null }] },
        Vague: { params: [], returns: "SampleData object" },
        Other: { params: [{ name: "x", type: "integer" }] },
        Old: { params: [] },
        OnLoad: {},
      },
      properties: { Solo: { program: false } },
    },
    "mpc.a.b": { functions: {}, properties: {} },
    "mpc.z": { functions: {}, properties: {} },
  },
  unseen: {
    Files: { Read: { params: [path] }, Kept: { params: [] } },
  },
};
const sdk: Sdk = {
  firmware: "3",
  tables: {
    "mpc.a": {
      functions: {
        Gap: { params: [{ name: "track", type: "string" }], returns: "nothing" },
        Vague: { params: [], returns: "table" },
        Other: { params: [{ name: "x", type: "number" }], returns: "nothing" },
      },
      properties: { Solo: { type: "boolean", access: "read/write" } },
    },
    "mpc.a.new[i]": { functions: {}, properties: { Name: { type: "string", access: "read-only" } } },
    "mpc.files": { functions: { Read: { params: [path], returns: "data" } }, properties: {} },
  },
};
const joined = join(api, sdk);
const a = joined.tables["mpc.a"]!;

test("064/R6: one entry per name, gaps filled, vaguer types not a difference", () => {
  assert.deepEqual(a.functions.Gap, {
    params: [{ name: "track", type: "string" }],
    returns: "nothing",
    sources: ["seen", "program", "SDK"],
  });
  assert.equal(a.functions.Vague!.returns, "SampleData object");
  assert.equal(a.functions.Vague!.differs, undefined);
  assert.deepEqual(a.functions.Other!.differs, { program: "(x: integer)", sdk: "(x: number)" });
  assert.deepEqual(a.properties.Solo, { type: "boolean", access: "read/write", sources: ["seen", "SDK"] });
});

test("064/R6: a real difference shows both below the table", async () => {
  const doc = await luaReference(joined, {});
  assert.ok(doc.includes("- `Other`: the program says `(x: integer)`, the SDK `(x: number)`."), doc);
});

test("064/R8, A9: what only one source has stays, with its mark", () => {
  assert.deepEqual(a.functions.Old!.sources, ["seen", "program"]);
  assert.deepEqual(a.functions.OnLoad!.sources, ["seen"]);
  assert.deepEqual(joined.tables["mpc.a.new[i]"]!.properties.Name!.sources, ["SDK"]);
  assert.deepEqual(Object.keys(joined.tables), ["mpc", "mpc.a", "mpc.a.b", "mpc.a.new[i]", "mpc.z", "mpc.files"]);
});

test("064/R7: what the SDK lists in a table of its own is no longer unseen", () => {
  assert.deepEqual(joined.tables["mpc.files"]!.functions.Read!.sources, ["program", "SDK"]);
  assert.deepEqual(joined.unseen, { Files: { Kept: { params: [] } } });
  const gone = join({ ...api, unseen: { Files: { Read: api.unseen.Files!.Read! } } }, sdk);
  assert.deepEqual(gone.unseen, {});
});

test("064/R7: a function with other names of its arguments is not taken for the one in the SDK", () => {
  const other = { ...api, unseen: { Files: { Read: { params: [{ name: "file", type: "string" }] } } } };
  assert.deepEqual(join(other, sdk).unseen, other.unseen);
});

test("064/A9: every entry of api.json is still in the reference", () => {
  const api = loadApi();
  const real = join(api, loadSdk());
  for (const [name, t] of Object.entries(api.tables)) {
    const now = real.tables[name]!;
    for (const member of Object.keys(t.functions)) assert.ok(now.functions[member], `${name}.${member}`);
    for (const member of Object.keys(t.properties)) assert.ok(now.properties[member], `${name}.${member}`);
  }
  for (const [owner, functions] of Object.entries(api.unseen))
    for (const member of Object.keys(functions))
      assert.ok(
        real.unseen[owner]?.[member] || Object.values(real.tables).some((t) => t.functions[member]),
        `${owner}.${member}`,
      );
});
