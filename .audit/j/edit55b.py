def sub(p, pairs):
    s=open(p).read()
    for a,b in pairs:
        assert s.count(a)==1, (p, s.count(a), a[:90])
        s=s.replace(a,b)
    open(p,'w').write(s)
sub('src/contract/journey.ts',[("  /** Seconds its starter has gone, over all the turns of the key. */","  /** Seconds its starter has gone, over all the turns of the key, and its motor after it for as long as that matters (`JEEP.key.settles`). */")])
sub('src/core/data/journey.ts',[
("   * `again` after the cough. In one that wants something ahead held so long gets him down.\n   */\n  key: { seconds: 2.9, cough: 1.45, again: 0.9, givesUp: 1.4 },",
 "   * `again` after the cough. In one that wants something ahead held so long gets him down. And use, tapped at it, gets him down no sooner than `settles` after it caught.\n   */\n  key: { seconds: 2.9, cough: 1.45, again: 0.9, givesUp: 1.4, settles: 1.5 },"),
])
sub('src/core/journey/jeep.ts',[
("  if (pressed && still) return leave()\n","  if (pressed && still && n.turned >= J.key.seconds + J.key.settles) return leave()\n"),
("  let next: JeepNight = { ...n, at, yaw, lean:","  let next: JeepNight = { ...n, turned: Math.min(J.key.seconds + J.key.settles, n.turned + TICK_SECONDS), at, yaw, lean:"),
])
sub('src/core/journey/road.test.ts',[
("describe('the jeep that runs', () => {\n","""describe('its key and its wheel', () => {
  const sat = (): { readonly step: (input: Partial<FirstPersonInput>, ticks?: number) => void; readonly said: string[]; readonly jeep: () => JeepNight; readonly act: () => BreachAct } => {
    let act = roadNight({ ...specOf(2), late: 0 }, from)
    const spec = act.level.road!.jeeps[0]!, said: string[] = []
    act = { ...act, breach: { ...act.breach, player: { ...act.breach.player, at: onJeep(spec, { ahead: 0, right: -1.9 }), yaw: spec.yaw - Math.PI / 2, underground: null, inside: null } } }
    const step = (input: Partial<FirstPersonInput>, ticks = 1): void => { for (let i = 0; i < ticks; i++) {
      const n = advanceBreach(act, { ...IDLE_INPUT, ...input })
      if (!n.ok || n.state.act !== 'breach') throw new Error('the night is over')
      for (const e of n.events) if (e.kind === 'jeep') said.push(e.what)
      act = n.state
    } }
    step({ use: true })
    step({}, 1.5 * TICK_HZ)
    said.length = 0
    return { step, said, jeep: () => act.breach.jeeps![0]!, act: () => act }
  }
  // "Whether his keys started the jeep or it would have started anyway he does not know" (playtest far-3).
  it.each([['use', { use: true }], ['ahead', { moveZ: 1 }]] as const)('a tap of %s is a turn of the key with its own cough, and the next catches', (_name, key) => {
    const { step, said, jeep } = sat()
    step(key, 3)
    step({}, 3 * TICK_HZ)
    expect(said, 'one turn, one cough, and nothing by itself').toEqual(['turns', 'coughs'])
    expect(jeep().runs).toBe(false)
    step(key, 3)
    step({}, 2 * TICK_HZ)
    expect(said).toEqual(['turns', 'coughs', 'turns', 'catches'])
    expect(jeep().runs).toBe(true)
  })
  it('tapped at without end it runs, and he sits in it', () => {
    const { step, jeep, act } = sat()
    for (let i = 0; i < 4 * TICK_HZ; i++) step({ use: i % 6 < 3 })
    expect([jeep().runs, act().breach.player.jeep?.leaves]).toEqual([true, undefined])
  })
  it('the wheel goes where he leans, standing and rolling, and his hands with it; leant on all the way he gets down', () => {
    const { step, jeep, act } = sat(), wheel = (): number => breachView(act(), []).entities.find((e) => e.key === 'jeep:wheel:0')!.clipTime
    const rest = wheel()
    step({ moveX: 1 }, 15)
    expect(wheel() - rest, 'to the right').toBeGreaterThan(0.25)
    step({}, 30)
    expect(wheel()).toBeCloseTo(rest)
    expect(act().breach.player.jeep?.leaves, 'a lean does not put him out of it').toBeUndefined()
    step({ use: true }, 5 * TICK_HZ)
    step({ moveZ: 1 }, 3 * TICK_HZ)
    const straight = jeep().lean
    step({ moveZ: 1, moveX: -1 }, 10)
    expect([straight, jeep().lean]).toEqual([0, -1])
    const again = sat()
    again.step({ moveX: -1 }, 1.5 * TICK_HZ)
    expect(again.act().breach.player.jeep?.leaves).toBeDefined()
  })
})

describe('the jeep that runs', () => {
"""),
])
