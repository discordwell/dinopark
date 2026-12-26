/** R385: where the blow that kills him throws him: away from it, never into a wall or under leaves, and what did it stands over him from where it came. */
import { describe, expect, it } from 'vitest'
import type { Collider } from '../geom/shapes.ts'
import { doorNight } from '../../../tools/night-lead.ts'
import { actorId, tickOf } from '../ids.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { takenOf } from './taken.ts'

const night = doorNight('exposed', 1), hunter = night.breach.actors.find((a) => a.pack !== null)!
/** Open ground far off everything, with `solids` on it. */
const OUT: Vec2 = { x: -900, z: -900 }
const dies = (solids: readonly Collider[], striker: Vec2 = { x: OUT.x, z: OUT.z + 1.1 }) => {
  const level = { ...night.level, geometry: { ...night.level.geometry, colliders: solids } }
  const hit = { tick: tickOf(10), cause: { kind: 'opening' }, takenBy: 'player', died: true, by: hunter.id, feet: 0 } as const
  return takenOf(level, night.breach, { kind: 'hit', hit, by: hunter.id, at: striker, you: { at: OUT, yaw: 0 } })!
}
const wall = (z: number): Collider => ({ id: 'wall', shape: { kind: 'aabb', min: { x: OUT.x - 6, z }, max: { x: OUT.x + 6, z: z + 0.4 } }, blocksMove: true, blocksSight: true, blocksShot: true }) as unknown as Collider

describe('R385: where he is thrown', () => {
  it('on open ground straight back from the blow, his feet toward it, whoever it was by its own key', () => {
    const t = dies([])
    expect(t.by).toBe(`actor:${hunter.id}`)
    expect(t.head.z).toBeCloseTo(OUT.z - 1.05, 2)
    expect(t.head.x).toBeCloseTo(OUT.x, 2)
    expect(Math.abs(t.toFeet)).toBeLessThan(0.01)
  })
  it('with a wall at his back he goes down along it and not into it', () => {
    const t = dies([wall(OUT.z - 0.8)])
    expect(t.head.z).toBeGreaterThan(OUT.z - 0.4 + 0.2)
    expect(distance({ x: t.head.x, z: t.head.z }, OUT)).toBeGreaterThan(0.6)
  })
  it('not under the leaves behind him, which would hide it', () => {
    const bush = { id: 'land:bush', shape: { kind: 'circle', center: { x: OUT.x, z: OUT.z - 1.4 }, radius: 0.9 }, blocksMove: false, blocksSight: true, blocksShot: false, soft: 2 } as unknown as Collider
    const t = dies([bush])
    expect(distance({ x: t.head.x, z: t.head.z }, { x: OUT.x, z: OUT.z - 1.4 })).toBeGreaterThan(1.4)
  })
  it('in the seat of a jeep no farther than across it', () => {
    const level = night.level, hit = { tick: tickOf(10), cause: { kind: 'opening' }, takenBy: 'player', died: true, by: actorId(hunter.id), feet: 0 } as const
    const t = takenOf(level, night.breach, { kind: 'hit', hit, by: hunter.id, at: { x: OUT.x + 1.4, z: OUT.z }, you: { at: OUT, yaw: 0, jeep: 0 } })!
    expect(t.seat).toBe(true)
    expect(distance({ x: t.head.x, z: t.head.z }, OUT)).toBeLessThan(0.4)
  })
})
