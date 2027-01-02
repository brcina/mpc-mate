"""T11: `python3 t11diff.py <journal> <out dir of t11.py> <log of t11.py>`. The journal is `journalctl -u acvs -o cat` of the
run. For every message that arrived changed: each changed byte, its place p in the SysEx message (counted from F0 = 0), and
whether the received byte equals the byte sent at p - 4096."""
import collections, difflib, glob, os, re, sys

journal, out, log = sys.argv[1:4]
modes = dict((i, m) for m, i in re.findall(r"message \d+ (\S+): \w+ (\S+)", open(log).read()))
bad, parts = {}, collections.defaultdict(dict)
for line in open(journal, "rb").read().decode("latin1").split("\n"):
    if m := re.search(r"\[t10\] text (\S+) (\d+) ?(.*)$", line):
        parts[m[1]][int(m[2])] = m[3].replace("\\n", "\n")
    elif m := re.search(r"\[t10\] bad (\S+) message=\d+ bytes=\d+ load=(\w+)", line):
        bad[m[1]] = m[2]

counts = collections.Counter()
files = {os.path.basename(f)[-40:-4]: f for f in glob.glob(f"{out}/*.syx")}
for ident, path in files.items():
    mode, message = modes.get(ident, "?"), open(path, "rb").read()
    if ident not in bad:
        print(mode, ident[:8], os.path.basename(path).split("-")[0], "no text in the journal")
        counts[mode, "no text"] += 1
        continue
    # the text as the script decodes it, and for each of its characters the place in the message
    sent, place, at = [], [], 3
    while at < len(message) - 1:
        hexa = re.match(rb"%([0-9a-fA-F]{2})", message[at:at + 3])
        sent.append(chr(int(hexa[1], 16)) if hexa else chr(message[at]))
        place.append(at)
        at += 3 if hexa else 1
    sent = "".join(sent)
    chunks = [v for _, v in sorted(parts[ident].items())]
    got = "".join(v if k == len(chunks) - 1 else v.ljust(1000) for k, v in enumerate(chunks))
    if len(got) == len(sent):
        changed = [(i, got[i]) for i in range(len(sent)) if got[i] != sent[i]]
    else:
        changed = []
        for tag, a, b, c, d in difflib.SequenceMatcher(None, sent, got, autojunk=False).get_opcodes():
            if tag != "equal":
                print(mode, ident[:8], f"length differs: {tag} {sent[a:b][:60]!r} -> {got[c:d][:60]!r} at byte {place[min(a, len(place) - 1)]}")
    for i, value in changed:
        p = place[i]
        old = chr(message[p - 4096]) if p >= 4096 else None
        hit = old == value
        counts[mode, "bytes"] += 1
        counts[mode, "equal p-4096"] += hit
        print(mode, ident[:8], f"p={p} mod4096={p % 4096} sent={sent[i]!r} got={value!r} at p-4096={old!r} at p-8192="
              f"{chr(message[p - 8192]) if p >= 8192 else None!r} {'EQUAL' if hit else 'DIFFERENT'} load={bad[ident]}")
    counts[mode, "messages"] += 1
for key, value in sorted(counts.items()):
    print(*key, value)
