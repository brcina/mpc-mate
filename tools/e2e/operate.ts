/**
 * What a check uses of the screen: show, tap, drag, type, picture, record, tidy (065/design, "Operating"). Before every
 * input the script has to name the test project and the expected screen; otherwise nothing is sent.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Mismatch, type Operate, type State, type Value } from "./groups.ts";
import { changed, cut, png } from "./picture.ts";
import type { OpenScreen, Point, Screen } from "./screen.ts";
import { measure, seconds } from "./sound.ts";
import { CLOSERS, KEYBOARD, MENUS, middle, spot, type Spot } from "./views.ts";

/** A picture for the report, with the question it has to answer. */
export interface Picture {
  file: string;
  question: string;
}

export interface OperatorOptions {
  /** Undefined only if the run does not start. */
  open: OpenScreen;
  /** A command of the script of the test; `undefined` is no answer. */
  command: (cmd: string) => Promise<string | undefined>;
  /** An entry of the list of calls. */
  mpc: (path: string, ...args: (string | number)[]) => Promise<Value | undefined>;
  outDir: string;
  wait: (ms: number) => Promise<void>;
}

export interface Operator {
  operate: Operate;
  /** The pictures of all groups, in the order they were taken. */
  pictures: Picture[];
  /** A group begins: its name goes into the names of the pictures. */
  begin: (group: string) => void;
  ask: (screen: string, area: string, question: string) => Promise<void>;
  /** The whole screen at full size, without waiting for the expected screen; returns the file, for the report. */
  failure: (name: string) => Promise<string>;
  /** Stops the playback and closes what is open. */
  tidy: () => Promise<void>;
  /** Closes the connection; the next use opens one again. */
  release: () => Promise<void>;
}

/** Between two keys. */
const KEY_MS = 50;
/** How long the on-screen keyboard may take, and how much of its area has to have changed. */
const KEYBOARD_MS = 2000;
const KEYBOARD_SHARE = 0.2;
const DRAG_STEP_MS = 20;

const ENTER = 28;
const ESC = 1;
const BACKSPACE = 14;
/** Linux key codes, row by row of the keyboard. */
const KEYS: Record<string, number> = { " ": 57, "\b": BACKSPACE };
for (const [row, first] of [
  ["1234567890", 2],
  ["qwertyuiop", 16],
  ["asdfghjkl", 30],
  ["zxcvbnm", 44],
] as const)
  [...row].forEach((c, i) => (KEYS[c] = first + i));

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const slug = (name: string) => name.toLowerCase().replaceAll(" ", "-");

/** The words `state mode=… popup=… playing=yes record=0 project=yes`. */
function parseState(words: string): State {
  const got = new Map(
    words
      .split(" ")
      .slice(1)
      .map((w) => {
        const [name = "", value = ""] = w.split("=");
        return [name, decodeURIComponent(value)];
      }),
  );
  return {
    mode: got.get("mode") ?? "?",
    popup: got.get("popup") ?? "?",
    playing: got.get("playing") !== "no",
    record: got.get("record") !== "0",
    project: got.get("project") === "yes",
  };
}

const shown = (s: State) => (s.popup === "No Popup" ? s.mode : `${s.popup} over ${s.mode}`);

export function operator(o: OperatorOptions): Operator {
  let screen: Screen | undefined;
  /** `perhaps`: the field was tapped, but the keyboard was not seen to open in time. */
  let keyboard: "no" | "perhaps" | "open" = "no";
  let group = "";
  const pictures: Picture[] = [];
  const taken = new Set<string>();

  const connection = async () => (screen ??= await o.open());
  const release = async () => {
    const old = screen;
    screen = undefined;
    await old?.close();
  };

  /** For what comes after a failed check: a connection that has broken off is given up, so that a new one is opened. */
  const usable = async () => {
    await screen?.still(0).catch(release);
    return connection();
  };

  const state = async () => {
    const words = await o.command("state");
    if (!words?.startsWith("state ")) throw new Mismatch(`the state cannot be read (${words ?? "no answer"})`);
    return parseState(words);
  };

  /** Throws unless the test project is open and `want`, a screen or menu, is shown. */
  const expect = async (want: string) => {
    const s = await state();
    const there = MENUS.includes(want) ? s.popup === want : s.mode === want && s.popup === "No Popup";
    if (!s.project || !there)
      throw new Mismatch(
        `expected ${want} with the test project, found ${shown(s)}${s.project ? "" : " and another project"}; nothing was sent`,
      );
  };

  /** A connection with a still picture, on the expected screen: the last step before an input or a picture. */
  const ready = async (want: string, input = true) => {
    if (input && keyboard === "open") throw new Mismatch("the on-screen keyboard is still open; nothing was sent");
    const s = await connection();
    const still = await s.still();
    await expect(want);
    return { s, still };
  };

  /** An input, and the wait until the picture has taken it up. */
  const touch = async (s: Screen, points: Point[]) => {
    await s.touch(points, DRAG_STEP_MS);
    await s.still();
  };
  const tapSpot = (s: Screen, at: Spot) => touch(s, [middle(at)]);

  /** Saves the area as PNG; a second picture of the same name gets a number. */
  const save = (s: Screen, name: string, at: Spot, scale: 1 | 2) => {
    let file = join(o.outDir, `${name}.png`);
    for (let n = 2; taken.has(file); n++) file = join(o.outDir, `${name}-${n}.png`);
    taken.add(file);
    mkdirSync(o.outDir, { recursive: true });
    writeFileSync(file, png(cut(s.frame, s.width, at, scale)));
    return file;
  };

  return {
    pictures,
    begin: (name) => {
      group = slug(name);
    },
    release,
    operate: {
      state,
      show: async (mode) => {
        await o.mpc("mpc.engineMode.RequestModeChange", mode);
        for (let i = 0; ; i++) {
          const s = await state();
          if (s.mode === mode && s.popup === "No Popup") break;
          if (i === 15) throw new Mismatch(`the screen ${mode} did not open, found ${shown(s)}`);
          await o.wait(200);
        }
        await (await connection()).still();
      },
      tap: async (want, name) => {
        const { s } = await ready(want);
        await tapSpot(s, spot(want, name));
      },
      drag: async (want, name) => {
        const at = spot(want, name);
        if (!at.points) throw new Mismatch(`the map has no way to drag "${name}" on ${want}`);
        const { s } = await ready(want);
        await touch(s, at.points);
      },
      type: async (want, name, text, end = "enter") => {
        const codes = [...text].map((c) => {
          const code = KEYS[c];
          if (code === undefined) throw new Mismatch(`there is no key for "${c}"`);
          return code;
        });
        const field = spot(want, name);
        const { s } = await ready(want);
        const before = Buffer.from(s.frame);
        await s.touch([middle(field)], DRAG_STEP_MS);
        keyboard = "perhaps";
        const limit = Date.now() + KEYBOARD_MS;
        while (changed(before, s.frame, s.width, KEYBOARD.area) < KEYBOARD_SHARE) {
          if (Date.now() >= limit) throw new Mismatch("the on-screen keyboard did not open; no key was sent");
          await sleep(50);
          await s.still(0);
        }
        keyboard = "open";
        // the cursor blinks, so the picture may never get still
        await s.still(300, KEYBOARD_MS);
        await expect(want);
        for (const code of codes) {
          s.press(code);
          await sleep(KEY_MS);
        }
        s.press(end === "esc" ? ESC : ENTER);
        // Esc leaves the keyboard open
        if (end === "enter") keyboard = "no";
        await s.still(300, KEYBOARD_MS);
      },
      record: async (during) => {
        const recording = await (await connection()).listen();
        try {
          await during(() => seconds(recording));
        } catch (err) {
          // the failure of the check counts, not that of the recording
          try {
            recording.stop();
          } catch {}
          throw err;
        }
        recording.stop();
        const heard = measure(recording);
        if (heard.gaps > 0)
          throw new Mismatch(`the recording has gaps (${Math.ceil((heard.gaps * 1000) / recording.rate)} ms)`);
        return heard;
      },
      stop: async () => {
        const words = await o.command("stop");
        if (words !== "stopped") throw new Mismatch(`the playback could not be stopped (${words ?? "no answer"})`);
      },
    },
    ask: async (want, name, question) => {
      const at = spot(want, name);
      const { s, still } = await ready(want, false);
      const file = save(s, `${group}-${slug(name)}`, at, 2);
      pictures.push({ file, question: still === "moving" ? `${question} (still moving)` : question });
    },
    failure: async (name) => {
      const s = await usable();
      const still = await s.still();
      const file = save(s, slug(name), { x: 0, y: 0, w: s.width, h: s.height }, 1);
      return still === "moving" ? `${file} (still moving)` : file;
    },
    tidy: async () => {
      let s = await state();
      // in another project the test sends nothing
      if (!s.project) return;
      if (s.playing) {
        const words = await o.command("stop");
        if (words !== "stopped") throw new Mismatch(`the playback could not be stopped (${words ?? "no answer"})`);
      }
      /** The menu whose button was tapped last. */
      let closed: string | undefined;
      // one menu may lie over another one, and a late keyboard takes a tap of its own
      for (let i = 0; i < 4 && (keyboard === "open" || s.popup !== "No Popup"); i++) {
        const open = await usable();
        await open.still();
        // looked at last, as before every input
        s = await state();
        if (!s.project || (keyboard !== "open" && s.popup === "No Popup")) return;
        // a menu that stays after its button: the keyboard has opened late and lies over it
        const back = keyboard === "open" || (keyboard === "perhaps" && s.popup === closed);
        const at = back ? KEYBOARD.back : CLOSERS[s.popup];
        if (!at) return;
        await tapSpot(open, at);
        if (back) keyboard = "no";
        closed = back ? undefined : s.popup;
        await o.wait(500);
        s = await state();
      }
      keyboard = "no";
    },
  };
}
