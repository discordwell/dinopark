def sub(p, pairs, n=1):
    s=open(p).read()
    for a,b in pairs:
        assert s.count(a)==n, (p, s.count(a), a[:100])
        s=s.replace(a,b)
    open(p,'w').write(s)
sub('tools/save-check.ts',[("for (let k = 0; k < 30; k++) (window as Win).__dino!.step(1 / 30) })","const d = (window as Win).__dino!; d.act({ hold: { moveZ: 1 } } as never); for (let k = 0; k < 30; k++) d.step(1 / 30) })")],2)
sub('src/core/breach/animals/lastWalk.test.ts',[
("  it('the gate stands shut until he comes to it, opens before him, and he is out over its line and nowhere before', () => {","  it('the gate stands shut until he comes to it, opens before him, he is out past its line and nowhere before, and it is over once he goes on', () => {"),
("""    for (let i = 0; i < 25 * TICK_HZ && ended === null; i++) {
      // Through, and there he turns round, stands, and walks back at the gate.
      const t = act.breach.leaving === undefined ? -1 : (act.breach.tick - act.breach.leaving.since) / TICK_HZ
      const r = advanceBreach(act, t < 2 ? forward : t < 3 ? { ...IDLE_INPUT, yawDelta: Math.PI / TICK_HZ } : t < 5 ? IDLE_INPUT : forward)
""","""    for (let i = 0; i < 40 * TICK_HZ && ended === null; i++) {
      // Through, and there he turns round, stands, and walks back at the gate; and long after it has shut he turns again, and goes on along the road.
      const t = act.breach.leaving === undefined ? -1 : (act.breach.tick - act.breach.leaving.since) / TICK_HZ
      if (t >= 20 && t < 20.02) {
        // "He went out by accident", and the black came while he looked about (playtest far-3): it waits for him, and his look and his steps are his.
        expect(breachView(act, []).way!.leaving!.fade).toBe(0)
        expect(Math.abs(Math.atan2(Math.sin(act.breach.player.yaw - gate.yaw), Math.cos(act.breach.player.yaw - gate.yaw)))).toBeLessThan(0.3)
        expect(Math.max(...outs.slice(-60))).toBeLessThanOrEqual(-GATE_LEAVE.free.step + 1e-6)
      }
      const turns = (t >= 2 && t < 3) || (t >= 20 && t < 21)
      const r = advanceBreach(act, turns ? { ...IDLE_INPUT, yawDelta: Math.PI / TICK_HZ } : t >= 3 && t < 5 ? IDLE_INPUT : forward)
"""),
("""    expect((ended! - shut!) / TICK_HZ).toBeGreaterThan(5)
    // His own look (he has turned to the gate again), his own steps, and no way back in.
    expect(Math.abs(Math.atan2(Math.sin(act.breach.player.yaw - gate.yaw), Math.cos(act.breach.player.yaw - gate.yaw)))).toBeLessThan(0.3)
    expect(Math.max(...outs.slice(-60))).toBeLessThanOrEqual(-GATE_LEAVE.free.step + 1e-6)
    expect(Math.min(...outs)).toBeLessThan(-GATE_LEAVE.free.step - 1)
""","""    expect(ended, 'he goes on, and it is over').not.toBeNull()
    expect((ended! - shut!) / TICK_HZ).toBeGreaterThan(17)
    expect(Math.min(...outs)).toBeLessThan(-GATE_LEAVE.free.away)
"""),
])
