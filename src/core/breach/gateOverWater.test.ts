/** 2026-12-30, tools/play/noWayOut.ts on island 1031: a brook runs under a zone's gate and his walk goes over it on planks; three metres before the gate his feet were put on the ground, which is the brook's bed, and the bridge's end stopped him there. */
import { expect, it } from 'vitest'
import type { WayLevel } from '../../contract/way.ts'
import { IDLE_INPUT, type PlayerState } from '../../contract/breach.ts'
import { playIsle } from '../areas/play.ts'
import { landingZoo } from '../areas/zoo.ts'
import { add, distance, forward, scale } from '../geom/vec2.ts'
import { groundAt, topAt } from '../ground/world.ts'
import { nightGoesTo } from '../journey/areas.ts'
import { firstWith, legTo } from '../testing/isleWith.ts'
import { goesOn } from './gateLeave.ts'

it('he goes out over the planks of a gate that has water under it', () => {
  // Such a gate is rare (none on 1,167 zones of islands 1 to 100, 2026-12-31), and a bridge over a brook is not: the gate is set on the first of those, across his way.
  const { level, gate } = firstWith(1, (n) => {
    const { isle } = playIsle(n, landingZoo(n), 'sensible', 14)
    for (const a of isle.areas.filter(nightGoesTo)) {
      const { level } = legTo(isle, a.id)
      for (const c of level.land!.crossings) {
        const at = { x: (c.a.x + c.b.x) / 2, z: (c.a.z + c.b.z) / 2 }, gate = { at, yaw: Math.atan2(-(c.a.x - c.b.x), -(c.a.z - c.b.z)) }, from = add(at, scale(forward(gate.yaw), 3))
        if (topAt(level, at) - groundAt(level, at) > 1.5 && topAt(level, from) - groundAt(level, from) > 1.5) return { level, gate }
      }
    }
    return null
  })
  const from = add(gate.at, scale(forward(gate.yaw), 3)), way = { town: { ...level.way!.town, at: gate.at, gate } } satisfies Pick<WayLevel, 'town'>
  let you = { at: from, yaw: gate.yaw + Math.PI, pitch: 0, stance: 'walk', sprintLeft: 6, underground: null, inside: null, walkedMetres: 0, cooldown: 0, feet: topAt(level, from) } as PlayerState
  expect(you.feet! - groundAt(level, from), 'he stands on planks').toBeGreaterThan(1.5)
  for (let t = 0; t < 4 * 30; t++) {
    const next = goesOn(level, way, you, 1, { ...IDLE_INPUT, moveZ: 1 }, false)
    expect(Math.abs(next.feet! - you.feet!), `${next.at.x.toFixed(1)},${next.at.z.toFixed(1)}`).toBeLessThan(0.5)
    you = next
  }
  expect(distance(you.at, from)).toBeGreaterThan(8)
}, 300_000)
