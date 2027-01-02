"""whole.py a.xpj b.xpj: every value that differs between two saved copies."""
import gzip, json, sys


def load(path):
    text = gzip.open(path).read().decode()
    return json.loads(text[text.index("{"):])


def walk(a, b, at):
    if isinstance(a, dict) and isinstance(b, dict):
        for k in sorted(a.keys() | b.keys()):
            walk(a.get(k), b.get(k), f"{at}.{k}")
    elif isinstance(a, list) and isinstance(b, list) and len(a) == len(b):
        for i, (x, y) in enumerate(zip(a, b)):
            walk(x, y, f"{at}[{i}]")
    elif a != b:
        print(f"  {at}: {str(a)[:100]} -> {str(b)[:100]}")


walk(load(sys.argv[1]), load(sys.argv[2]), "")
