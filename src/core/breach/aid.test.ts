/** R333: what is lit on a hut is what is inside it, and the dressing in it is taken by hand, once. */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import { BIND_ASKS, BINDING } from '../data/ownHands.ts'
import { TICK_HZ } from '../data/scale.ts'
import { advanceGame } from '../game.ts'
import { groundAt } from '../ground/world.ts'
import { cellCentreWorld } from '../ids.ts'
import { FRESH_MIND, nextBreachStep } from '../scripted/breachBot.ts'
import { fromCheckpoint } from '../scripted/roomBot.ts'
import { NIGHT_PLAYERS } from '../testing/night.ts'
import { oneNight } from '../testing/oneNight.ts'
import { breachView } from '../view/firstPersonView.ts'
import { aidAt, aidPoint, rackAt, stationHolds } from './power.ts'

const PARKS = ['compact', 'sprawling', 'exposed'] as const

describe('R333: the huts of the one night', () => {
  it.each(PARKS)('%s has some with rounds, some with a dressing, one with both and some that are dark houses, whose lamp is out', (park) => {
    const act = oneNight(park)
    const { level, breach: b } = act
    const kinds = level.stations.map((s) => `${rackAt(level, b, s.cell) > 0 ? 'rounds' : ''}${aidAt(level, b, s.cell) ? 'aid' : ''}`)
    for (const kind of ['rounds', 'aid', 'roundsaid', '']) expect(kinds, kind).toContain(kind)
    const lamps = new Set(breachView(act, []).entities.map((e) => e.key))
    for (const s of level.stations) expect(lamps.has(`lamp:station:${s.cell}`), `${s.cell}`).toBe(stationHolds(level, b, s.cell))
  })

  // "The first-aid box would have to tell me whether it helped" (playtest far-3, 1397 to 1409): he had mended by himself before he reached it.
  it('gives whoever is whole the dressing to take with him, and bitten he winds it on by holding E once it is quiet; let go of, it is undone', () => {
    const begun = fromCheckpoint(oneNight('compact')).act, { level } = begun, b = begun.breach
    const hut = level.stations.find((s) => s.aid === true && s.rounds === 0)!, p = aidPoint(level, hut.cell), c = cellCentreWorld(hut.cell, level.cellWorldMetres)
    const at = { x: p.x, z: p.z + 0.9 }, box = { x: p.x, y: groundAt(level, c) + p.y, z: p.z }, feet = groundAt(level, at)
    let act: BreachAct = { ...begun, breach: { ...b, actors: b.actors.map((a) => ({ ...a, mode: 'dead' as const })), player: { ...b.player, at, feet, inside: hut.cell, yaw: 0, pitch: Math.atan2(box.y - feet - 1.65, 0.9) } } }
    const said: string[] = []
    const step = (input: Partial<FirstPersonInput>, ticks = 1): void => { for (let i = 0; i < ticks; i++) {
      const r = advanceGame(act, { act: 'breach', input: { ...IDLE_INPUT, ...input } })
      if (!r.ok || r.state.act !== 'breach') throw new Error('the night went on without him')
      act = r.state
      said.push(...r.events.flatMap((e) => (e.kind === 'binds' ? [e.did] : e.kind === 'mended' ? [e.kind] : [])))
    } }
    step({})
    step({ use: true })
    expect(act.breach.hands!.roll, 'it is too far away, in his coat').toBe(true)
    expect(breachView(act, []).hands!.took, 'and he sees it in his hand').toMatchObject({ what: 'roll' })
    expect(stationHolds(level, act.breach, hut.cell), 'the box is empty').toBe(false)
    step({}, 6 * TICK_HZ)
    expect(said, 'whole, he keeps it').toEqual([])
    // 430 (far-9, at two boxes: "my hand goes to it, a tin lid clicks, it stays shut and nothing comes into my hand", "I now think: I carry one already. Would be plain if it told me").
    const full = { ...act, breach: { ...act.breach, aidUsed: [] as typeof act.breach.aidUsed, hands: { ...act.breach.hands!, tried: [] as string[] } } }, before = act
    act = full
    step({})
    expect(breachView(act, []).hands!.reach, 'at a second one his hand goes to it').not.toBeNull()
    step({ use: true })
    expect(breachView(act, []).hands!.took, 'and he sees that he has his own').toMatchObject({ what: 'roll', own: true })
    expect([act.breach.hands!.roll, aidAt(level, act.breach, hut.cell)], 'he has one, and that one stays in its box').toEqual([true, true])
    step({}, 4 * TICK_HZ)
    expect([breachView(act, []).hands!.took, breachView(act, []).hands!.reach], 'once it has shown him, his hand does not go there again').toEqual([null, null])
    act = { ...act, breach: { ...act.breach, hands: { ...act.breach.hands!, roll: undefined } as typeof act.breach.hands } }
    step({})
    step({ use: true })
    expect([act.breach.hands!.roll, act.breach.hands!.took?.own, aidAt(level, act.breach, hut.cell)], 'his own used, that one is his').toEqual([true, undefined, false])
    act = before
    act = { ...act, breach: { ...act.breach, hurt: { at: act.breach.tick, by: 'fall' as const } } }
    const goesTo = (): string | undefined => breachView(act, []).hands!.reach?.grip
    step({}, 2 * TICK_HZ)
    expect([said, goesTo()], 'not at once').toEqual([[], undefined])
    step({}, 6 * TICK_HZ)
    expect([said, goesTo()], 'nor by itself: his hand goes to his arm').toEqual([[], 'arm'])
    step({ use: true }, 3 * TICK_HZ)
    expect([breachView(act, []).hands!.drawn, act.breach.hurt !== undefined], 'the gun is down meanwhile').toEqual([0, true])
    step({})
    said.length = 0
    step({ use: true }, (BINDING.own.seconds * BINDING.tightAt - 0.5) * TICK_HZ)
    expect(act.breach.hurt, 'let go of, it has to be begun again').toBeDefined()
    step({ use: true }, TICK_HZ)
    step({}, TICK_HZ)
    expect(said).toEqual([...Array.from({ length: BINDING.turns }, () => 'wind'), 'tight', 'mended'])
    expect([act.breach.hurt, act.breach.hands!.roll, act.breach.hands!.bound]).toEqual([undefined, undefined, true])
  })

  // far-10, 2026-12-27 (486): "Needed a second go: I let go of E half a second early, the winding starts again from nothing." And far-11 (624), 45 s later: "the second full scene too much".
  it('let go of before its last pull, that pull is what is left to do, however much later; let go of sooner, it is begun again', () => {
    const begun = fromCheckpoint(oneNight('compact')).act, b = begun.breach, whole = Math.round(BINDING.own.seconds * BINDING.tightAt * TICK_HZ)
    const night: BreachAct = { ...begun, breach: { ...b, hurt: { at: b.tick, by: 'fall' as const }, hands: { ...b.hands!, roll: true, taken: begun.level.loose!.map((r) => r.id) }, actors: b.actors.map((x) => ({ ...x, mode: 'dead' as const })) } }
    /** Ticks of E it takes when he has let go `short` seconds before its end, `away` seconds after that; and whether it was seen round his arm meanwhile. */
    const again = (short: number, away: number): readonly [ticks: number, round: boolean] => {
      let act = night, held = 0
      const step = (input: Partial<FirstPersonInput>, ticks = 1): void => { for (let i = 0; i < ticks; i++) {
        const r = advanceGame(act, { act: 'breach', input: { ...IDLE_INPUT, ...input } })
        if (!r.ok || r.state.act !== 'breach') throw new Error('the night went on without him')
        act = r.state
      } }
      for (let s = 0; s < 40 && breachView(act, []).hands!.reach?.grip !== 'arm'; s++) step({}, TICK_HZ)
      step({ use: true }, whole - Math.round(short * TICK_HZ))
      step({}, away * TICK_HZ)
      expect(act.breach.hurt).toBeDefined()
      const round = breachView(act, []).hands!.nearly === true
      while (act.breach.hurt !== undefined && held < 10 * TICK_HZ) { step({ use: true }); held++ }
      expect([act.breach.hands!.nearly, act.breach.hands!.roll], 'and nothing of it is left over').toEqual([undefined, undefined])
      return [held, round]
    }
    const pull = Math.round(BINDING.own.pullSeconds * TICK_HZ)
    for (const away of [1, 45]) {
      const [ticks, round] = again(0.5, away)
      expect(Math.abs(ticks - pull), `${away} s later`).toBeLessThanOrEqual(1)
      expect(round).toBe(true)
    }
    const [ticks, round] = again(BINDING.own.pullSeconds + 0.5, 1)
    expect(ticks).toBeGreaterThanOrEqual(whole - 1)
    expect(round).toBe(false)
  }, 60_000)

  // far-8, 2026-12-27: "I took the first at 10:36 and did not know what it was. I learned to use one on the very last road, by trying keys."
  it('names the key that binds a wound the first time he is hurt with a bandage on him, and never again (R404)', () => {
    const begun = fromCheckpoint(oneNight('compact')).act, b = begun.breach, calm = b.actors.map((a) => ({ ...a, mode: 'dead' as const })), hands = { ...b.hands!, taken: begun.level.loose!.map((r) => r.id) }
    const night = (roll: boolean): BreachAct => ({ ...begun, breach: { ...b, actors: calm, headline: { ...b.headline, phase: 'away' as const }, hurt: { at: b.tick, by: 'fall' as const }, hands: { ...hands, ...(roll ? { roll: true as const } : {}) } } })
    let act = night(true)
    const step = (input: Partial<FirstPersonInput>, ticks: number): number => { let asked = 0; for (let i = 0; i < ticks; i++) {
      const r = advanceGame(act, { act: 'breach', input: { ...IDLE_INPUT, ...input } })
      if (!r.ok || r.state.act !== 'breach') throw new Error('the night went on without him')
      act = r.state
      if (breachView(act, []).hands!.asks === true) asked++
    } return asked / TICK_HZ }
    // Left alone it stands for BIND_ASKS seconds and goes; hurt again with another, it does not come back.
    expect(step({}, 60 * TICK_HZ)).toBeCloseTo(BIND_ASKS, 0)
    act = { ...act, breach: { ...act.breach, hurt: { at: act.breach.tick, by: 'fall' as const } } }
    expect(step({}, 30 * TICK_HZ)).toBe(0)
    // Whoever does it at once has it gone at once, and for good.
    act = night(true)
    step({}, 8 * TICK_HZ)
    expect(step({ use: true }, 8 * TICK_HZ)).toBe(0)
    expect(act.breach.hurt).toBeUndefined()
    act = { ...act, breach: { ...act.breach, hurt: { at: act.breach.tick, by: 'fall' as const }, hands: { ...act.breach.hands!, roll: true } } }
    expect(step({}, 30 * TICK_HZ)).toBe(0)
    // With none on him there is nothing to say.
    act = night(false)
    expect(step({}, 30 * TICK_HZ)).toBe(0)
  }, 120_000)

  // far-7, 2026-12-26 (933), beside the siren in a hall: "the hand went over to the SIREN by itself and began to wind: I had not decided to."
  it('his arm bound, E still held begins nothing else until it is let go', () => {
    const begun = fromCheckpoint(oneNight('compact')).act, b = begun.breach, loose = begun.level.loose!, lying = loose.at(-1)!, from = { x: lying.at.x + 0.8, z: lying.at.z }
    let act: BreachAct = { ...begun, breach: { ...b, hurt: { at: b.tick, by: 'fall' as const }, hands: { ...b.hands!, roll: true, taken: loose.slice(0, -1).map((r) => r.id) }, actors: b.actors.map((x) => ({ ...x, mode: 'dead' as const })) } }
    const events: string[] = []
    const step = (input: Partial<FirstPersonInput>, ticks = 1): void => { for (let i = 0; i < ticks; i++) {
      const r = advanceGame(act, { act: 'breach', input: { ...IDLE_INPUT, ...input } })
      if (!r.ok || r.state.act !== 'breach') throw new Error('the night went on without him')
      act = r.state
      events.push(...r.events.map((e) => e.kind))
    } }
    for (let s = 0; s < 40 && breachView(act, []).hands!.reach?.grip !== 'arm'; s++) step({}, TICK_HZ)
    step({ use: true }, (BINDING.own.seconds + 1) * TICK_HZ)
    expect([act.breach.hurt, events.includes('mended')]).toEqual([undefined, true])
    // Set down beside rounds with E down yet: the hand stays where it is; let go and pressed, it takes them.
    act = { ...act, breach: { ...act.breach, player: { ...act.breach.player, at: from, yaw: Math.PI / 2, pitch: 0 } } }
    events.length = 0
    step({ use: true }, TICK_HZ)
    expect(events).not.toContain('roundsTaken')
    step({})
    step({ use: true })
    expect(events).toContain('roundsTaken')
  })

  // Playtest far-4, 4749 to 4774: "a first-aid case on her chest, and I am bleeding ... the case cannot be taken though I tried six ways": the cross said what no rule knew.
  it('lets him have the dressing of a dead keeper whose pack has the cross on it, once, and there is no cross on any other', () => {
    const begun = fromCheckpoint(oneNight('compact')).act, b = begun.breach, spot = b.player.at
    const level = { ...begun.level, lie: [{ at: { x: spot.x, z: spot.z - 0.9 }, facing: 0, who: 'keeper' as const, aid: true as const }, { at: { x: spot.x, z: spot.z + 6 }, facing: 0, who: 'keeper' as const }] }
    let act: BreachAct = { ...begun, level, breach: { ...b, hurt: { at: b.tick, by: 'fall' as const }, actors: b.actors.map((x) => ({ ...x, mode: 'dead' as const })), player: { ...b.player, yaw: 0, pitch: -1 } } }
    const step = (input: Partial<FirstPersonInput>, ticks = 1): void => { for (let i = 0; i < ticks; i++) {
      const r = advanceGame(act, { act: 'breach', input: { ...IDLE_INPUT, ...input } })
      if (!r.ok || r.state.act !== 'breach') throw new Error('the night went on without him')
      act = r.state
    } }
    const crosses = (): number => breachView(act, []).entities.filter((e) => e.key.startsWith('lie:') && e.variant === 1).length
    expect(crosses()).toBe(1)
    step({})
    step({ use: true })
    expect(act.breach.hands!.binding, 'his hands are at it').toBeDefined()
    expect(crosses(), 'the cross is off the pack').toBe(0)
    step({}, 6 * TICK_HZ)
    expect(act.breach.hurt).toBeUndefined()
    act = { ...act, breach: { ...act.breach, hurt: { at: act.breach.tick, by: 'fall' as const } } }
    step({ use: true })
    expect(act.breach.hands!.binding, 'it was one').toBeUndefined()
  })

  // far-5: "I never knew how my bandage worked. It winds itself, at some huts, at some gates, and once on an open path" (R372).
  it('leaves whoever has no dressing hurt, however quiet it is: he feels in his coat for one, once, and his hand goes there again when he has one', () => {
    const begun = fromCheckpoint(oneNight('compact')).act, b = begun.breach
    let act: BreachAct = { ...begun, breach: { ...b, hurt: { at: b.tick, by: 'fall' as const }, actors: b.actors.map((a) => ({ ...a, mode: 'dead' as const })) } }
    const step = (use: boolean, seconds: number): void => { for (let i = 0; i < seconds * TICK_HZ; i++) {
      const r = advanceGame(act, { act: 'breach', input: { ...IDLE_INPUT, use } })
      if (!r.ok || r.state.act !== 'breach') throw new Error('the night went on without him')
      act = r.state
    } }
    step(false, 75)
    expect(act.breach.hurt).toBeDefined()
    // 608 (playtest day-6, 2026-12-27: "tried to bind the arm three times (E held): nothing ... nobody says which"): his hand has been in his coat for one, and came out empty.
    // (What lies there he takes first, with a press of its own.)
    step(true, 0.2)
    step(false, 3)
    step(true, 3)
    expect(breachView(act, []).hands!.took).toMatchObject({ what: 'nothing', own: true })
    step(false, 7)
    step(true, 3)
    expect([act.breach.hurt !== undefined, breachView(act, []).hands!.took, breachView(act, []).hands!.reach], 'he knows that he has none').toEqual([true, null, null])
    act = { ...act, breach: { ...act.breach, hands: { ...act.breach.hands!, roll: true } } }
    step(false, 1)
    expect(breachView(act, []).hands!.reach, 'found since').toMatchObject({ grip: 'arm' })
    // And with something about, where his arm is no matter: he has asked all the same.
    const { roll: _roll, ...none } = act.breach.hands!
    act = { ...act, breach: { ...act.breach, hands: none, hurt: { ...act.breach.hurt!, mindedAt: act.breach.tick } } }
    step(false, 5)
    step(true, 1)
    expect(breachView(act, []).hands!.took).toMatchObject({ what: 'nothing' })
  })

  it('mends whoever is hurt by the box inside and not for standing on its ground, once, and is dark after', () => {
    const begun = fromCheckpoint(oneNight('compact')).act
    const { level } = begun
    const hut = level.stations.find((s) => s.aid === true && s.rounds === 0)!
    const c = cellCentreWorld(hut.cell, level.cellWorldMetres)
    const at = { x: c.x + 3, z: c.z + 9 }
    const b = begun.breach
    let act: BreachAct = { ...begun, breach: { ...b, hurt: { at: b.tick, by: 'fall' as const }, actors: b.actors.map((a) => ({ ...a, mode: 'dead' as const })), player: { ...b.player, at, feet: groundAt(level, at) } } }
    let mind = FRESH_MIND
    let took: { readonly tick: number; readonly near: number } | undefined
    let mended: number | undefined
    const said: string[] = []
    for (let t = 0; t < 20 * TICK_HZ && mended === undefined; t++) {
      const step = nextBreachStep(act, NIGHT_PLAYERS.skilled, 'escape', 'skilled', mind)
      mind = step.mind
      const r = advanceGame(act, { act: 'breach', input: { ...step.input, ...(took === undefined ? {} : { fire: true, sprint: true }) } })
      if (!r.ok || r.state.act !== 'breach') throw new Error('the night went on without him')
      act = r.state
      said.push(...r.events.flatMap((e) => (e.kind === 'binds' ? [e.did] : e.kind === 'shot' || e.kind === 'mended' ? [e.kind] : [])))
      if (took === undefined && act.breach.aidUsed !== undefined) took = { tick: t, near: Math.hypot(act.breach.player.at.x - c.x, act.breach.player.at.z - c.z) }
      if (act.breach.hurt === undefined) mended = t
    }
    expect(took?.near).toBeLessThan(2.6)
    expect(act.breach.aidUsed).toEqual([hut.cell])
    expect(stationHolds(level, act.breach, hut.cell)).toBe(false)
    // It goes on with both his hands, however he pulls the trigger, and he is whole as its end is pulled tight.
    expect((mended! - took!.tick) / TICK_HZ).toBeCloseTo(BINDING.seconds * BINDING.tightAt, 0)
    expect(said).toEqual([...Array.from({ length: BINDING.turns }, () => 'wind'), 'tight', 'mended'])
  })
})
