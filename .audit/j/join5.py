def sub(p, pairs, n=1):
    s=open(p).read()
    for a,b in pairs:
        assert s.count(a)==n, (p, s.count(a), a[:100])
        s=s.replace(a,b)
    open(p,'w').write(s)
sub('src/core/breach/gateLeave.test.ts',[
("    let passed: number | null = null, open = 0\n","    let passed: number | null = null, between: number | null = null, open = 0\n"),
("      if (passed === null && act.breach.leaving !== undefined) passed = i\n","      if (between === null && gateFrame(way, act.breach.player.at).out < 0) between = i\n      if (passed === null && act.breach.leaving !== undefined) passed = i\n"),
("      if (passed !== null && i > passed && i < passed + 3 * TICK_HZ) expect(distance(was, act.breach.player.at), `${i - passed} ticks after,","      if (between !== null && i > between && i < between + 4 * TICK_HZ) expect(distance(was, act.breach.player.at), `${i - between} ticks after,"),
("    expect(passed! / TICK_HZ).toBeLessThan(MAP_LIE.gateOpenSeconds * (Math.abs(across) / 5.5) + 1.2)\n","    expect(between! / TICK_HZ).toBeLessThan(MAP_LIE.gateOpenSeconds * (Math.abs(across) / 5.5) + 1.2)\n    // And it is his going out that counts, two steps past them.\n    expect((passed! - between!) / TICK_HZ).toBeLessThan(sprint ? 0.6 : 1.4)\n"),
])
sub('src/core/breach/aloft.test.ts',[
("  const at = level.way!.town.gate.at\n","  const at = fromGateFrame(level.way!, 0, -2.5)\n"),
("import { outAtTheGate } from './mapNight.ts'\n","import { outAtTheGate } from './mapNight.ts'\nimport { fromGateFrame } from './gateLeave.ts'\n"),
])
