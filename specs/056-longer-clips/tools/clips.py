"""clips.py <file.xpj> [count]: the clips of the clip matrix with their ends and notes; `count`: only the notes of scene 1."""
import gzip, json, sys

text = gzip.open(sys.argv[1]).read().decode()
data = json.loads(text[text.index("{"):])["data"]
for row, scene in enumerate(data.get("sharedClipMatrixData", []), 1):
    for entry in scene.get("clips", []):
        clip = entry["value"]
        notes = [e for e in clip.get("eventList", {}).get("events", []) if e.get("type") == 3]
        if len(sys.argv) > 2:
            if row == 1:
                print(len(notes))
                sys.exit()
            continue
        print(f"scene={row} track={entry['key']}", *(f"{k}={clip.get(k)}" for k in
              ("startPulses", "endPulses", "loop", "loopStartPulses", "loopEndPulses", "lengthPulses") if k in clip),
              "notes=" + ",".join(f"{e['note']['note']}@{e['time']}+{e['note']['length']}" for e in notes[:4]), f"count={len(notes)}")
if len(sys.argv) > 2:
    print(0)
