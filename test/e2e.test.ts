import { test } from "node:test";
import { spawn, spawnSync } from "node:child_process";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { configFile } from "../src/config.ts";
import { clipsOf, difference, expected, type FoundClip } from "../tools/e2e/compare.ts";
import { copyName, keepScript, E2E_ROOTS } from "../tools/e2e/device.ts";
import { timeLines } from "../tools/e2e/report.ts";
import { startsAttempt } from "../tools/e2e/groups.ts";
import { envWith } from "../tools/e2e/run.ts";
import { requestText } from "../src/channel.ts";
import { fakeE2eMpc, TEST_PROJECT, TRACKS, type FakeOptions } from "./e2e-mpc.ts";
import { parseProject } from "../src/parse.ts";
import { decodeXpj } from "../src/xpj.ts";

const GROUPS = [
  "Install",
  "Write",
  "Long clips",
  "Track types",
  "Copy",
  "Refuse",
  "Take back",
  "Screen",
  "Sound",
  "Interface",
];
const groupLines = (lines: string[]) => lines.filter((l) => /^(ok|FAILED|not run) /.test(l));

test("056/AK33: an attempt begins with a write in one message or with its first part", () => {
  const part = (k: number) => requestText("x", "part", { k, n: 12, data: requestText("x", "write") });
  assert.ok(startsAttempt(`${requestText("x", "write")}\n--sum x 1`));
  assert.ok(startsAttempt(`${part(1)}\n--sum x 1`));
  assert.ok(!startsAttempt(part(2)));
  assert.ok(!startsAttempt(part(11)));
  assert.ok(!startsAttempt(requestText("x", "state")));
});

async function run(o: FakeOptions = {}) {
  const mpc = fakeE2eMpc(o);
  const code = await mpc.e2e();
  return { mpc, code, text: mpc.lines.join("\n") };
}

test("038/D4, D8: all ten groups pass against a made-up MPC, and the test leaves only its project behind", async () => {
  const { mpc, code, text } = await run();
  assert.equal(code, 0, text);
  assert.deepEqual(
    groupLines(mpc.lines),
    GROUPS.map((g) => `ok      ${g}`),
  );
  assert.match(text, /^Safety copy: Internal > mpc-mate-safety > My Song 2026-12-29 /);
  assert.match(text, /Tested: script newbuild, branch test/);
  assert.match(text, /The test project is open on the MPC\./);
  assert.match(text, /ping 10 ms, state 10 ms · write 8 notes 10 ms, 256 notes 10 ms · long clip with 256 notes 10 ms/);
  assert.deepEqual(mpc.ls("nvme/MPC Documents/Devices"), ["mpc-mate"]);
  // the settings of the user are only read (D11)
  assert.equal(readFileSync(configFile(mpc.env), "utf8"), JSON.stringify({ readOnly: true }));
});

test("--only runs Install and the named groups, and says which ran", async () => {
  const mpc = fakeE2eMpc();
  assert.equal(await mpc.e2e({ only: ["take back", "Copy"] }), 0, mpc.lines.join("\n"));
  assert.deepEqual(
    groupLines(mpc.lines),
    GROUPS.map((g) => `${["Install", "Copy", "Take back"].includes(g) ? "ok     " : "not run"} ${g}`),
  );
  assert.match(mpc.lines.join("\n"), /^Partial run, only Install and take back, Copy$/m);
});

test("--only with a name that is no group, or with none, starts nothing", async () => {
  for (const only of [["Scren"], []]) {
    const mpc = fakeE2eMpc();
    assert.equal(await mpc.e2e({ only }), 2);
    assert.match(
      mpc.lines.join("\n"),
      /^Not started: --only takes these groups: Write, Long clips, Track types, Copy, /,
    );
    assert.deepEqual(mpc.commands, []);
  }
});

test("038/D5, D11: the safety copy is made before anything is installed or written", async () => {
  const { mpc } = await run();
  assert.ok(mpc.commands.indexOf("save") < mpc.commands.indexOf("reload"));
  const kept = mpc.calls.findIndex((c) => c.includes("echo KEPT"));
  const install = mpc.calls.findIndex((c) => c.includes("mpc-mate-install"));
  assert.ok(kept >= 0 && kept < install, `${kept} ${install}`);
});

const notStarted: [string, FakeOptions, RegExp][] = [
  ["no answer", { answers: { ping: null } }, /does not answer/],
  ["an old script", { answers: { ping: "pong 3" } }, /too old/],
  ["playing", { playing: true }, /is playing/],
  ["recording", { recording: true }, /is recording/],
  ["a dialog", { popup: () => "MPC Question" }, /dialog or menu/],
  ["a failed save", { answers: { save: "refused failed" } }, /safety copy could not be made/],
  ["a missing sample", { samples: { named: ["a.wav", "b.wav"], there: ["a.wav"] } }, /samples missing: b\.wav/],
];
for (const [name, options, reason] of notStarted) {
  test(`038/D1, D5: ${name}: not started, nothing installed or loaded`, async () => {
    const { mpc, code, text } = await run(options);
    assert.equal(code, 2);
    assert.match(text, /^Not started: /);
    assert.match(text, reason);
    assert.ok(!mpc.commands.some((c) => c === "reload" || c.startsWith("e2e:")), mpc.commands.join());
    assert.deepEqual(mpc.ls("nvme/MPC Documents/Devices"), []);
    assert.deepEqual(mpc.ls("nvme/mpc-mate-safety"), []);
    assert.deepEqual(mpc.ls("nvme/mpc-mate-e2e"), []);
  });
}

const beforeTheRun: [string, FakeOptions, RegExp][] = [
  ["no password", { password: null }, /no password for the screen of the MPC.*MPC_SCREEN_PASSWORD/],
  // without these two no script answers: the switch is named, not the USB cable (065/D11)
  [
    "enhancements off",
    { switches: { Enabled: "0" }, answers: { ping: null } },
    /switched off.*Preferences > Enhancements: Enable Enhancements$/m,
  ],
  [
    "unverified scripts off",
    { switches: { UnverifiedControllerScripts: "0" }, answers: { ping: null } },
    /Enhancements: Unverified Controller Scripts$/m,
  ],
  [
    "several switches off",
    { switches: { RemoteScreen: "0", RemoteScreenAllowControl: "0", RemoteScreenShareAudio: "0" } },
    /Enhancements: Remote Screen, Allow Remote Control, Share Audio$/m,
  ],
  [
    "a switch missing",
    { switches: { RemoteScreenShareAudio: null } },
    /Share Audio is not in the settings of the MPC; renamed by a firmware update\?/,
  ],
  ["a wrong password", { password: "wrong-one" }, /refused the login.*password is wrong.*blocks new attempts/],
  ["another viewer", { screen: { full: true } }, /another viewer is connected/],
  ["a broken connection", { screen: { hangUp: "after-init" } }, /no connection to the screen.*port 7447/],
  ["no picture", { screen: { noPicture: true } }, /no picture from the MPC within/],
  ["no sound", { screen: { noSound: true } }, /no sound data from the MPC within/],
  ["no sound offered", { screen: { noAudio: true } }, /no sound data from the MPC within/],
];
for (const [name, options, reason] of beforeTheRun) {
  test(`065: ${name}: not started, nothing written, no password in the output`, async () => {
    const { mpc, code, text } = await run(options);
    assert.equal(code, 2, text);
    assert.match(text, /^Not started: /);
    assert.match(text, reason);
    assert.doesNotMatch(text, /USB cable|secret|wrong-one/);
    assert.ok(!mpc.commands.some((c) => c === "save" || c === "reload" || c.startsWith("e2e:")), mpc.commands.join());
    assert.ok(!mpc.calls.some((c) => c.includes("rm -rf")), mpc.calls.join("\n"));
    assert.deepEqual(mpc.ls("nvme/MPC Documents/Devices"), []);
    assert.deepEqual(mpc.ls("nvme/mpc-mate-safety"), []);
    assert.deepEqual(mpc.ls("nvme/mpc-mate-e2e"), []);
  });
}

test("065: with everything there the run starts and logs in to the screen before the safety copy", async () => {
  const { mpc, text } = await run();
  assert.match(text, /^Safety copy: /);
  assert.doesNotMatch(text, /secret/);
  // the password of the settings file never leaves the MPC
  assert.ok(mpc.calls.some((c) => c.includes("grep -v Password")));
  assert.deepEqual(
    groupLines(mpc.lines).slice(0, 5),
    GROUPS.slice(0, 5).map((g) => `ok      ${g}`),
  );
});

test("038/D5: a project never saved is copied as unnamed, with its samples", async () => {
  const { mpc, code } = await run({ project: "", samples: { named: ["a.wav"], there: ["a.wav"] } });
  assert.equal(code, 0, mpc.lines.join("\n"));
  const names = mpc.ls("nvme/mpc-mate-safety");
  assert.equal(names.length, 3, names.join());
  assert.match(names.join(), /^unnamed 2026-12-29 [\d-]+\.made,.*\.xpj,.*_\[ProjectData\]$/);
});

test("038/D9: with the test project open the copy goes to a place of its own, with room for one", async () => {
  const mpc = fakeE2eMpc({ project: TEST_PROJECT });
  assert.equal(await mpc.e2e(), 0, mpc.lines.join("\n"));
  assert.match(mpc.lines[0]!, /mpc-mate-e2e > own-copy > mpc-mate-test/);
  assert.equal(await mpc.e2e(), 0, mpc.lines.join("\n"));
  assert.equal(mpc.ls("nvme/mpc-mate-e2e/own-copy").filter((n) => n.endsWith(".xpj")).length, 1);
  assert.deepEqual(mpc.ls("nvme/mpc-mate-safety"), []);
});

/** Keeps copies in a folder of its own; the laptop says one minute later each time. */
function keeper(shell: string[] = ["sh"], env: Record<string, string> = {}) {
  const mpc = fakeE2eMpc();
  const dir = `${mpc.root}/safety`;
  const roots = { ...E2E_ROOTS, work: `${mpc.root}/nvme/mpc-mate` };
  let minute = 0;
  /** `clock`: what the clock of the MPC says when the copy is made, in seconds from now. */
  const keep = (name: string, { clock = 0, open = "" } = {}) => {
    mpc.put("nvme/mpc-mate/copy.xpj", "x");
    mpc.put("nvme/mpc-mate/copy_[ProjectData]/a.wav", "x");
    stamp("nvme/mpc-mate/copy.xpj", clock);
    const at = new Date(Date.UTC(2026, 11, 29, 21, minute++));
    const script = `main() {\n${keepScript(roots, dir, name, 3, open, at)}\n}\nmain`;
    const r = spawnSync(shell[0]!, [...shell.slice(1), "-c", script], { env: { PATH: process.env.PATH!, ...env } });
    assert.equal(String(r.stdout).trim(), "KEPT", String(r.stderr));
    if (existsSync(mpc.at(`safety/${name}.made`))) stamp(`safety/${name}.made`, clock);
  };
  const stamp = (path: string, clock: number) =>
    utimesSync(mpc.at(path), Date.now() / 1000 + clock, Date.now() / 1000 + clock);
  const songs = () =>
    mpc
      .ls("safety")
      .filter((n) => n.endsWith(".xpj"))
      .map((n) => n.slice(0, -4));
  return { mpc, dir, keep, stamp, songs };
}

test("038/D9, D13: three copies stay; a foreign file, a copy saved again and the open one are not deleted", () => {
  const { mpc, dir, keep, stamp, songs } = keeper();
  mpc.put("safety/mine.xpj", "x");
  keep("saved again", { clock: -900 });
  stamp("safety/saved again.xpj", 0);
  keep("open one", { clock: -800 });
  keep("first", { clock: -700 });
  keep("second", { clock: -600 });
  keep("third", { clock: -500, open: `${dir}/open one.xpj` });
  assert.deepEqual(songs(), ["mine", "open one", "saved again", "second", "third"]);
  assert.ok(!existsSync(mpc.at("safety/first_[ProjectData]")));
  assert.ok(existsSync(mpc.at("safety/open one_[ProjectData]/a.wav")));
});

test("038/D9: after the clock of the MPC was set back the last three copies stay", () => {
  const { keep, songs } = keeper();
  for (const [name, clock] of [
    ["a", 3000],
    ["b", 2000],
    ["c", 1000],
  ] as const)
    keep(name, { clock });
  keep("new 1");
  assert.deepEqual(songs(), ["b", "c", "new 1"]);
  keep("new 2");
  assert.deepEqual(songs(), ["c", "new 1", "new 2"]);
});

test("038/D13: a copy saved again after the clock of the MPC was set back is not deleted", () => {
  const { keep, stamp, songs } = keeper();
  keep("saved again", { clock: 3000 });
  stamp("safety/saved again.xpj", 0);
  for (const name of ["a", "b", "c", "d"]) keep(name);
  assert.deepEqual(songs(), ["b", "c", "d", "saved again"]);
});

const noBusybox = spawnSync("busybox", ["true"]).status !== 0;
test("038/D9: songs with umlauts and quotes are rotated by BusyBox too", { skip: noBusybox }, () => {
  const { keep, songs } = keeper(["busybox", "sh"], { LC_ALL: "C" });
  const names = [0, 1, 2, 3, 4].map((i) => `Frühstück -n it's "x" ${i}`);
  names.forEach((name, i) => keep(name, { clock: i * 100 - 900 }));
  assert.deepEqual(songs(), names.slice(2));
});

test("048: the copies of the user are not seen, as the pads would come from their song", () => {
  const { env, dir } = envWith({ XDG_CACHE_HOME: "/home/x/.cache" }, false);
  rmSync(dir, { recursive: true });
  assert.equal(env.XDG_CACHE_HOME, dir);
});

test("048: the script of the test and the made-up MPC know the tracks of the test project", () => {
  const xpj = readFileSync(new URL("fixtures/mpc-mate-test.xpj", import.meta.url));
  const tracks = parseProject(decodeXpj(xpj))
    .tracks.map((t) => t.name)
    .slice(0, TRACKS.length);
  const lua = readFileSync(new URL("../tools/e2e/mpce2e.lua", import.meta.url), "utf8");
  const listed = [...(/^local TRACKS = \{([\s\S]*?)\}/m.exec(lua)?.[1] ?? "").matchAll(/"([^"]*)"/g)].map((m) => m[1]);
  assert.equal(TRACKS.length, 8);
  assert.deepEqual([...tracks].sort(), [...TRACKS].sort());
  assert.deepEqual([...listed].sort(), [...TRACKS].sort());
});

const broken: [string, FakeOptions, RegExp][] = [
  ["Write", { faults: { late: true } }, /FAILED {2}Write: Lead, scene 1, note 1: expected .*start 0.*found .*start 1/],
  [
    "Long clips",
    { faults: { shortLong: true } },
    /FAILED {2}Long clips: AK1: Lead, scene 1: expected a length of 122880 pulses.*AK1 over MCP: Lead, scene 4: expected a length/,
  ],
  ["Copy", { faults: { noAdded: true } }, /FAILED {2}Copy: Lead 2, scene 2: expected 10 notes, found 8/],
  ["Write", { faults: { short: true } }, /FAILED {2}Write: Lead, scene 1: expected a length of 1920 pulses/],
  [
    "Track types",
    { faults: { wrongPad: true } },
    /FAILED {2}Track types: Drums, scene 1, note 1: expected pitch 36 .*found pitch 37 /,
  ],
  [
    "Refuse",
    { faults: { anyTrack: true } },
    /FAILED {2}Refuse: note numbers on the drum track: expected the refusal "padsNeeded", but it was done/,
  ],
  ["Take back", { faults: { keptOnTakeBack: true } }, /FAILED {2}Take back: Drums, scene 1: expected no clip/],
  ["Take back", { faults: { noHistory: true } }, /FAILED {2}Take back: taking back after a change/],
];
for (const [name, options, line] of broken) {
  test(`038/D8: ${name} broken: it fails and says why, the others run`, async () => {
    const { mpc, code, text } = await run(options);
    assert.equal(code, 1, text);
    assert.match(text, line);
    const results = groupLines(mpc.lines);
    // a fault in writing shows in every group that compares notes
    if (name !== "Write") assert.equal(results.filter((l) => l.startsWith("ok")).length, GROUPS.length - 1, text);
    assert.match(text, /groups failed\. The tested script is still on the MPC/);
    const file = join(mpc.outDir, `${name.toLowerCase().replaceAll(" ", "-")}.xpj`);
    assert.ok(existsSync(file), file);
    // the state that failed, not one from before
    if (name === "Refuse") assert.ok(clipsOf(readFileSync(file)).some((c) => c.track === "Drums"));
  });
}

test("038/D8: a group that fails before it has saved anything leaves its project file too", async () => {
  const { mpc, code } = await run({ answers: { write: "refused failed" } });
  assert.equal(code, 1);
  assert.ok(existsSync(join(mpc.outDir, "write.xpj")));
});

test("056: a failed check of the long clips does not keep the ones behind it from running", async () => {
  const mpc = fakeE2eMpc({ answers: { write: "refused failed" } });
  await mpc.e2e({ only: ["Long clips"] });
  const text = mpc.lines.join("\n");
  const line = /FAILED {2}Long clips: .*/.exec(text)![0];
  for (const label of [
    "AK1 write",
    "AK2 write",
    "AK3 write",
    "AK1 over MCP write",
    "AK5 write",
    "AK20 write",
    "AK20",
    "AK1",
    "AK2",
    "AK3",
    "AK5",
    "AK33 #1 write",
    "AK33 #20 write",
    "AK33 #20",
  ])
    assert.ok(line.includes(`${label}: `), `${label} is missing in ${line}`);
  const long = text.split("\n").filter((l) => l.startsWith("long writes, "));
  assert.equal(long.length, 1);
  assert.equal(long[0]!.match(/ FAILED /g)?.length, 20);
  assert.match(long[0]!, /: \d+ ms( \(\d+ attempts\))? FAILED \(Lead, scene 5\), .*FAILED \(Keygroup 001, scene 8\)$/);
});

const early: [string, FakeOptions, RegExp][] = [
  ["the new script does not report", { faults: { noReady: true } }, /FAILED {2}Install: .*did not report/],
  ["the new script cannot reload itself", { faults: { noSecondReady: true } }, /FAILED {2}Install: .*did not report/],
  ["no answer to open", { answers: { "e2e:open": null } }, /Ended early: no answer in 30 s/],
  ["slots filled after loading", { answers: { "e2e:again": "opened slots=2" } }, /Ended early: .*empty slots/],
  ["the tracks of another project", { answers: { "e2e:again": "refused tracks" } }, /Ended early: .*\(tracks\)/],
  [
    "the script of the test does not answer",
    { answers: { "e2e:ping": null }, settings: { reloadSeconds: 1 } },
    /FAILED {2}Install: the script of the test does not answer/,
  ],
  [
    "the MPC names another project after loading",
    { answers: { "e2e:open": "opened slots=0" } },
    /Ended early: the MPC does not name the test project/,
  ],
];
for (const [name, options, reason] of early) {
  test(`038/D8: ${name}: the run ends at once and cleans up`, async () => {
    const { mpc, code, text } = await run(options);
    assert.equal(code, 2, text);
    assert.match(text, reason);
    assert.match(text, /not run Take back/);
    assert.match(text, /The tested script is still on the MPC; back to the one of develop/);
    assert.deepEqual(mpc.ls("nvme/MPC Documents/Devices"), ["mpc-mate"]);
  });
}

test("038/D8: if the project cannot be saved after a failure, the file from before is kept and named so", async () => {
  const options: FakeOptions = { faults: { late: true }, answers: {} };
  options.before = (name, nth) => {
    if (name === "e2e:save") options.answers = nth === 2 ? { "e2e:save": "refused playing" } : {};
  };
  const { mpc, text } = await run(options);
  assert.match(text, /FAILED {2}Write: .*\(project file, perhaps from before the failure: .*write\.xpj\)/);
  assert.ok(existsSync(join(mpc.outDir, "write.xpj")));
});

test("038/D11: when copying the script fails, the report does not claim that it is on the MPC", async () => {
  const { code, text } = await run({
    before: (name, nth, meanwhile) => {
      // the ping of the install comes right before the copy; a file stands where its folder goes
      if (name === "ping" && nth === 2) meanwhile.blockInstall();
    },
  });
  assert.equal(code, 2, text);
  assert.match(text, /^Perhaps installed: script newbuild/m);
  assert.match(text, /The tested script may be on the MPC; back to the one of develop/);
});

test("038/D11: a song the user has opened meanwhile is not loaded over", async () => {
  const { mpc, code, text } = await run({
    before: (name, nth, meanwhile) => {
      if (name === "e2e:save" && nth === 1) meanwhile.open("/media/x/Projects/Other.xpj");
    },
  });
  assert.equal(code, 2, text);
  assert.match(text, /Ended early: another project is open: .*Other\.xpj/);
  assert.equal(mpc.commands.filter((c) => c === "e2e:again").length, 1);
});

test("038/D11: a restart of the app ends the run, also in the last group", async () => {
  const first = await run({
    before: (name, nth, meanwhile) => {
      if (name === "e2e:save" && nth === 1) meanwhile.restart();
    },
  });
  assert.equal(first.code, 2, first.text);
  assert.match(first.text, /Ended early: the app was restarted/);
  assert.equal(first.mpc.commands.filter((c) => c === "e2e:again").length, 1);
  const last = await run({
    before: (name, nth, meanwhile) => {
      if (name === "takeback" && nth === 2) meanwhile.restart();
    },
  });
  assert.equal(last.code, 2, last.text);
  assert.match(last.text, /Ended early: the app was restarted/);
});

test("038/D3: an AutoSave made during the run is removed before the next loading", async () => {
  const autoSave = "nvme/mpc-mate-e2e/mpc-mate-test_[AutoSave]";
  const there: boolean[] = [];
  const fake = fakeE2eMpc({
    before: (name, _nth, meanwhile) => {
      if (name === "e2e:save") meanwhile.put(`${autoSave}/x.xpj`, "x");
      if (name === "e2e:again") there.push(existsSync(fake.at(autoSave)));
    },
  });
  assert.equal(await fake.e2e(), 0, fake.lines.join("\n"));
  assert.deepEqual(there, Array(GROUPS.length - 1).fill(false));
});

test("038/D4: an installed script that makes no copy fails Install", async () => {
  const options: FakeOptions = { answers: {} };
  // the first save is the safety copy, by the script before
  options.before = (name, nth) => {
    if (name === "save" && nth === 2) options.answers = { save: "refused failed" };
  };
  const { code, text } = await run(options);
  assert.equal(code, 1, text);
  assert.match(text, /FAILED {2}Install: the installed script makes no copy/);
});

test("038/D11: another identifier after the second reload fails Install", async () => {
  const { code, text } = await run({ faults: { otherSecond: true } });
  assert.equal(code, 2, text);
  assert.match(text, /FAILED {2}Install: .*oldbuild/);
});

test("038/D8: a dialog in the last group ends the run early", async () => {
  let open = false;
  const { code, text } = await run({
    answers: { takeback: "refused dialog" },
    popup: () => (open ? "MPC Question" : "No Popup"),
    before: (name) => {
      if (name === "takeback") open = true;
    },
  });
  assert.equal(code, 2, text);
  assert.match(text, /Ended early: a dialog or menu is open/);
});

test("038/D11: Ctrl+C in the terminal does not reach the running ssh call", async () => {
  const dir = mkdtempSync(join(tmpdir(), "mpc-mate-e2e-ssh-"));
  writeFileSync(join(dir, "ssh"), "#!/bin/sh\necho started >&2\nsleep 0.5\necho done\n", { mode: 0o755 });
  const module = new URL("../tools/e2e/device.ts", import.meta.url).href;
  const code = `import { ownGroupSsh } from ${JSON.stringify(module)};
process.on("SIGINT", () => {});
setTimeout(() => console.log("up"), 200);
const r = await ownGroupSsh([], {});
console.log(r.code, r.stdout.toString().trim());`;
  // a process group of its own stands for the terminal
  const child = spawn(process.execPath, ["--input-type=module", "-e", code], {
    env: { ...process.env, PATH: `${dir}:${process.env.PATH}` },
    detached: true,
  });
  let out = "";
  child.stdout.on("data", (c) => {
    if (out === "") process.kill(-child.pid!, "SIGINT");
    out += c;
  });
  await new Promise((resolve) => child.on("close", resolve));
  assert.equal(out, "up\n0 done\n");
});

test("038/D8: a dialog that opens during the run ends it", async () => {
  let looks = 0;
  const { code, text } = await run({ popup: () => (++looks > 23 ? "MPC Question" : "No Popup") });
  assert.equal(code, 2, text);
  assert.match(text, /Ended early: a dialog or menu is open/);
});

test("038: Ctrl+C ends the run and cleans up", async () => {
  const mpc = fakeE2eMpc();
  const stop = new AbortController();
  const code = await mpc.e2e({
    signal: stop.signal,
    out: (line) => {
      mpc.lines.push(line);
      if (line.startsWith("Safety copy")) stop.abort();
    },
  });
  assert.equal(code, 2);
  assert.match(mpc.lines.join("\n"), /Ended early: stopped with Ctrl\+C/);
  assert.match(mpc.lines.join("\n"), /Not installed: script newbuild/);
  assert.doesNotMatch(mpc.lines.join("\n"), /still on the MPC/);
  assert.deepEqual(mpc.ls("nvme/MPC Documents/Devices"), []);
});

test("038/D7: from a median of 100 ms there is a warning, and the exit code does not change", async () => {
  const { code, text } = await run({ ping: 130 });
  assert.equal(code, 0, text);
  assert.match(text, /WARNING: the MPC answers slowly: ping 130 ms, state 130 ms \(usual: below 100 ms\)/);
  assert.ok(!timeLines({ ping: 99, state: 99 }).join().includes("WARNING"));
});

test("038: the comparison finds each of the four values, a note too many and a clip too many", () => {
  const note = { note: 40, start: 1, length: 0.5, velocity: 90 };
  const want = [expected("Lead", 1, [note], 2)];
  assert.equal(difference(want, want), undefined);
  for (const changed of [{ note: 41 }, { start: 2 }, { length: 1 }, { velocity: 91 }])
    assert.match(difference(want, [expected("Lead", 1, [{ ...note, ...changed }], 2)])!, /Lead, scene 1, note 1/);
  assert.match(
    difference(want, [expected("Lead", 1, [note], 3)])!,
    /expected a length of 1920 pulses, loop 1920, found 2880/,
  );
  assert.match(difference(want, [expected("Lead", 1, [note, note], 2)])!, /expected 1 notes, found 2/);
  const more: FoundClip[] = [...want, expected("Drums", 0, [note], 2)];
  assert.match(difference(want, more)!, /Drums, arrangement: expected no clip/);
  assert.match(difference(more, want)!, /Drums, arrangement: expected a clip/);
});

test("048: without a copy a pad of the drum track is expected on the usual note", () => {
  const notes = ["A01", "A02", "F12", "F13", "H16"].map((pad, i) => ({ pad, start: i, length: 1, velocity: 90 }));
  assert.deepEqual(
    expected("Drums", 1, notes, 8).notes.map((n) => n.note),
    [36, 37, 127, 0, 35],
  );
});

test("038/D9: the name of a safety copy", () => {
  const at = new Date(2026, 11, 29, 21, 5, 33);
  assert.equal(copyName("/media/x/Projects/My Song.xpj", at), "My Song 2026-12-29 21-05-33");
  assert.equal(copyName("", at), "unnamed 2026-12-29 21-05-33");
});
