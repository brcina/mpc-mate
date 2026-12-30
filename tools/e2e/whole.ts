/**
 * The criteria of 065 that need a whole run of `npm run e2e` from outside: a wrong password, the password in the output,
 * the pictures and a clean `git status`. `node tools/e2e/whole.ts`, on the real MPC.
 */
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadConfig } from "../../src/config.ts";
import { spawnSsh, ssh } from "../../src/ssh.ts";

const root = fileURLToPath(new URL("../..", import.meta.url));
const git = (...args: string[]) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();

/** Found here as the requirements say, not with the code under test. */
function password(): string {
  const env = process.env.MPC_SCREEN_PASSWORD?.trim();
  if (env) return env;
  const main = join(git("rev-parse", "--path-format=absolute", "--git-common-dir"), "..");
  const file = [join(root, ".env"), join(main, ".env")].find((f) => existsSync(f));
  assert.ok(file, "no password: neither MPC_SCREEN_PASSWORD nor .env");
  const text = readFileSync(file, "utf8").trim();
  const value = (/^(?:export[ \t]+)?MPC_SCREEN_PASSWORD[ \t]*=(.*)$/m.exec(text)?.[1] ?? text).trim();
  assert.ok(value && !value.includes("\n"), `no password in ${file}`);
  return value;
}

function e2e(secret: string) {
  const r = spawnSync(process.execPath, ["tools/e2e.ts"], {
    cwd: root,
    encoding: "utf8",
    env: { ...process.env, MPC_SCREEN_PASSWORD: secret },
  });
  const output = r.stdout + r.stderr;
  return { code: r.status, output };
}

/** Never shows the password, also not in the message of a failed assertion. */
function withoutSecret(output: string, secret: string) {
  assert.ok(!output.includes(secret), "the password is in the output of the run");
}

/** Names and times in the three places of a copy, and whether the script of the test is there. */
async function places(): Promise<string> {
  const script = `for d in /nvme/mpc-mate-safety /nvme/mpc-mate-e2e/own-copy /nvme/mpc-mate; do
  echo "== $d"
  [ -d "$d" ] && find "$d" -exec stat -c '%Y %n' {} + | sort -k 2
done
[ -e "/nvme/MPC Documents/Devices/mpc-mate-e2e" ] && echo "TEST SCRIPT THERE"
true
`;
  return (await ssh(spawnSsh, loadConfig(process.env), ["sh", "-s"], script)).toString("utf8");
}

const step = (name: string) => console.log(`\n== ${name}`);
const right = password();
const status = git("status", "--porcelain");

step("a wrong password ends the run before the safety copy");
const wrong = `wrong-${process.pid}`;
const before = await places();
assert.ok(!before.includes("TEST SCRIPT THERE"), "the script of the test is on the MPC already");
const refused = e2e(wrong);
// searched first, shown afterwards
withoutSecret(refused.output, wrong);
withoutSecret(refused.output, right);
console.log(refused.output.replaceAll(right, "<password>"));
assert.equal(refused.code, 2, "exit code with a wrong password");
assert.match(refused.output, /^Not started: .*(password|login)/im);
assert.equal(await places(), before, "something was written on the MPC");

// the MPC refuses new attempts for a while after a wrong password
await new Promise((resolve) => setTimeout(resolve, 31_000));

step("the whole run");
const whole = e2e(right);
withoutSecret(whole.output, right);
console.log(whole.output.replaceAll(right, "<password>"));
assert.equal(whole.code, 0, "exit code of the whole run");
for (const name of ["Install", "Write", "Copy", "Refuse", "Take back", "Screen", "Sound", "Interface"])
  assert.match(whole.output, new RegExp(`^ok +${name}$`, "m"));
assert.match(whole.output, /^To be looked at: 3 pictures$/m);

step("the pictures are cut out and halved");
const pictures = [...whole.output.matchAll(/^ +(\S+\.png) +(.+)$/gm)].map((m) => m[1]!);
assert.equal(pictures.length, 3, "pictures named in the report");
assert.equal(new Set(pictures).size, 3, "a picture overwrites another one");
const sizes = pictures.map((file) => {
  const png = readFileSync(join(root, file));
  assert.equal(png.subarray(1, 4).toString("latin1"), "PNG", file);
  return `${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`;
});
assert.deepEqual(sizes, ["319x368", "80x368", "319x368"]);

step("the run leaves git as it was");
assert.equal(git("status", "--porcelain"), status);

console.log("\nAll passed. The questions of the pictures are still to be answered.");
