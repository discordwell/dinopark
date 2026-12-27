import re
p = '/Users/discordwell/.claude/orchestrate/dinopark/checkouts/lane-unasked/src/core/breach/unasked.test.ts'
s = open(p, encoding='utf-8').read()
rx = re.compile(r'<<<<<<< HEAD\n(.*?)=======\n(.*?)>>>>>>> origin/main\n', re.S)
assert len(rx.findall(s)) == 1
mine, theirs = rx.findall(s)[0]
print(repr(theirs))
open(p, 'w', encoding='utf-8').write(rx.sub(lambda m: m[1], s))
