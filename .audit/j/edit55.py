def sub(p, pairs):
    s=open(p).read()
    for a,b in pairs:
        assert s.count(a)==1, (p, s.count(a), a[:90])
        s=s.replace(a,b)
    open(p,'w').write(s)
sub('src/contract/journey.ts',[
("  /** Seconds the key has been held over, and how often it has coughed. */\n  readonly turned: number\n",
"""  /** Seconds its starter has gone, over all the turns of the key. */
  readonly turned: number
  /** The key is turned: the starter goes until it coughs or the motor catches. */
  readonly over?: true
  /** The key he turns it with is down, since before this tick; and when it last coughed. */
  readonly asks?: true
  readonly coughed?: Tick
  /** How far he leans on the wheel, -1 to 1, to the right. */
  readonly lean?: number
"""),
])
sub('src/core/data/journey.ts',[
("  /** The key: held over so long it catches; at `cough` it dies once and is turned again without letting go; in one that wants something ahead held so long gets him down. */\n  key: { seconds: 2.9, cough: 1.45, givesUp: 1.4 },\n",
"""  /**
   * The key. A turn of it runs the starter to a cough at `cough`, however soon he lets go; the next catches, at `seconds` of the starter in all. Kept down it is turned again
   * `again` after the cough. In one that wants something ahead held so long gets him down.
   */
  key: { seconds: 2.9, cough: 1.45, again: 0.9, givesUp: 1.4 },
  /** The wheel goes with his lean, so much of the whole way over a second, rolling and standing; standing, one who leans on it all the way over gets down. */
  wheel: { rolls: 4, stands: 0.85 },
"""),
])
sub('src/core/journey/jeep.ts',[
("  const leave = (): BreachState => {\n    say(s.id, 'out')\n","""  const leave = (): BreachState => {
    say(s.id, 'out')
    if (!n.runs && n.dead === undefined) { const { over: _o, asks: _a, coughed: _c, lean: _l, ...rest } = n; set(s.id, { ...rest, turned: 0 }) }
"""),
("""    const go = input.moveZ > 0
    if (input.moveX !== 0 || input.moveZ < 0) return leave()
    if (!input.use && !go) { if (n.turned > 0) set(s.id, { ...n, turned: 0 }); return b }
    const turned = n.turned + TICK_SECONDS
    if (wantOf(road, n, s.id) !== null) {
      // It has not all it needs: the key clicks, and ahead held on after that gets him down.
      if (n.turned === 0) say(s.id, 'dead')
      if (go && turned >= J.key.givesUp) { set(s.id, { ...n, turned: 0 }); return leave() }
      set(s.id, { ...n, turned })
      return b
    }
    if (n.turned === 0) say(s.id, 'turns')
    if (n.turned < J.key.cough && turned >= J.key.cough) { say(s.id, 'coughs'); say(s.id, 'turns') }
    if (turned < J.key.seconds) { set(s.id, { ...n, turned }); return b }
    say(s.id, 'catches')
    const o = nearestArm(road, n.at)
    set(s.id, { ...n, runs: true, turned, road: { arm: o.arm, along: o.along, off: o.off, pace: 0 } })
    return b
""","""    const go = input.moveZ > 0, asks = input.use || go, lean = leant(n, input.moveX, J.wheel.stands)
    if (input.moveZ < 0 || (!asks && input.moveX !== 0 && Math.abs(lean) >= 1)) return leave()
    const { over, asks: asked, ...rest } = n, held = { ...rest, lean, ...(asks ? { asks: true as const } : {}) }
    if (wantOf(road, n, s.id) !== null) {
      // It has not all it needs: the key clicks, and ahead held on after that gets him down.
      if (asks && asked !== true) say(s.id, 'dead')
      const turned = asks ? n.turned + TICK_SECONDS : 0
      if (go && turned >= J.key.givesUp) return leave()
      set(s.id, { ...held, turned })
      return b
    }
    // "Whether his keys started the jeep or it would have started anyway he does not know" (playtest far-3): each turn of it is one of his, with its own cough.
    const turns = over !== true && asks && (asked !== true || (n.coughed !== undefined && seconds(b, n.coughed as number) >= J.key.again))
    if (turns) say(s.id, 'turns')
    if (over !== true && !turns) { set(s.id, held); return b }
    const turned = n.turned + TICK_SECONDS
    if (n.turned < J.key.cough && turned >= J.key.cough) { say(s.id, 'coughs'); set(s.id, { ...held, turned, coughed: b.tick }); return b }
    if (turned < J.key.seconds) { set(s.id, { ...held, turned, over: true }); return b }
    say(s.id, 'catches')
    const o = nearestArm(road, n.at), { asks: _asks, coughed: _coughed, ...runs } = held
    set(s.id, { ...runs, runs: true, turned, road: { arm: o.arm, along: o.along, off: o.off, pace: 0 } })
    return b
"""),
("/** The arm a point lies by, how far along it, and how far to its right. */","""/** How far he leans on its wheel a tick later, going `rate` of the whole way over a second. */
const leant = (n: JeepNight, to: number, rate: number): number => { const was = n.lean ?? 0, most = rate * TICK_SECONDS; return was + Math.max(-most, Math.min(most, to - was)) }

/** The arm a point lies by, how far along it, and how far to its right. */"""),
("  let next: JeepNight = { ...n, at, yaw, road: { arm, along, off, pace } }\n","  let next: JeepNight = { ...n, at, yaw, lean: leant(n, input.moveX, J.wheel.rolls), road: { arm, along, off, pace } }\n"),
])
sub('src/core/view/jeepView.ts',[
("/** How far the wheel is turned: by the bend of the road just ahead. */\nfunction wheelTurn(level: BreachLevel, n: NonNullable<BreachState['jeeps']>[number]): number {\n",
 "/** How far the wheel is turned, to the right: where he leans on it, and with the bend of the road just ahead. */\nfunction wheelTurn(level: BreachLevel, n: NonNullable<BreachState['jeeps']>[number]): number {\n  const leans = (n.lean ?? 0) * 0.9\n  if (n.road === undefined) return leans\n"),
("  return Math.max(-1.1, Math.min(1.1, bend * 2.6))\n","  return Math.max(-1.1, Math.min(1.1, bend * 2.6)) + leans\n"),
("turn = n.road === undefined ? 0 : wheelTurn(level, n)\n    return [","turn = wheelTurn(level, n)\n    return ["),
("turn = n.road === undefined ? 0 : wheelTurn(level, n), lean = WHEEL_AT.lean","turn = wheelTurn(level, n), lean = WHEEL_AT.lean"),
("  const key = !n.runs && b.useHeld, at","  const key = !n.runs && (n.over === true || n.asks === true), at"),
])
sub('src/core/view/ownHands.ts',[
("done: does === 'key' && b.useHeld ? Math.min(1, turned / JEEP.key.seconds) : null, strain: does === 'key' && b.useHeld ? 0.6 : 0 }","done: does === 'key' && over ? Math.min(1, turned / JEEP.key.seconds) : null, strain: does === 'key' && over ? 0.6 : 0 }"),
("const { does, id } = u.use, turned = b.jeeps![id]?.turned ?? 0\n","const { does, id } = u.use, n = b.jeeps![id], turned = n?.turned ?? 0, over = n?.over === true || n?.asks === true\n"),
])
