// two-1 (908): he walked off a wall in the dark "and there was no thud, no cry, no mark".
import { expect, test } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import { TICK_HZ } from '../data/scale.ts'
import { floorAt, groundAt, worldOf } from '../ground/world.ts'
import { oneNight, stepNight } from '../testing/oneNight.ts'
import { breachView } from '../view/firstPersonView.ts'

test('off a wall of two metres and more he is heard to land, his eye goes down with it and comes up again', () => {
  const night = oneNight('exposed'), { level } = night
  const { min, max } = level.geometry.bounds
  // Edges to walk off north: two metres of drop within a step, and nothing on the lip. The first that lets him.
  const edges: { x: number; z: number }[] = []
  for (let x = min.x + 30; x < max.x - 30; x += 2) for (let z = min.z + 30; z < max.z - 30; z += 1) {
    const [here, there] = [groundAt(level, { x, z }), groundAt(level, { x, z: z - 1.2 })]
    if (here - there > 2 && here - there < 3.4 && Math.abs(floorAt(worldOf(level), { x, z: z + 1 }, here) - here) < 0.2) edges.push({ x, z: z + 0.6 })
  }
  const from = (at: { x: number; z: number }): BreachAct => ({ ...night, breach: { ...night.breach, opening: null, doorSince: null, actors: night.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })), player: { ...night.breach.player, at, yaw: 0, pitch: 0, inside: null } } })
  let landedAt: number | null = null
  const eyes: number[] = []
  for (const edge of edges.slice(0, 60)) {
    let act = from(edge)
    for (let k = 0; k < (landedAt === null ? 2.4 : 4) * TICK_HZ; k++) {
      const r = stepNight(act, landedAt === null ? { ...IDLE_INPUT, moveZ: 1 } : IDLE_INPUT)
      act = r.act
      if (r.events.some((e) => e.kind === 'landed')) {
        landedAt = k
        expect(breachView(act, r.events).sounds.map((s) => s.sound)).toContain('step.land')
      }
      if (landedAt !== null) eyes.push(breachView(act, []).camera.at.y)
    }
    if (landedAt !== null) break
  }
  expect(landedAt).not.toBeNull()
  const rest = eyes[eyes.length - 1]!
  expect(rest - Math.min(...eyes)).toBeGreaterThan(0.25)
  expect(eyes.findIndex((y) => y === Math.min(...eyes)) / TICK_HZ).toBeLessThan(0.2)
})
