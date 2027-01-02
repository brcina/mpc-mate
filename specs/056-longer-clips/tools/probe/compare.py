"""compare.py <file.xpj> row,col row,col [...]: each clip against the first: events and settings."""
import gzip, json, sys
from collections import Counter


def clips(path):
    text = gzip.open(path).read().decode()
    data = json.loads(text[text.index("{"):])["data"]
    return {(row, e["key"]): e["value"] for row, scene in enumerate(data.get("sharedClipMatrixData", []), 1) for e in scene.get("clips", [])}


def events(clip):
    return clip.get("eventList", {}).get("events", [])


def key(event):
    return json.dumps(event, sort_keys=True)


def flat(value, prefix=""):
    if isinstance(value, dict):
        return {k2: v2 for k, v in value.items() if not (prefix == "" and k == "eventList") for k2, v2 in flat(v, f"{prefix}{k}.").items()}
    return {prefix[:-1]: value}


if __name__ == "__main__":
    all_clips = clips(sys.argv[1])
    first = None
    for spec in sys.argv[2:]:
        at = (int(spec.split(",")[0]), spec.split(",")[1])
        clip = all_clips.get(at)
        if clip is None:
            print(at, "no clip")
            continue
        notes = sum(e.get("type") == 3 for e in events(clip))
        print(at, "events", len(events(clip)), "notes", notes, "types", dict(Counter(e.get("type") for e in events(clip))))
        if first is None:
            first = clip
            continue
        a, b = Counter(map(key, events(first))), Counter(map(key, events(clip)))
        only_a, only_b = list((a - b).elements()), list((b - a).elements())
        same_order = [key(e) for e in events(first)] == [key(e) for e in events(clip)]
        print("  events only in first:", len(only_a), " only here:", len(only_b), " same order:", same_order)
        for label, rows in (("first", only_a), ("here", only_b)):
            for row in rows[:3]:
                print("   ", label, row[:700])
        fa, fb = flat(first), flat(clip)
        print("  settings differing:", {k: (fa.get(k), fb.get(k)) for k in fa.keys() | fb.keys() if fa.get(k) != fb.get(k)})
        for k in ("eventList",):
            rest_a = {x: y for x, y in first.get(k, {}).items() if x != "events"}
            rest_b = {x: y for x, y in clip.get(k, {}).items() if x != "events"}
            if rest_a != rest_b:
                print("  eventList header differs:", rest_a, rest_b)
