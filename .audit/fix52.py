import re
root = '/Users/discordwell/.claude/orchestrate/dinopark/checkouts/lane-unasked/'
f = root + 'src/core/breach/unasked.test.ts'
s = open(f).read()
i = s.index("it.each([['high', 'grate']")
j = s.index("it('the landing: the calf wakes,")
new = """it.each([['high', 'diplodocus', 'unasked:grate'], ['safari', 'compy', 'unasked:thief'], ['townroad', 'stegosaurus', 'unasked:cold']] as const)('%s: who it was done for answers', (hall, by, key) => {
  const from = at(hall), { level } = from, heard = new Set<string>(), seen = new Set<string>()
  let a = goes(from, UNASKED.seconds[level.unasked!.what] + 0.2, { use: true }).act
  for (let t = 0; t < 12 * TICK_HZ; t++) {
    a = stepNight(a, IDLE_INPUT).act
    for (const m of unaskedMoments(level, a.breach)) if (m.cue.by !== undefined) heard.add(m.cue.by)
    for (const e of unaskedEntities(level, a.breach)) seen.add(e.key)
  }
  expect([...heard]).toContain(by)
  expect([...seen]).toContain(key)
})

"""
s = s[:i] + new + s[j:]
s = s.replace("describe.each(['landing', 'woods'] as const)", "describe.each(['landing', 'woods', 'high', 'safari', 'townroad'] as const)")
open(f, 'w').write(s)
g = root + 'src/core/keep/isleShape.ts'
s = open(g).read()
assert s.count('net: 1, crate: 1 }') == 1
open(g, 'w').write(s.replace('net: 1, crate: 1 }', 'net: 1, crate: 1, coat: 1 }'))
