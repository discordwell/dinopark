def sub(p, pairs, n=1):
    s=open(p).read()
    for a,b in pairs:
        assert s.count(a)==n, (p, s.count(a), a[:100])
        s=s.replace(a,b)
    open(p,'w').write(s)
sub('src/core/journey/gates.ts',[
("(a.mode === 'dead' ? a : { ...a, at: heldBack(way, a.at, a.kind) }))\n","(a.mode === 'dead' ? a : { ...a, at: behind(a.at, a.kind) }))\n"),
("{ ...animals.headline, at: heldBack(way, animals.headline.at, level.bigOne.species) }","{ ...animals.headline, at: behind(animals.headline.at, level.bigOne.species) }"),
("  // Nor does anything come out after him.\n","""  // Nor does anything come out after him: not between the leaves, nor round the gate, beside which no wall runs (by hand, 2026-12-24: one stood on his side of it).
  const behind = (p: Vec2, kind: Parameters<typeof reach>[0]): Vec2 => { const { across, out } = gateFrame(way, p), least = reach(kind); return out >= least || Math.abs(across) > LEG_GATE.wide ? p : fromGateFrame(way, across, least) }
"""),
("{ ...input, sprint: false }, true)","input, true)"),
("import { after, fromGateFrame, goesAway, goesOn, heavy, heldBack, reach }","import { after, fromGateFrame, goesAway, goesOn, heavy, reach }"),
])
sub('src/core/data/journey.ts',[("  /** What was close behind him is at them so long after he is through. */\n","  /** Nothing comes past its line for so far to either side of it once he is through. */\n  wide: 34,\n  /** What was close behind him is at them so long after he is through. */\n")])
s=open('src/core/journey/road.test.ts').read()
a="  expect(out).toBeGreaterThan(-2)\n})\n"
assert s.count(a)==1
s=s.replace(a,"""  expect(out).toBeGreaterThan(-2)
  // What hunts him has come round the gate's pier: it is on the other side of it none the less.
  const past = act.breach.actors.map((a, i) => (i === 0 ? { ...a, mode: 'prowl' as const, at: fromGateFrame(way, 9, -1.5) } : a))
  act = { ...act, breach: { ...act.breach, actors: past } }
  for (let i = 0; i < 2 * TICK_HZ; i++) {
    const n = advanceBreach(act, { ...IDLE_INPUT, yawDelta: 0.05 })
    if (!n.ok || n.state.act !== 'breach') throw new Error('the night is over')
    act = n.state
    expect(gateFrame(way, act.breach.actors[0]!.at).out).toBeGreaterThan(1)
  }
})
""")
open('src/core/journey/road.test.ts','w').write(s)
