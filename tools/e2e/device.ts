/** What the end-to-end test does on the MPC over SSH: look, the safety copy, and its own files (038). */
import { spawn } from "node:child_process";
import { CHANNEL_ROOTS } from "../../src/channel.ts";
import type { Config } from "../../src/config.ts";
import { transfer } from "../../src/device.ts";
import type { BuiltScript } from "../../src/install.ts";
import { decodeXmlEntities } from "../../src/projects.ts";
import { makeSpawnSsh, shellQuote as q, ssh, type SshRunner } from "../../src/ssh.ts";
import { decodeXpj } from "../../src/xpj.ts";

export interface E2eRoots {
  /** Safety copies of songs. */
  safety: string;
  /** The test project and what the test saves; the script of the test has the same path written into it. */
  e2e: string;
  devices: string;
  /** Where the script of mpc-mate saves its copy. */
  work: string;
  currentProject: string;
  /** The settings of the MPC, with the switches of the enhancements. */
  settings: string;
  /** Where the app leaves its minidumps. */
  sentry: string;
}

export const E2E_ROOTS: E2eRoots = {
  safety: "/nvme/mpc-mate-safety",
  e2e: "/nvme/mpc-mate-e2e",
  devices: "/nvme/MPC Documents/Devices",
  work: CHANNEL_ROOTS.copy,
  currentProject: CHANNEL_ROOTS.currentProject,
  settings: "/data/Settings/MPC/MPC.settings",
  sentry: "/data/sentry/.sentry-db",
};

export const TEST_NAME = "mpc-mate-test";
export const testProject = (roots: E2eRoots) => `${roots.e2e}/${TEST_NAME}.xpj`;
export const savedProject = (roots: E2eRoots) => `${roots.e2e}/after.xpj`;
/** The one copy made while the test project was open (D9). */
export const ownCopyDir = (roots: E2eRoots) => `${roots.e2e}/own-copy`;
export const SAFETY_COPIES = 3;

/** Ctrl+C in a terminal goes to its whole process group: `ssh` in a group of its own finishes its call. */
export const ownGroupSsh: SshRunner = makeSpawnSsh(((command: string, args: string[], options: object) =>
  spawn(command, args, { ...options, detached: true })) as typeof spawn);

const whole = (body: string) => `main() {\n${body}\n}\nmain\n`;

export interface Device {
  run: SshRunner;
  config: Config;
  roots: E2eRoots;
}

async function sh(d: Device, script: string): Promise<string> {
  return (await ssh(d.run, d.config, ["sh", "-s"], whole(script))).toString("utf8");
}

export function lookScript(roots: E2eRoots, dropAutoSave: boolean): string {
  const autoSave = q(`${roots.e2e}/${TEST_NAME}_[AutoSave]`);
  return `${dropAutoSave ? `rm -rf ${autoSave} || return 1\n` : ""}app=$(systemctl show acvs -p InvocationID --value)
pid=$(systemctl show acvs -p MainPID --value)
v=$(sed -n 's/.*name="lastProjectPath"[[:space:]]*val="\\([^"]*\\)".*/\\1/p' ${q(roots.currentProject)} | head -n 1)
printf 'LOOK\\t%s\\t%s\\t%s\\n' "$app" "$pid" "$v"`;
}

export interface Seen {
  /** This start of the app; another id means it was restarted. */
  app: string;
  /** Its process, "0" if there is none. */
  pid: string;
  /** The open project, "" if it was never saved. */
  project: string;
}

export async function look(d: Device, { dropAutoSave = false } = {}): Promise<Seen> {
  const out = await sh(d, lookScript(d.roots, dropAutoSave));
  const m = /^LOOK\t([^\t\n]*)\t([^\t\n]*)\t(.*)$/m.exec(out);
  if (!m?.[2]) throw new Error("the MPC did not say which project is open");
  return { app: m[1]!, pid: m[2], project: decodeXmlEntities(m[3]!) };
}

/** The switches of Preferences > Enhancements. The filter runs on the MPC, so that no password of the file leaves it. */
export async function readSwitches(d: Device): Promise<Map<string, string>> {
  const out = await sh(
    d,
    `[ -r ${q(d.roots.settings)} ] || { echo "cannot read the settings of the MPC" >&2; return 1; }
grep -o 'name="Enhancements\\.[A-Za-z0-9_]*" val="[01]"' ${q(d.roots.settings)} | grep -v Password
return 0`,
  );
  return new Map([...out.matchAll(/^name="Enhancements\.(\w+)" val="([01])"$/gm)].map((m) => [m[1]!, m[2]!]));
}

/** Where the journal of the app ends now; what comes later is read from here, whatever the clock of the MPC says. */
export async function journalCursor(d: Device): Promise<string> {
  const out = await sh(d, "journalctl -u acvs -n 0 --show-cursor");
  const cursor = /^-- cursor: (.+)$/m.exec(out)?.[1];
  if (!cursor) throw new Error("the journal of the MPC names no cursor");
  return cursor.trim();
}

export async function journalSince(d: Device, cursor: string): Promise<string> {
  return sh(d, `journalctl -u acvs --after-cursor=${q(cursor)}`);
}

/** The minidumps of the app with their sizes. */
export async function listDumps(d: Device): Promise<{ path: string; size: number }[]> {
  const out = await sh(
    d,
    `for f in ${q(`${d.roots.sentry}/pending`)}/*.dmp ${q(`${d.roots.sentry}/completed`)}/*.dmp; do
  [ -f "$f" ] && stat -c '%s %n' "$f"
done
return 0`,
  );
  return [...out.matchAll(/^(\d+) (.+)$/gm)].map((m) => ({ size: Number(m[1]), path: m[2]! }));
}

/** A sample left from another song could otherwise stay in the copy. */
export async function clearWorkCopy(d: Device): Promise<void> {
  await sh(d, `rm -rf ${q(`${d.roots.work}/copy.xpj`)} ${q(`${d.roots.work}/copy_[ProjectData]`)}`);
}

/** The samples the copy names that are not in its data folder. */
export async function missingSamples(d: Device): Promise<string[]> {
  const xpj = await transfer(d.run, d.config, `${d.roots.work}/copy.xpj`);
  const samples = (decodeXpj(xpj).data.samples ?? []) as { path?: string }[];
  const data = q(`${d.roots.work}/copy_[ProjectData]`);
  const out = await sh(d, `[ -d ${data} ] || return 0\ncd ${data} && find . -type f`);
  const there = new Set(out.split("\n").map((l) => l.replace(/^\.\//, "")));
  return samples.flatMap((s) => (s.path && !there.has(s.path) ? [s.path] : []));
}

/**
 * Moves the copy to `<dir>/<name>.xpj`, marks it as made by the test and deletes the oldest marked ones beyond `keep`.
 * The mark holds the time of the file and `at`, the time of this computer: the clock of the MPC may have been set back.
 * A copy the user has saved again has another time than its mark says: it stays and does not count (D13). `open` and the
 * new copy are never deleted. The names do not go through `ls`: BusyBox prints umlauts as `?`.
 */
export function keepScript(roots: E2eRoots, dir: string, name: string, keep: number, open: string, at: Date): string {
  return `w=${q(roots.work)}
d=${q(dir)}
n=${q(name)}
mkdir -p "$d" || return 1
[ -f "$w/copy.xpj" ] || { echo NOCOPY; return 0; }
[ -e "$d/$n.xpj" ] && { echo EXISTS; return 0; }
[ -e "$d/$n"'_[ProjectData]' ] && { echo EXISTS; return 0; }
if [ -d "$w/copy_[ProjectData]" ]; then mv "$w/copy_[ProjectData]" "$d/$n"'_[ProjectData]' || return 1; fi
mv "$w/copy.xpj" "$d/$n.xpj" || return 1
t=$(stat -c %Y "$d/$n.xpj") || return 1
printf '%s %s\\n' "$t" ${Math.floor(at.getTime() / 1000)} > "$d/$n.made" || return 1
sync
while :; do
  count=0
  oldest=
  for m in "$d"/*.made; do
    p="\${m%.made}.xpj"
    [ -f "$p" ] || { rm -f "$m"; continue; }
    t=
    made=
    read -r t made < "$m"
    [ -n "$made" ] && [ "$(stat -c %Y "$p")" = "$t" ] || continue
    count=$((count + 1))
    [ "$p" = ${q(open)} ] && continue
    [ "$p" = "$d/$n.xpj" ] && continue
    if [ -z "$oldest" ] || [ "$made" -lt "$first" ]; then oldest=$m; first=$made; fi
  done
  [ "$count" -gt ${keep} ] && [ -n "$oldest" ] || break
  b="\${oldest%.made}"
  rm -rf "$b.xpj" "$b"'_[ProjectData]' "$b"'_[AutoSave]' "$oldest" || return 1
done
echo KEPT`;
}

export async function keepCopy(d: Device, dir: string, project: string, keep: number, at: Date): Promise<string> {
  const name = copyName(project, at);
  const out = (await sh(d, keepScript(d.roots, dir, name, keep, project, at))).trim();
  if (out !== "KEPT") throw new Error(`the safety copy could not be kept (${out || "no answer"})`);
  return name;
}

/** `<song> 2026-12-29 21-05-33`; `unnamed` for a project that was never saved. */
export function copyName(project: string, at: Date): string {
  const song = project.slice(project.lastIndexOf("/") + 1).replace(/\.xpj$/i, "") || "unnamed";
  const two = (n: number) => String(n).padStart(2, "0");
  return `${song} ${at.getFullYear()}-${two(at.getMonth() + 1)}-${two(at.getDate())} ${two(at.getHours())}-${two(at.getMinutes())}-${two(at.getSeconds())}`;
}

async function write(d: Device, path: string, data: Buffer): Promise<void> {
  await ssh(d.run, d.config, [`cat > ${q(path)}`], data);
}

/** The test project fresh from the repo; what an earlier run left of it goes first (D3). */
export async function placeProject(d: Device, data: Buffer): Promise<void> {
  const b = `${d.roots.e2e}/${TEST_NAME}`;
  await sh(
    d,
    `mkdir -p ${q(d.roots.e2e)} && rm -rf ${q(`${b}.xpj`)} ${q(`${b}_[ProjectData]`)} ${q(`${b}_[AutoSave]`)} ${q(savedProject(d.roots))} ${q(`${d.roots.e2e}/after_[ProjectData]`)}`,
  );
  await write(d, testProject(d.roots), data);
}

const scriptDir = (roots: E2eRoots) => `${roots.devices}/mpc-mate-e2e`;

/** The .ini comes last: without it nothing loads. */
export async function placeScript(d: Device, script: BuiltScript): Promise<void> {
  const dir = scriptDir(d.roots);
  await sh(d, `rm -rf ${q(dir)} && mkdir -p ${q(dir)}`);
  await write(d, `${dir}/${script.name}.lua`, script.lua);
  await write(d, `${dir}/${script.name}.ini`, script.ini);
}

export async function removeTestScript(d: Device): Promise<void> {
  await sh(d, `rm -rf ${q(scriptDir(d.roots))} && sync`);
}
