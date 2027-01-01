/**
 * Regression (2026-12-26, playtest far-7, 1009 to 1036): his own diplodocus put him aside ten times between its fence and the only gate, "no way to understand it". Its charge ends as it reaches him,
 * and one that puts him aside never does.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { IDLE_INPUT, type Actor, type BreachState } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { PenNight } from '../../contract/room.ts'
import { advanceBreach } from '../acts/breach.ts'
import { playIsle } from '../areas/play.ts'
import { landingZoo } from '../areas/zoo.ts'
import { LETS_BE } from '../data/animals.ts'
import { TICK_HZ } from '../data/scale.ts'
import { add, distance, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { fitsAt, groundAt, worldOf } from '../ground/world.ts'
import { startJourney } from '../journey/areas.ts'
import { within } from './roomPlace.ts'
import { trunkOf } from './shoulder.ts'
import { layLeg } from '../journey/legs.ts'
import { firstWith, legInto } from '../testing/isleWith.ts'
import { tickOf } from '../ids.ts'

const yawTo = (a: Vec2, b: Vec2): number => Math.atan2(-(b.x - a.x), -(b.z - a.z)), GRAZERS = ['diplodocus', 'stegosaurus', 'triceratops']
/** The landings of three islands: on one alone there is not always an animal that he comes in the way of twice. */
let landings: readonly BreachAct[]
beforeAll(() => {
  landings = [1, 2, 3].map((seed) => {
    const isle = playIsle(seed, landingZoo(seed), 'sensible', 8, { desk: 'good' }).isle, journey = startJourney(isle), area = journey.areas[0]!
    return layLeg(isle, { ...journey, seen: [area], done: [], leg: { kind: 'area', area } } as never) as BreachAct
  })
}, 240_000)

/** Every whole pen there with a great grazer, that one up for the night and nothing else alive, and him some steps in from its gate. */
const deepIn = (h: PenNight): Vec2 => add(h.gate.inside, scale(sub(h.gate.inside, h.gate.at), 14 / Math.max(1e-6, distance(h.gate.inside, h.gate.at))))
const pens = (): { readonly act: BreachAct; readonly h: PenNight; readonly a: Actor }[] => landings.flatMap((landing) => {
  const { level, breach: b } = landing
  return level.rooms!.flatMap((room, z) => room.pens.flatMap((h, k) => {
    const a = b.actors.find((x) => x.pen === h.pen && x.pack === null && GRAZERS.includes(x.kind))
    if (a === undefined || h.fence !== 'whole') return []
    const zones = b.rooms!.zones.map((n, i) => (i !== z ? n : { ...n, risen: n.risen.map((t, j) => (j === k ? tickOf(1) : t)) }))
    const breach = {
      ...b, opening: null, phase: 'crossing', armed: true, tick: tickOf(600), rooms: { ...b.rooms!, zones }, actors: b.actors.map((x) => (x.id === a.id ? x : { ...x, mode: 'dead' as const })),
      player: { ...b.player, at: deepIn(h), feet: groundAt(level, deepIn(h)), underground: null, inside: null },
    } as BreachState
    return [{ h, a, act: { ...landing, breach } }]
  }))
})

describe('a great grazer in its own pen', () => {
  it('puts him aside twice at the most, then stands off, looks at him, and leaves the gate free', () => {
    let twice = 0
    for (const { h, a, act: from } of pens()) {
      let act = from, shoves = 0, blows = 0, last = -1e9
      // As he did: for the gate; put aside, back off from it for five seconds; and again, for a minute.
      for (let i = 0; i < 60 * TICK_HZ && blows === 0; i++) {
        const p = act.breach.player, it = act.breach.actors[a.id]!, off = i - last < 5 * TICK_HZ, to = off ? { x: 2 * p.at.x - it.at.x, z: 2 * p.at.z - it.at.z } : h.gate.inside
        const n = advanceBreach(act, { ...IDLE_INPUT, yawDelta: yawTo(p.at, to) - p.yaw, moveZ: off || distance(p.at, to) > 2.5 ? 1 : 0, sprint: off })
        if (!n.ok || n.state.act !== 'breach') throw new Error('the night is over')
        act = n.state
        if (n.events.some((e) => e.kind === 'shouldered')) { shoves += 1; last = i }
        blows += n.events.filter((e) => e.kind === 'hurt').length
      }
      // And once more at the most where he stands in the way it goes aside by (island 1 as land by the square has it, 2026-12-27).
      expect(shoves, a.kind).toBeLessThanOrEqual(3)
      if (shoves < 2 || blows > 0) continue
      twice += 1
      const it = act.breach.actors[a.id]!, turn = it.facing - yawTo(it.at, act.breach.player.at)
      expect(it.penned).toBe('listens')
      expect(Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn)))).toBeLessThan(0.3)
      // So far its trunk is off his way, and the gate is the end of that.
      expect(distance(it.at, h.gate.inside)).toBeGreaterThanOrEqual(LETS_BE.clear + trunkOf(a.kind)!.wide)
    }
    expect(twice).toBeGreaterThan(0)
  }, 120_000)

  // Night 107's stables, 2026-12-30: it had put him aside twice at the hatch of its stall, and stood pressed against that for twenty-five minutes, for the corner it was to go to lay behind it.
  it('that lets him be in its stall goes off the lid, whatever side of it it stands at', () => {
    const { act, z, k, a, lid } = firstWith(1, (n) => {
      let act: BreachAct
      try { act = legInto(playIsle(n, landingZoo(n), 'sensible', 14).isle, 'stables', 2).act } catch { return null }
      const found = act.level.rooms!.flatMap((room, z) => room.pens.map((h, k) => ({ h, z, k, a: act.breach.actors.find((x) => x.pen === h.pen && x.pack === null && GRAZERS.includes(x.kind)), lid: room.ways.find((w) => w.own !== undefined && h.stall !== undefined && within(w.door.at, h.stall))?.door }))).find(({ h, a, lid }) => lid !== undefined && h.fence === 'whole' && a !== undefined)
      return found === undefined ? null : { act, ...found, a: found.a!, lid: found.lid! }
    })
    const { level, breach: b } = act, front = add(lid.at, scale(sub(lid.before, lid.at), 2.6 / distance(lid.before, lid.at))), stays: string[] = []
    let asked = 0
    for (let i = 0; i < 16; i++) {
      const at = { x: lid.at.x + Math.cos((i * Math.PI) / 8) * 1.35, z: lid.at.z + Math.sin((i * Math.PI) / 8) * 1.35 }
      if (distance(at, front) < 2 || !fitsAt(worldOf(level), at, groundAt(level, at), 0.3, 1.5)) continue
      asked++
      let now: BreachAct = { ...act, breach: { ...b, opening: null, phase: 'crossing', armed: true, tick: tickOf(600), rooms: { ...b.rooms!, zones: b.rooms!.zones.map((q, j) => (j !== z ? q : { ...q, risen: q.risen.map((t, m) => (m === k ? tickOf(1) : t)) })) }, actors: b.actors.map((x) => (x.id === a.id ? { ...x, at, feet: groundAt(level, at), mode: 'home' as const, shoves: LETS_BE.shoves } : { ...x, mode: 'dead' as const })), player: { ...b.player, at: front, feet: groundAt(level, front), underground: null, inside: null, stance: 'walk' } } as BreachState }
      for (let t = 0; t < 24 * TICK_HZ; t++) { const n = advanceBreach(now, IDLE_INPUT); if (!n.ok || n.state.act !== 'breach') throw new Error('the night is over'); now = n.state }
      // Off it, and come to stand there: it does not tread on the spot between two corners either.
      const it = now.breach.actors[a.id]!, off = distance(it.at, lid.at)
      if (off < 3.5 || it.penned !== 'listens') stays.push(`${i * 22.5} degrees: ${it.penned} ${off.toFixed(1)} m from the lid`)
    }
    expect(asked).toBeGreaterThan(5)
    expect(stays).toEqual([])
  }, 240_000)
})
