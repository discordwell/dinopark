/**
 * 2026-12-23 (a night played by hand on compact): one walked round the town's gate to its other side, on this park and on every other, so what the whole night is spent on opening
 * could be come at from behind. Nobody gets inside the town's wall but by the gate, and nothing the night sends you to lies cut off by it.
 */
import { describe, expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import { cutArea } from '../areas/night.ts'
import { playIsle } from '../areas/play.ts'
import { landingZoo } from '../areas/zoo.ts'
import { nightOf } from '../frontback/night.ts'
import { playRunning } from '../running/play.ts'
import { atTheDoor } from '../testing/cut.ts'
import { goalsOf, reachOf, unreached } from '../testing/landReach.ts'
import { oneNight } from '../testing/oneNight.ts'
import { furnished } from '../testing/ownZoo.ts'
import { builtWayPark } from '../testing/wayParks.ts'
import { forward, scale, add, type Vec2 } from '../geom/vec2.ts'
import { signedDistance, type Collider } from '../geom/shapes.ts'
import { withOneNight } from './oneNight.ts'
import { roadWalls } from './townWall.ts'

const nights: readonly (readonly [string, () => BreachAct])[] = [
  ...(['compact', 'sprawling', 'exposed'] as const).map((name) => [name, () => oneNight(name)] as const),
  ...[1, 2, 3].map((seed) => [`built ${seed}`, () => withOneNight(atTheDoor(builtWayPark(seed)!.today))] as const),
  ...[5, 8, 9].map((seed) => [`a furnished zoo ${seed}`, () => withOneNight(atTheDoor(nightOf(furnished(playRunning(seed as Seed, 'careful', { days: 9, leaves: true, lines: 'good' }).run.park), seed as Seed).act))] as const),
  // Where the wall went up over a bank one had ducked under it.
  ['the landing of island 7', () => withOneNight(atTheDoor(cutArea(playIsle(7, landingZoo(7), 'sensible', 22).isle, 'landing')!.act))],
]

// On 3 roads of 1332 the way he had come out by lay in the town's line, and its gate stood walled up behind him (2026-12-29).
it('on a road the town’s wall runs on to both sides and stands across no other gate; on one begun before that, as it did', () => {
  const ground = { min: { x: 96, z: 0 }, max: { x: 624, z: 480 } }, town = { at: { x: 300, z: 40 }, yaw: 0, to: 'town' as const }, came = { at: { x: 470, z: 41 }, yaw: Math.PI / 2, to: null }
  const all = roadWalls([came, town], ground, true), now = roadWalls([came, town], ground), off = (c: Collider, p: Vec2): number => signedDistance(c.shape, p).distance
  expect(all.some((c) => off(c, came.at) < 1)).toBe(true)
  expect(now.filter((c) => off(c, came.at) < 11)).toEqual([])
  // The others stand as they stood, by the same names.
  expect(now).toEqual(all.filter((c) => now.some((x) => x.id === c.id)))
  expect(all.length - now.length).toBeLessThan(9)
  expect(roadWalls([town], ground)).toEqual(roadWalls([town], ground, true))
})

describe.each(nights)('%s', (_, lay) => {
  const { level } = lay()
  const reach = reachOf(level)
  it('is not walked round to the town’s side of the gate', () => {
    const { at, yaw } = level.way!.town.gate
    const out = scale(forward(yaw), -1)
    expect(level.geometry.colliders.filter((c) => c.id.startsWith('way:wall:')).length).toBeGreaterThan(8)
    for (const m of [4, 8, 14, 22]) {
      const p: Vec2 = add(at, scale(out, m))
      expect(reach.reaches(p, 2), `${m} m behind the gate`).toBe(false)
    }
    expect(reach.reaches(add(at, scale(out, -4)), 2), 'before the gate').toBe(true)
  })
  it('and everything the night sends you to is still got to, with a way back', () => {
    expect(unreached(level, reach)).toEqual([])
    expect(goalsOf(level).length).toBeGreaterThan(8)
    expect(reach.held.length, reach.held.slice(0, 5).map((p) => `${p.x},${p.z}`).join(' ')).toBeLessThan(4)
  })
})
