/** 2026-12-30, tools/play/noWayOut.ts on island 1031: a brook runs under a zone's gate and his walk goes over it on planks; three metres before the gate his feet were put on the ground, which is the brook's bed, and the bridge's end stopped him there. */
import { expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import type { HeartId } from '../data/areas.ts'
import { IDLE_INPUT, type PlayerState } from '../../contract/breach.ts'
import { playIsle } from '../areas/play.ts'
import { landingZoo } from '../areas/zoo.ts'
import { add, distance, forward, scale } from '../geom/vec2.ts'
import { groundAt, topAt } from '../ground/world.ts'
import { startJourney } from '../journey/areas.ts'
import { layLeg } from '../journey/legs.ts'
import { onCrossing } from '../land/ground.ts'
import { firstWith } from '../testing/isleWith.ts'
import { goesOn } from './gateLeave.ts'

it('he goes out over the planks of a gate that has water under it', () => {
  const { level } = firstWith(1031, (n) => {
    const { isle } = playIsle(n, landingZoo(n), 'squares', 24, { desk: 'good' }), j = startJourney(isle)
    for (const id of j.areas.filter((a) => a !== 'landing')) {
      const act = layLeg(isle, { ...j, seen: ['landing', id], done: ['landing'], leg: { kind: 'area', area: id as HeartId } }) as BreachAct, { at } = act.level.way!.town.gate
      if (act.level.land!.crossings.some((c) => onCrossing(c, at.x, at.z) !== null) && groundAt(act.level, at) < -1.5) return act
    }
    return null
  })
  const { gate } = level.way!.town, from = add(gate.at, scale(forward(gate.yaw), 3))
  let you = { at: from, yaw: gate.yaw + Math.PI, pitch: 0, stance: 'walk', sprintLeft: 6, underground: null, inside: null, walkedMetres: 0, cooldown: 0, feet: topAt(level, from) } as PlayerState
  expect(you.feet! - groundAt(level, from), 'he stands on planks').toBeGreaterThan(1.5)
  for (let t = 0; t < 4 * 30; t++) {
    const next = goesOn(level, level.way!, you, 1, { ...IDLE_INPUT, moveZ: 1 }, false)
    expect(Math.abs(next.feet! - you.feet!), `${next.at.x.toFixed(1)},${next.at.z.toFixed(1)}`).toBeLessThan(0.5)
    you = next
  }
  expect(distance(you.at, from)).toBeGreaterThan(8)
}, 600_000)
