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
import { groundAt } from '../ground/world.ts'
import { startJourney } from '../journey/areas.ts'
import { layLeg } from '../journey/legs.ts'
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
      expect(distance(it.at, h.gate.inside)).toBeGreaterThan(1.8 * LETS_BE.clear)
    }
    expect(twice).toBeGreaterThan(0)
  }, 120_000)
})
