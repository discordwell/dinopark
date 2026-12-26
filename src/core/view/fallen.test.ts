import { expect, it } from 'vitest'
import type { Hit } from '../../contract/breach.ts'
import type { Tick } from '../../contract/ids.ts'
import { playIsle } from '../areas/play.ts'
import { landingZoo } from '../areas/zoo.ts'
import { TICK_HZ } from '../data/scale.ts'
import { groundAt } from '../ground/world.ts'
import { startJourney } from '../journey/areas.ts'
import { layLeg } from '../journey/legs.ts'
import { breachView } from './firstPersonView.ts'

// Playtest far-7, 2026-12-26: a guard ran in, shot, was struck for him and stood dead in the sky, on a rise: his body had your own height on top of the ground's.
it('one of your men who has died for you lies on the ground, on a rise and in a hollow too', () => {
  const isle = playIsle(3, landingZoo(3), 'sensible', 14, { desk: 'good' }).isle, act = layLeg(isle, startJourney(isle)), { level, breach: b } = act
  const cells = Array.from({ length: 4000 }, (_, i) => ({ x: 20 + (i % 80) * 6, z: 20 + Math.floor(i / 80) * 6 })).map((p) => ({ p, y: groundAt(level, p) }))
  const high = cells.reduce((m, c) => (c.y > m.y ? c : m)), low = cells.reduce((m, c) => (c.y < m.y ? c : m))
  expect(high.y - low.y, 'this land has no rise to try it on').toBeGreaterThan(3)
  for (const { p, y } of [high, low]) {
    const at = { x: p.x + 1.5, z: p.z }
    const hit = { tick: b.tick, cause: { kind: 'raptor' }, takenBy: 0, died: true, by: 0, feet: y, fell: { at, yaw: 0 } } as unknown as Hit
    const view = breachView({ ...act, breach: { ...b, opening: null, armed: true, phase: 'crossing', tick: ((b.tick as number) + 3 * TICK_HZ) as Tick, player: { ...b.player, at: p, feet: y, underground: null, inside: null }, hits: [hit] } }, [])
    const man = view.entities.find((e) => e.key === 'member:0')!
    expect(Math.abs(man.at.y - groundAt(level, at)), `ground at ${y.toFixed(1)} m, he lies at ${man.at.y.toFixed(1)}`).toBeLessThan(0.6)
  }
}, 60_000)
