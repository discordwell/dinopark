import re
p = '/Users/discordwell/.claude/orchestrate/dinopark/checkouts/lane-unasked/src/core/view/hallView.ts'
s = open(p, encoding='utf-8').read()
i = s.index('export function hallEntities')
j = s.index('{', s.index(')', i))
head = s[i:j]
assert head.count("Pick<BreachState, 'rooms' | 'tick'>") == 1, head
s = s[:i] + head.replace("Pick<BreachState, 'rooms' | 'tick'>", "Pick<BreachState, 'rooms' | 'tick' | 'young'>") + s[j:]
open(p, 'w', encoding='utf-8').write(s)
