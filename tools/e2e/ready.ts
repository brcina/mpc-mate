/** What has to be there before the safety copy: password, switches, a first picture and sound (065, "Before the run"). */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { readSwitches, type Device } from "./device.ts";
import { SCREEN_PORT, ScreenError, type OpenScreen } from "./screen.ts";

export const PASSWORD_NAME = "MPC_SCREEN_PASSWORD";

export const NO_PASSWORD = `no password for the screen of the MPC on this computer. Set ${PASSWORD_NAME}, or write ${PASSWORD_NAME}=… into the file .env of the repository`;

/** The switches the test needs, with their names in Preferences > Enhancements. */
export const SWITCHES: [name: string, label: string][] = [
  ["Enabled", "Enable Enhancements"],
  ["UnverifiedControllerScripts", "Unverified Controller Scripts"],
  ["RemoteScreen", "Remote Screen"],
  ["RemoteScreenAllowControl", "Allow Remote Control"],
  ["RemoteScreenShareAudio", "Share Audio"],
];

function inFile(path: string): string | undefined {
  let text: string;
  try {
    text = readFileSync(path, "utf8").trim();
  } catch {
    return undefined;
  }
  const line = new RegExp(`^(?:export[ \t]+)?${PASSWORD_NAME}[ \t]*=(.*)$`, "m").exec(text);
  if (line) return line[1]!.trim() || undefined;
  // a single line is the password, unless it sets a variable of another name
  return text && !text.includes("\n") && !/^(export\s+)?[A-Z][A-Z0-9_]*\s*=/.test(text) ? text : undefined;
}

/** The environment, else `.env` in `root`, else the one of the main working folder of a worktree. */
export function findPassword(env: Record<string, string | undefined>, root: string): string | undefined {
  const given = env[PASSWORD_NAME]?.trim() || inFile(join(root, ".env"));
  if (given) return given;
  let common: string;
  try {
    common = execFileSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], {
      cwd: root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return undefined;
  }
  return inFile(join(dirname(common), ".env"));
}

/** As `findPassword`, and takes it out of `env`: the run and what it starts never get it. */
export function takePassword(env: Record<string, string | undefined>, root: string): string | undefined {
  const password = findPassword(env, root);
  delete env[PASSWORD_NAME];
  return password;
}

/** Throws with everything that is off; returns what was read, 0 or 1 by name. */
export async function checkSwitches(d: Device): Promise<Map<string, string>> {
  const read = await readSwitches(d);
  const problems: string[] = [];
  const off = SWITCHES.filter(([name]) => read.get(name) === "0").map(([, label]) => label);
  if (off.length) problems.push(`switched off on the MPC, switch on in Preferences > Enhancements: ${off.join(", ")}`);
  for (const [name, label] of SWITCHES)
    if (!read.has(name)) problems.push(`${label} is not in the settings of the MPC; renamed by a firmware update?`);
  if (problems.length) throw new Error(problems.join(". "));
  return read;
}

function reason(err: ScreenError): string {
  if (err.kind === "login")
    return "the MPC refused the login to its screen: the password is wrong, or it still blocks new attempts after a wrong one (wait up to 30 s)";
  if (err.kind === "busy")
    return "another viewer is connected to the screen of the MPC, which allows one. Close it and try again";
  if (err.kind === "timeout")
    return `${err.message}. Check the network to the MPC and try again; if it stays, restart the MPC`;
  const advice = err.kind === "closed" ? ". Check that the MPC is on and in the network, then try again" : "";
  return `no connection to the screen of the MPC (port ${SCREEN_PORT}): ${err.message}${advice}`;
}

/** Connects once, takes a picture (it may move) and a block of sound, and closes again. */
export async function firstPictureAndSound(open: OpenScreen, limitMs: number): Promise<void> {
  try {
    const screen = await open();
    try {
      await screen.still(0, limitMs);
      (await screen.listen()).stop();
    } finally {
      await screen.close();
    }
  } catch (err) {
    if (err instanceof ScreenError) throw new Error(reason(err));
    throw err;
  }
}
