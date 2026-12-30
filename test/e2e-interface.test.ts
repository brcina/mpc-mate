import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { callName } from "../tools/e2e/report.ts";
import { requestText } from "../src/channel.ts";
import { DUMP, fakeE2eMpc, type FakeOptions, type Meanwhile } from "./e2e-mpc.ts";

const group = (lines: string[]) => lines.find((l) => / Interface\b/.test(l) && /^(ok|FAILED|not run) /.test(l));
const read = (file: string) => readFileSync(file, "utf8");

async function run(o: FakeOptions = {}, extra: { renewInterface?: boolean } = {}) {
  const mpc = fakeE2eMpc(o);
  const before = existsSync(mpc.interfaceFile) ? read(mpc.interfaceFile) : undefined;
  const code = await mpc.e2e(extra);
  const after = existsSync(mpc.interfaceFile) ? read(mpc.interfaceFile) : undefined;
  return { mpc, code, text: mpc.lines.join("\n"), before, after };
}

test("065: the pass finds the kept names, gives the number of missing functions and leaves the file", async () => {
  const { code, text, before, after } = await run();
  assert.equal(code, 0, text);
  assert.match(text, /^Interface: 5 functions of the SDK are not on the MPC$/m);
  assert.doesNotMatch(text, /new since/);
  assert.equal(after, before);
});

const gone = (o: FakeOptions = {}): FakeOptions => ({ kept: (k) => void k.there.push("mpc.example.GetThing"), ...o });

test("065: gone, new and failing names are each named; gone and failing fail the group", async () => {
  const added: FakeOptions = { kept: (k) => void k.there.splice(k.there.indexOf("mpc.sequencer.Stop"), 1) };
  const first = await run(added);
  assert.equal(first.code, 0, first.text);
  assert.match(first.text, /^Interface: new since the kept result: mpc\.sequencer\.Stop$/m);

  const second = await run(gone());
  assert.equal(second.code, 1, second.text);
  assert.match(group(second.mpc.lines)!, /^FAILED .*gone since the kept result: mpc\.example\.GetThing/);
  assert.equal(second.after, second.before);

  const third = await run({ callError: "mpc.project.GlobalAutomationFilterType" });
  assert.equal(third.code, 1, third.text);
  assert.match(group(third.mpc.lines)!, /errors: mpc\.project\.GlobalAutomationFilterType\(\): bad argument/);
});

test("065: only the option renews the kept result, and not after a call with an error", async () => {
  const renewed = await run(gone(), { renewInterface: true });
  assert.equal(renewed.code, 0, renewed.text);
  assert.match(renewed.text, /gone since the result before: mpc\.example\.GetThing/);
  assert.doesNotMatch(renewed.after!, /mpc\.example/);

  const failed = await run(gone({ callError: "mpc.engine.Version" }), { renewInterface: true });
  assert.equal(failed.code, 1, failed.text);
  assert.match(failed.text, /kept result not renewed/);
  assert.equal(failed.after, failed.before);

  const none = await run({ kept: null });
  assert.equal(none.code, 1, none.text);
  assert.match(group(none.mpc.lines)!, /no kept result at .*--renew-interface/);
  assert.equal(none.after, undefined);

  const made = await run({ kept: null }, { renewInterface: true });
  assert.equal(made.code, 0, made.text);
  assert.match(made.after!, /"firmware": "3\.11\.0\.12"/);
});

/** The app dies at the first call of the pass that reads this entry. */
const crashing = (dump = true): FakeOptions => ({
  before: (name, _nth, mpc, request) => {
    if (name === "e2e:call" && request.path === "mpc.engine.Version") mpc.crash({ dump });
  },
});

test("065: after a crash the report names last call, journal, minidump and the switches that went off", async () => {
  const { mpc, code, text } = await run(crashing());
  assert.equal(code, 2, text);
  assert.match(text, /^Ended early: the app was restarted$/m);
  assert.match(text, /^The app of the MPC crashed\. Last call: mpc\.engine\.Version\(\)$/m);
  assert.equal(read(join(mpc.outDir, "crash/journal.txt")), "call mpc.engine.Version()\n");
  assert.match(text, /crash\/journal\.txt$/m);
  assert.match(text, /crash\/1a2b\.dmp \(contains memory of the app, do not share\)$/m);
  assert.equal(read(join(mpc.outDir, "crash/1a2b.dmp")), "memory");
  assert.match(text, /switch on again in Preferences > Enhancements: Enable Enhancements, Remote Screen, Launchers$/m);
  assert.doesNotMatch(text, /The test project is open/);
  // nothing over USB after the crash, and only the script of the test comes off
  assert.equal(mpc.commands.at(-1), "e2e:call");
  assert.deepEqual(mpc.ls("nvme/MPC Documents/Devices"), ["mpc-mate"]);
  // the minidump stays on the MPC
  assert.ok(existsSync(join(mpc.root, DUMP)));
});

test("065: journal and minidump that cannot be had are said, the rest of the report is complete", async () => {
  const { code, text } = await run({
    before: (name, nth, mpc, request) => {
      crashing(false).before!(name, nth, mpc, request);
      if (name === "e2e:call" && request.path === "mpc.engine.Version") mpc.blockJournal();
    },
  });
  assert.equal(code, 2, text);
  assert.match(text, /^ {2}no journal: .*no journal files/m);
  assert.match(text, /^ {2}no minidump: none appeared within 20 s$/m);
  assert.match(text, /^Switched off by the crash/m);
  assert.match(text, /^ok +Sound$/m);
});

test("065: what was there before the run is not reported as the crash's doing", async () => {
  const old = "data/sentry/.sentry-db/completed/old.dmp";
  const mpc = fakeE2eMpc(crashing());
  mpc.put(old, "old memory");
  assert.equal(await mpc.e2e(), 2);
  const text = mpc.lines.join("\n");
  // neither the old minidump nor the journal from before; the switch that was off before is checked by the test above
  assert.doesNotMatch(text, /old\.dmp/);
  assert.doesNotMatch(read(join(mpc.outDir, "crash/journal.txt")), /from before/);
});

test("065: a minidump is fetched once it has stopped growing", async () => {
  const { mpc, code, text } = await run({ ...crashing(), faults: { dumpGrows: 3 } });
  assert.equal(code, 2, text);
  assert.equal(read(join(mpc.outDir, "crash/1a2b.dmp")), "memory+++");
});

test("065: a new process of the app is a crash also if the service was not started again", async () => {
  const { code, text } = await run({
    before: (name, _nth, mpc, request) => {
      if (name !== "e2e:call" || request.path !== "mpc.engine.Version") return;
      mpc.crash();
      mpc.put("app", "start-1\n");
    },
  });
  assert.equal(code, 2, text);
  assert.match(text, /^The app of the MPC crashed\./m);
});

test("065: after a request without an answer the process is looked at, and nothing more is sent", async () => {
  // the first look at the state is the one of tidying up after a group that passed: its failure ends nothing by itself
  const { mpc, code, text } = await run({
    before: (name, nth, mpc) => {
      if (name === "e2e:state" && nth === 1) mpc.crash();
    },
  });
  assert.equal(code, 2, text);
  assert.match(text, /^The app of the MPC crashed\. Last call: state$/m);
  assert.equal(mpc.commands.at(-1), "e2e:state");
});

test("065: a restart after the last group is seen before the cleaning up, which then sends nothing", async () => {
  const { mpc, code, text } = await run({
    before: (name, _nth, mpc, request) => {
      if (name === "e2e:call" && request.path === "mpc.example.GetThing") mpc.restart();
    },
  });
  assert.equal(code, 2, text);
  assert.match(text, /^Ended early: the app was restarted$/m);
  const after = mpc.commands.slice(mpc.commands.lastIndexOf("e2e:call"));
  assert.ok(!after.includes("reload"), after.join());
});

test("065: a restart while cleaning up ends the run as one before does", async () => {
  let done = false;
  const { code, text } = await run({
    before: (name, _nth, mpc, request) => {
      if (name === "e2e:call" && request.path === "mpc.example.GetThing") done = true;
      if (done && name === "reload") mpc.restart();
    },
  });
  assert.equal(code, 2, text);
  assert.match(text, /^Ended early: the app was restarted$/m);
});

/** Something happens during the pass. */
const during = (what: (mpc: Meanwhile) => void): FakeOptions => ({
  before: (name, _nth, mpc, request) => {
    if (name === "e2e:call" && request.path === "mpc.engine.Version") what(mpc);
  },
});

for (const [name, o, why] of [
  ["changes the project", during((mpc) => mpc.addClip()), /the pass changed the project/],
  [
    "changes the settings file",
    during((mpc) => mpc.put("data/Settings/MPC/MPC.settings", "<VALUE/>\n")),
    /the settings file of the MPC has changed/,
  ],
  [
    "finds no name",
    { kept: (k) => void k.there.splice(0), faults: { nothingThere: true } },
    /the pass found only 0 names/,
  ],
  [
    "is refused for another reason outside the list",
    { faults: { unlisted: "refused playing" } },
    /expected "refused closed"/,
  ],
] satisfies [string, FakeOptions, RegExp][])
  test(`065: the group Interface fails if the pass ${name}`, async () => {
    const { mpc, code, text } = await run(o);
    assert.equal(code, 1, text);
    assert.match(group(mpc.lines)!, why);
  });

test("065: the last call of a request is named with its arguments", () => {
  const text = requestText("a", "call", { path: "mpc.tracks.normalTracks[#].Get", args: [2, "x"] });
  assert.equal(callName(text), 'mpc.tracks.normalTracks[2].Get("x")');
  assert.equal(callName(requestText("a", "write", {})), "write");
});

test("065: an old minidump that has moved is not new", async () => {
  const mpc = fakeE2eMpc({
    before: (name, nth, m, request) => {
      crashing().before!(name, nth, m, request);
      if (name === "e2e:call" && request.path === "mpc.engine.Version")
        m.put("data/sentry/.sentry-db/completed/old.dmp", "old memory");
    },
  });
  mpc.put("data/sentry/.sentry-db/pending/old.dmp", "old memory");
  assert.equal(await mpc.e2e(), 2);
  const text = mpc.lines.join("\n");
  assert.match(text, /crash\/1a2b\.dmp/);
  assert.doesNotMatch(text, /old\.dmp/);
});

let asked = false;
test("065: a process that ends some time after a call without an answer: that call is named", async () => {
  const { code, text } = await run({
    before: (name, _nth, mpc, request) => {
      if (name === "e2e:call" && request.path === "mpc.engine.Version") mpc.ignore();
      else if (name === "e2e:state" && asked) mpc.crash();
      asked ||= request.path === "mpc.engine.Version";
    },
  });
  assert.equal(code, 2, text);
  assert.match(text, /^The app of the MPC crashed\. Last call: mpc\.engine\.Version\(\)$/m);
});

test("065: a pass that finds too few names does not replace the kept result", async () => {
  const { text, before, after } = await run({ faults: { nothingThere: true } }, { renewInterface: true });
  assert.match(text, /kept result not renewed: only 0 names/);
  assert.equal(after, before);
});

test("065: an error of an entry with an index names the index", async () => {
  const { text } = await run({ callError: "mpc.tracks.normalTracks[#].VolumeDB" });
  assert.match(text, /errors: mpc\.tracks\.normalTracks\[0\]\.VolumeDB\(\): bad argument/);
});
