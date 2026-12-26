"""Exact replacements from a JSON file: python3 .audit/ed.py edits.json. Each {"f","a","b"}: a must occur exactly once in f. All or nothing."""
import json, sys

edits = json.load(open(sys.argv[1]))
texts = {}
bad = 0
for i, e in enumerate(edits):
    t = texts.get(e["f"]) or open(e["f"], encoding="utf-8").read()
    n = t.count(e["a"])
    if n != 1:
        print(f"{i} {e['f']}: found {n} times: {e['a'][:90]!r}")
        bad += 1
        continue
    texts[e["f"]] = t.replace(e["a"], e["b"])
if bad:
    sys.exit(1)
for f, t in texts.items():
    open(f, "w", encoding="utf-8").write(t)
print(f"{len(edits)} edits in {len(texts)} files")
