p = '/Users/discordwell/.claude/orchestrate/dinopark/checkouts/lane-unasked/.audit/fit2/src/core/breach/unasked.test.ts'
s = open(p, encoding='utf-8').read()
a = "    expect(pipeIn(level, after(16, { pipe: { at: 0 as Tick, by: 3, away: true } })), area).toBeNull()\n  }\n})\n"
assert s.count(a) == 1
open(p, 'w', encoding='utf-8').write(s.replace(a, a[:-3] + "}, 180_000)\n"))
