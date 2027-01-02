/**
 * Look round twenty-six, step 1 (stranger U, notes/play/first-half-u frame 336: 124 s inside one paddock against rails it
 * could not see, "Fences at night are invisible walls"): every rail, fence and wall that stops the walk carries a pale
 * cap in the night's scenery, and a gate's gap carries none, so it is dark ground between two posts.
 */
import { describe, expect, it } from 'vitest'
import type { Collider } from '../geom/shapes.ts'
import { signedDistance } from '../geom/shapes.ts'
import { BANK_RAIL, RAIL_CAP } from '../data/look.ts'
import { atTheDoor, cutAt } from '../testing/cut.ts'
import { REFERENCE_PARK_NAMES } from '../testing/referenceParks.ts'
import { buildReferencePark } from '../../../tools/test-door/parks.ts'
import { breachScenery } from './firstPersonView.ts'
import { bankRails, gatePosts, railCaps } from './railCaps.ts'
import type { EntityView } from '../../contract/view.ts'

const wall = (id: string, ax: number, az: number, bx: number, bz: number, blocksMove = true): Collider => ({ id, shape: { kind: 'wall', a: { x: ax, z: az }, b: { x: bx, z: bz }, thickness: 0.3 }, blocksMove, blocksSight: false })
const box = (id: string, x0: number, z0: number, x1: number, z1: number): Collider => ({ id, shape: { kind: 'box', min: { x: x0, z: z0 }, max: { x: x1, z: z1 } }, blocksMove: true, blocksSight: false })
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

  // R213 (the coordinating session's, 2026-12-21; night-step-41 frame 709: open grass on the screen against a ground's fence):
  // a ground's fence and a wire pen's carry their mesh under a cap at their top, an electric pen's its strands, the rest none.
  it("carry a fence's own wire under a cap at its top, and post a ground's gate either side of its gap (R213, R214)", () => {
    const caps = railCaps([
      wall('groundFence:4:10:11', 0, 0, 24, 0),
      wall('fence:1:20:21', 0, 10, 24, 10),
      wall('fence:2:30:31', 0, 20, 24, 20),
      wall('fence:3:40:41', 0, 30, 24, 30),
      wall('glass:5:0', 0, 40, 24, 40),
    ], new Map([[1, 'wire'], [2, 'electric'], [3, 'heavy']] as const))
    const at = (z: number) => caps.find((c) => c.a.z === z)!
    expect([0, 10, 20, 30, 40].map((z) => at(z).wire ?? null)).toEqual(['mesh', 'mesh', 'strands', null, null])
    expect([0, 10].map((z) => at(z).y)).toEqual([RAIL_CAP.tops.groundFence, RAIL_CAP.tops.fence])
    expect(RAIL_CAP.tops.groundFence).toBeGreaterThan(2)
    expect(gatePosts([wall('groundFence:4:gate:11:a', 0, 0, 9, 0), wall('groundFence:4:gate:11:b', 15, 0, 24, 0), wall('groundFence:4:12:13', 24, 0, 48, 0)])).toEqual([{ x: 9, z: 0 }, { x: 15, z: 0 }])
  })

  it('leave water to its bank rail', () => {
    expect(railCaps([box('water:0:0', 0, 0, 8, 8)])).toEqual([])
  })

  it.each(REFERENCE_PARK_NAMES)('cap every rail, fence and wall that stops the walk at night in %s, and nothing else', (name) => {
    const night = atTheDoor(cutAt(buildReferencePark(name)).act)
    const caps = breachScenery(night.level, night.park).railCaps ?? []
    const rails = night.level.geometry.colliders.filter((c) => c.blocksMove && c.shape.kind === 'wall' && c.id.split(':')[0]! in RAIL_CAP.tops)
    expect(rails.length).toBeGreaterThan(0)
    // R214's lit posts are the map's night's: today's night, which the plain address plays, has none.
    expect(breachScenery(night.level, night.park).gatePosts).toEqual([])
    expect(breachScenery(night.level, night.park).entities.some((e) => e.key.startsWith('rail:') && e.variant === undefined)).toBe(true)
    for (const c of rails) if (c.shape.kind === 'wall') expect(capped(caps, along(c.shape, 0.5)), c.id).toBe(true)
    // Each cap stands on something that stops you.
    for (const cap of caps) {
      const mid = along(cap, 0.5)
      const on = night.level.geometry.colliders.some((c) => c.blocksMove && signedDistance(c.shape, mid).distance < 0.5)
      expect(on, JSON.stringify(cap)).toBe(true)
    }
  }, 120_000)
})

// Look round twenty-eight, step 5 (art/night-bodies, docs/art/looks/brochure.md "Look lane · water"): the timber bank rail.
describe("the water's bank rail", () => {
  const out = BANK_RAIL.out
  const bays = (rails: readonly EntityView[]) => rails.filter((e) => e.variant === BANK_RAIL.bay)
  const ends = (rails: readonly EntityView[], variant: number) => rails.filter((e) => e.variant === variant).map((e) => [e.at.x, e.at.z])
  // The run's ends, from its centre, facing and length (yaw atan2(-u.z, u.x): +X of the asset along the run).
  const run = (e: EntityView) => {
    const h = e.length! / 2
    const u = { x: Math.cos(e.facing), z: -Math.sin(e.facing) }
    return [[e.at.x - u.x * h, e.at.z - u.z * h], [e.at.x + u.x * h, e.at.z + u.z * h]].map(([x, z]) => [Math.round(x! * 100) / 100, Math.round(z! * 100) / 100]).sort((p, q) => p[0]! - q[0]! || p[1]! - q[1]!)
  }

  it('rings a pond out on its dry side, the runs carried on to meet at the corners, a turn sleeve on each corner', () => {
    const rails = bankRails([box('water:0:0', 0, 0, 8, 8)])
    expect(rails.every((e) => e.asset === BANK_RAIL.asset)).toBe(true)
    expect(bays(rails).map(run).sort()).toEqual([
      [[-out, -out], [-out, 8 + out]],
      [[-out, -out], [8 + out, -out]],
      [[-out, 8 + out], [8 + out, 8 + out]],
      [[8 + out, -out], [8 + out, 8 + out]],
    ].sort())
    expect(ends(rails, BANK_RAIL.turn).sort()).toEqual([[-out, -out], [-out, 8 + out], [8 + out, -out], [8 + out, 8 + out]].sort())
    expect(ends(rails, BANK_RAIL.end)).toEqual([])
  })

  it('runs only where the bank is dry, cut short at an inside corner, and closes an open end with an end sleeve', () => {
    // Two rows of water, the lower one longer: the line between them is water on both sides but where the lower runs on.
    const rails = bankRails([box('water:0:0', 0, 0, 8, 8), box('water:1:0', 0, 8, 16, 16)])
    const runs = bays(rails).map(run)
    // None between the rows; the upper row's east side stops where the lower row's top begins, both meeting at (8.4, 7.6).
    expect(runs.some(([p, q]) => p![1] === 8 - out && q![1] === 8 - out && p![0]! < 8 + out)).toBe(false)
    expect(runs).toContainEqual([[8 + out, -out], [8 + out, 8 - out]])
    expect(runs).toContainEqual([[8 + out, 8 - out], [16 + out, 8 - out]])
    expect(ends(rails, BANK_RAIL.turn)).toContainEqual([8 + out, 8 - out])
  })

  it('keeps two ponds that touch at a corner each in its own ring', () => {
    const rails = bankRails([box('water:0:0', 0, 0, 4, 4), box('water:1:1', 4, 4, 8, 8)])
    expect(bays(rails).map(run)).toContainEqual([[4 + out, -out], [4 + out, 4 + out]])
    expect(bays(rails).map(run)).toContainEqual([[4 - out, 4 - out], [4 - out, 8 + out]])
    expect(ends(rails, BANK_RAIL.end)).toEqual([])
  })

  it('stands on every bank of the reference parks, out of the water', () => {
    for (const name of REFERENCE_PARK_NAMES) {
      const night = atTheDoor(cutAt(buildReferencePark(name)).act)
      const water = night.level.geometry.colliders.filter((c) => c.blocksMove && c.id.startsWith('water:') && c.shape.kind === 'box')
      const rails = breachScenery(night.level, night.park).entities.filter((e) => e.asset === BANK_RAIL.asset)
      if (water.length === 0) continue
      expect(bays(rails).length, name).toBeGreaterThan(0)
      for (const e of rails) expect(water.some((c) => signedDistance(c.shape, e.at).distance < out - 0.01), `${name} ${e.key}`).toBe(false)
    }
  }, 120_000)
})
