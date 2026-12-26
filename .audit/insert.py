"""insert.py FILE 'line starts with' TEXTFILE   puts TEXTFILE's text before the first line of FILE that starts so"""
import sys

f, mark, text = sys.argv[1], sys.argv[2], open(sys.argv[3], encoding="utf-8").read()
lines = open(f, encoding="utf-8").read().split("\n")
at = next(i for i, l in enumerate(lines) if l.startswith(mark))
assert text.strip()[:20] not in "\n".join(lines), "there already"
open(f, "w", encoding="utf-8").write("\n".join(lines[:at]) + "\n" + text.rstrip("\n") + "\n\n" + "\n".join(lines[at:]))
print("line", at + 1)
