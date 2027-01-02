/** The map: areas per screen and menu, and what closes each menu (065/design, "Map"). Pixels of 1280 × 800, tried. */
import type { Area } from "./picture.ts";
import type { Point } from "./screen.ts";

/** What a tap or a drag takes: the middle of the area, unless it names its points. */
export interface Spot extends Area {
  points?: Point[];
}

const point = (x: number, y: number): Spot => ({ x, y, w: 1, h: 1 });
const area = (x: number, y: number, w: number, h: number): Spot => ({ x, y, w, h });

/** Steps of a drag. */
const STEPS = 15;
const drag = (from: Point, to: Point): Spot => ({
  ...area(from[0], from[1], 1, 1),
  points: Array.from({ length: STEPS + 1 }, (_, i): Point => [
    Math.round(from[0] + ((to[0] - from[0]) * i) / STEPS),
    Math.round(from[1] + ((to[1] - from[1]) * i) / STEPS),
  ]),
});

/** The names of `CurrentPopup`; every other name of a screen is one of `CurrentMode`. */
export const MENUS = ["Mode Select", "Track Edit", "Track Settings"];

/** On every screen; the Track Mixer has no such button, its strips begin there. */
export const EVERYWHERE: Record<string, Spot> = { menu: point(60, 52) };

export const VIEWS: Record<string, Record<string, Spot>> = {
  "Main Mode": { "track edit": point(1220, 470) },
  "Track Mixer": {
    "strip Lead": area(318, 0, 160, 736),
    "strip Lead 2": area(478, 0, 160, 736),
    strips: area(0, 0, 638, 736),
    "fader Lead 2": drag([607, 411], [607, 500]),
    "volume tab": point(107, 770),
  },
  "Track Edit": { "track settings": point(327, 372), cancel: point(746, 770) },
  "Track Settings": { name: point(1112, 210), close: point(1152, 90) },
};

/** The area that closes a menu; a menu without one stays open. */
export const CLOSERS: Record<string, Spot> = {
  "Mode Select": EVERYWHERE.menu!,
  "Track Edit": VIEWS["Track Edit"]!.cancel!,
  "Track Settings": VIEWS["Track Settings"]!.close!,
};

export const KEYBOARD = {
  area: area(0, 400, 1280, 400),
  enter: point(1166, 740),
  /** Closes it without taking the text. */
  back: point(40, 55),
};

export function spot(screen: string, name: string): Spot {
  // `x,y`, for a tap by hand (`npm run screen`)
  const xy = /^(\d+),(\d+)$/.exec(name);
  if (xy && Number(xy[1]) < 1280 && Number(xy[2]) < 800) return point(Number(xy[1]), Number(xy[2]));
  const found = VIEWS[screen]?.[name] ?? EVERYWHERE[name];
  if (!found) throw new Error(`the map has no area "${name}" on ${screen}`);
  return found;
}

export const middle = (s: Spot): Point => [s.x + Math.floor(s.w / 2), s.y + Math.floor(s.h / 2)];
