import re
p = '/Users/discordwell/.claude/orchestrate/dinopark/checkouts/lane-unasked/src/core/view/hallView.ts'
s = open(p, encoding='utf-8').read()
rx = re.compile(r'<<<<<<< HEAD\n(.*?)=======\n(.*?)>>>>>>> origin/main\n', re.S)
found = rx.findall(s)
assert len(found) == 2, len(found)
sig = [line for line in found[1][0].split('\n') if line.startswith('function youngOne(')][0]
print(sig)
turn = iter([lambda m: m[1] + "import { youngBy } from '../journey/deeds.ts'\n", lambda m: sig + '\n'])
s = rx.sub(lambda m: next(turn)(m), s)
open(p, 'w', encoding='utf-8').write(s)
