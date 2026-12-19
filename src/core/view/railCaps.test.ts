/**
 * Look round twenty-six, step 1 (stranger U, docs/play/first-half-u frame 336: 124 s inside one paddock against rails it
 * could not see, "Fences at night are invisible walls"): every rail, fence and wall that stops the walk carries a pale
 * cap in the night's scenery, and a gate's gap carries none, so it is dark ground between two posts.
 */
import { describe, expect, it } from 'vitest'
import type { Collider } from '../geom/shapes.ts'
import { signedDistance } from '../geom/shapes.ts'
import { RAIL_CAP } from '../data/look.ts'
import { atTheDoor, cutAt } from '../testing/cut.ts'
import { REFERENCE_PARK_NAMES } from '../testing/referenceParks.ts'
import { buildReferencePark } from '../../../tools/test-door/parks.ts'
import { breachScenery } from './firstPersonView.ts'
import { railCaps } from './railCaps.ts'

const wall = (id: string, ax: number, az: number, bx: number, bz: number, blocksMove = true): Collider => ({ id, shape: { kind: 'wall', a: { x: ax, z: az }, b: { x: bx, z: bz }, thickness: 0.3 }, blocksMove, blocksSight: false })
const along = (cap: { a: { x: number; z: number }; b: { x: number; z: number } }, t: number) => ({ x: cap.a.x + (cap.b.x - cap.a.x) * t, z: cap.a.z + (cap.b.z - cap.a.z) * t })
const capped = (caps: readonly ReturnType<typeof railCaps>[number][], p: { x: number; z: number }) =>
  caps.some((c) => {
    const [dx, dz] = [c.b.x - c.a.x, c.b.z - c.a.z]
    const l2 = dx * dx + dz * dz
    const t = Math.max(0, Math.min(1, ((p.x - c.a.x) * dx + (p.z - c.a.z) * dz) / l2))
    return Math.hypot(p.x - (c.a.x + dx * t), p.z - (c.a.z + dz * t)) < 0.35
  })

describe("the rails' caps", () => {
  it('join a fence cell by cell into one run, stop at a gate on both sides of its gap, and leave what does not stop you', () => {
    const caps = railCaps([
      wall('fence:1:10:11', 0, 0, 8, 0),
      wall('fence:1:11:12', 8, 0, 16, 0),
      // The gate's edge (the level's wallWithGap): a 6 m gap in its middle.
      wall('fence:1:gate:a', 16, 0, 17, 0),
      wall('fence:1:gate:b', 23, 0, 24, 0),
      wall('trunk:4', 3, 3, 3, 3),
      wall('fence:2:0:edge', 0, 5, 8, 5, false),
    ])
    expect(caps).toHaveLength(2)
    expect(caps.map((c) => [Math.min(c.a.x, c.b.x), Math.max(c.a.x, c.b.x)]).sort((p, q) => p[0]! - q[0]!)).toEqual([[0, 17], [23, 24]])
    expect(caps.every((c) => c.y === RAIL_CAP.tops.fence)).toBe(true)
    expect(capped(caps, { x: 20, z: 0 })).toBe(false)
  })

  it('run along a stretch of water only where the bank is dry, on its rail', () => {
    const box = (id: string, x0: number, z0: number, x1: number, z1: number): Collider => ({ id, shape: { kind: 'box', min: { x: x0, z: z0 }, max: { x: x1, z: z1 } }, blocksMove: true, blocksSight: false })
    // Two rows of water, the lower one longer: the line between them is water on both sides but where the lower runs on.
    const caps = railCaps([box('water:0:0', 0, 0, 8, 8), box('water:1:0', 0, 8, 16, 16)])
    expect(capped(caps, { x: 4, z: 8 })).toBe(false)
    expect(capped(caps, { x: 12, z: 8 - 0.25 })).toBe(true)
    expect(capped(caps, { x: 4, z: -0.25 })).toBe(true)
    expect(caps.every((c) => c.y === RAIL_CAP.tops.water)).toBe(true)
  })

  it.each(REFERENCE_PARK_NAMES)('cap every rail, fence and wall that stops the walk at night in %s, and nothing else', (name) => {
    const night = atTheDoor(cutAt(buildReferencePark(name)).act)
    const caps = breachScenery(night.level, night.park).railCaps ?? []
    const rails = night.level.geometry.colliders.filter((c) => c.blocksMove && c.shape.kind === 'wall' && c.id.split(':')[0]! in RAIL_CAP.tops)
    expect(rails.length).toBeGreaterThan(0)
    for (const c of rails) if (c.shape.kind === 'wall') expect(capped(caps, along(c.shape, 0.5)), c.id).toBe(true)
    // Each cap stands on something that stops you.
    for (const cap of caps) {
      const mid = along(cap, 0.5)
      const on = night.level.geometry.colliders.some((c) => c.blocksMove && signedDistance(c.shape, mid).distance < 0.5)
      expect(on, JSON.stringify(cap)).toBe(true)
    }
  }, 120_000)
})
