"""from_clip.py <file.xpj> <row> <track> <out.mpcpattern>: the events of a saved clip as a pattern file, unchanged."""
import gzip, json, sys

path, row, track, out = sys.argv[1:]
text = gzip.open(path).read().decode()
data = json.loads(text[text.index("{"):])["data"]
clip = next(e["value"] for e in data["sharedClipMatrixData"][int(row) - 1]["clips"] if e["key"] == track)
with open(out, "w") as f:
    json.dump({"pattern": {"length": clip["endPulses"], "events": clip["eventList"]["events"]}}, f)
print("events", len(clip["eventList"]["events"]), "length", clip["endPulses"])
