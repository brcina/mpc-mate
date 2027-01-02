"""pattern.py t3 <dir> | many <dir> <count> <beats>: writes the .mpcpattern files of the trial."""
import json, sys

T3 = [(36, 0, 127, 320), (36, 320, 1, 320), (36, 640, 100, 320), (38, 960, 64, 160), (38, 1120, 65, 160), (38, 1280, 2, 160),
      (40, 1920, 80, 480), (40, 1920, 120, 240), (0, 2880, 90, 480), (127, 3360, 90, 480)]


def compact(n, t, v, l):
    return {"type": 2, "time": t, "len": l, "1": n, "2": v / 127, "3": 0, "mod": 0, "modVal": 0.5}


def expanded(n, t, v, l):
    neutral = [0.5, 0.5, 0, 0, 0, 0.5, 1.0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
    note = {"version": 1, "note": n, "velocity": v / 127, "length": l, "probability": 100, "ratchet": 1, "articulation": 197}
    for i, value in enumerate(neutral):
        note[f"modifierValue{i}"] = float(value)
        note[f"modifierActiveState{i}"] = False
    note["EnumCerealisationWrapper(selectedModifierType)"] = "Tuning (coarse)"
    return {"version": 2, "time": t, "type": 3, "channel": 0, "selected": False, "muted": False, "invented": False, "note": note}


def write(path, events, length):
    with open(path, "w") as f:
        json.dump({"pattern": {"length": length, "events": events}}, f)


if sys.argv[1] == "t3":
    write(f"{sys.argv[2]}/t3c.mpcpattern", [compact(*n) for n in T3], 7680)
    write(f"{sys.argv[2]}/t3e.mpcpattern", [expanded(*n) for n in T3], 7680)
    print("add:" + ";".join(",".join(map(str, n)) for n in T3))
else:
    count, beats = int(sys.argv[3]), int(sys.argv[4])
    gap = beats * 960 // count
    notes = [(36 + i % 48, i * gap, 100, max(1, min(gap, 480))) for i in range(count)]
    write(f"{sys.argv[2]}/n{count}.mpcpattern", [compact(*n) for n in notes], beats * 960)
