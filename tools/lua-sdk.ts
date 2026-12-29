/** Writes docs/lua-api/sdk.json from the reference page of a local copy of the SDK and says what changed. */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { difference, readSdk, SdkError, type Sdk } from "./lua-api/sdk.ts";

const PAGE = "features/code/midi-controller-scripts/docs/api-reference.md";
const SDK_JSON = new URL("../docs/lua-api/sdk.json", import.meta.url);

const folder = process.argv[2] ?? fileURLToPath(new URL("../../refs/mpc-sdk", import.meta.url));
const page = resolve(folder, PAGE);
if (!existsSync(page)) {
  console.error(`not found: ${page}\nGive the folder of the SDK: npm run lua-sdk -- <folder>`);
  process.exit(1);
}

try {
  const sdk = readSdk(readFileSync(page, "utf8"));
  const before: Sdk = existsSync(SDK_JSON) ? JSON.parse(readFileSync(SDK_JSON, "utf8")) : { firmware: "", tables: {} };
  const changes = difference(before, sdk);
  const text = JSON.stringify(sdk, null, 2) + "\n";
  if (existsSync(SDK_JSON) && readFileSync(SDK_JSON, "utf8") === text) console.log("nothing has changed");
  else {
    writeFileSync(SDK_JSON, text);
    console.log([...changes, `wrote ${fileURLToPath(SDK_JSON)}; now run npm run lua-api`].join("\n"));
  }
} catch (error) {
  if (!(error instanceof SdkError)) throw error;
  console.error(error.message);
  process.exitCode = 1;
}
