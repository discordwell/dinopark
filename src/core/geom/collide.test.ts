import { describe, expect, it } from 'vitest'
import { createRng, type Rng } from '../rng.ts'
import { collidersIn, createColliderSet } from './colliders.ts'
import { moveCircle } from './move.ts'
import { lineOfSight, raycast } from './ray.ts'
import { shapeBounds, signedDistance, type Collider, type Shape } from './shapes.ts'
import { add, scale, sub, vec2, length, type Vec2 } from './vec2.ts'

const solid = (id: string, shape: Shape): Collider => ({ id, shape, blocksMove: true, blocksSight: true })
const fence = (id: string, shape: Shape): Collider => ({ id, shape, blocksMove: true, blocksSight: false })
const wall = (a: Vec2, b: Vec2, thickness: number): Shape => ({ kind: 'wall', a, b, thickness })

/** Distance from `p` to the nearest collider that blocks movement, without the grid index. */
const clearance = (colliders: readonly Collider[], p: Vec2): number =>
  Math.min(...colliders.filter((c) => c.blocksMove).map((c) => signedDistance(c.shape, p).distance))

function randomShape(rng: Rng, size: number): Shape {
  const at = (): Vec2 => vec2((rng.next() - 0.5) * size, (rng.next() - 0.5) * size)
  const kind = rng.pick(['wall', 'box', 'circle'] as const)
  if (kind === 'wall') {
    const a = at()
    return wall(a, add(a, vec2((rng.next() - 0.5) * 12, (rng.next() - 0.5) * 12)), 0.02 + rng.next() * 0.4)
  }
  if (kind === 'circle') return { kind, center: at(), radius: 0.05 + rng.next() * 1.5 }
  const min = at()
  return { kind, min, max: add(min, vec2(0.05 + rng.next() * 4, 0.05 + rng.next() * 4)) }
}

function randomScene(rng: Rng, count: number, size = 30): Collider[] {
  return Array.from({ length: count }, (_, k) => {
    const shape = randomShape(rng, size)
    return { id: `c${k}`, shape, blocksMove: rng.next() < 0.8, blocksSight: rng.next() < 0.6 }
  })
}

/** Steps of 1/30 s at up to 12 m/s in any direction. */
const randomStep = (rng: Rng): Vec2 => {
  const a = rng.next() * 2 * Math.PI
  return scale(vec2(Math.cos(a), Math.sin(a)), (rng.next() * 12) / 30)
}

describe('moveCircle', () => {
  const across = createColliderSet([solid('w', wall(vec2(-5, 0), vec2(5, 0), 0.2))])

  it('moves freely where nothing is in the way', () => {
    expect(moveCircle(across, vec2(0, 3), vec2(1, 0.5), 0.3)).toEqual({ position: vec2(1, 3.5), touched: false })
  })

  it('stops a circle walked straight into a wall where it touches the wall', () => {
    const { position, touched } = moveCircle(across, vec2(0, 2), vec2(0, -3), 0.3)
    expect(touched).toBe(true)
    expect(position.x).toBeCloseTo(0, 9)
    // The wall's face is at z = 0.1, and the circle's edge rests on it.
    expect(position.z).toBeCloseTo(0.4, 3)
  })

  it('slides along a wall it meets at an angle, keeping the motion along the wall', () => {
    const { position } = moveCircle(across, vec2(0, 1), vec2(2, -2), 0.3)
    expect(position.x).toBeCloseTo(2, 3)
    expect(position.z).toBeCloseTo(0.4, 3)
  })

  it('is blocked by a fence and not by a collider that only blocks sight', () => {
    const hedge: Collider = { id: 'h', shape: wall(vec2(-5, 0), vec2(5, 0), 0.2), blocksMove: false, blocksSight: true }
    expect(moveCircle(createColliderSet([hedge]), vec2(0, 2), vec2(0, -4), 0.3).position.z).toBeCloseTo(-2, 9)
    const fenced = createColliderSet([fence('f', wall(vec2(-5, 0), vec2(5, 0), 0.05))])
    expect(moveCircle(fenced, vec2(0, 2), vec2(0, -4), 0.3).position.z).toBeGreaterThan(0)
  })

  it('does not squeeze through a gap narrower than the circle', () => {
    const posts = createColliderSet([
      solid('l', { kind: 'box', min: vec2(-3, -0.5), max: vec2(-0.2, 0.5) }),
      solid('r', { kind: 'box', min: vec2(0.2, -0.5), max: vec2(3, 0.5) }),
    ])
    let p = vec2(0, 3)
    for (let k = 0; k < 60; k++) p = moveCircle(posts, p, vec2(0, -0.2), 0.3).position
    expect(p.z).toBeGreaterThan(0.5)
  })

  it('stays inside a closed pen at 12 m/s with steps of 1/30 s, even with paper-thin walls', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const rng = createRng(seed)
      const half = 1 + rng.next() * 4
      const thickness = 0.01 + rng.next() * 0.2
      const corners = [vec2(-half, -half), vec2(half, -half), vec2(half, half), vec2(-half, half)] as const
      const pen = createColliderSet(
        corners.map((a, k) => fence(`side${k}`, wall(a, corners[(k + 1) % 4] ?? a, thickness))),
      )
      const radius = 0.05 + rng.next() * 0.5
      let p = vec2(0, 0)
      for (let step = 0; step < 300; step++) {
        p = moveCircle(pen, p, randomStep(rng), radius).position
        expect(Math.max(Math.abs(p.x), Math.abs(p.z))).toBeLessThan(half)
      }
    }
  })

  it('never leaves a circle overlapping anything that blocks movement, in open and crowded yards', () => {
    for (let seed = 1; seed <= 80; seed++) {
      const rng = createRng(seed)
      const colliders = randomScene(rng, seed % 2 ? 40 : 160)
      const set = createColliderSet(colliders)
      const radius = 0.1 + rng.next() * 0.5
      let p = vec2((rng.next() - 0.5) * 30, (rng.next() - 0.5) * 30)
      if (clearance(colliders, p) < radius) continue
      for (let step = 0; step < 200; step++) {
        p = moveCircle(set, p, randomStep(rng), radius).position
        expect(clearance(colliders, p)).toBeGreaterThanOrEqual(radius)
      }
    }
  })

  it('gives the same result for the same input', () => {
    const run = () => {
      const rng = createRng(99)
      const set = createColliderSet(randomScene(rng, 60))
      let p = vec2(0, 0)
      const trail: Vec2[] = []
      for (let step = 0; step < 300; step++) {
        p = moveCircle(set, p, randomStep(rng), 0.3).position
        trail.push(p)
      }
      return trail
    }
    expect(run()).toEqual(run())
  })
})

describe('raycast', () => {
  const set = createColliderSet([
    solid('far', wall(vec2(-5, -9), vec2(5, -9), 0.2)),
    solid('near', wall(vec2(-5, -5), vec2(5, -5), 0.2)),
    fence('fence', wall(vec2(-5, -2), vec2(5, -2), 0.1)),
    solid('box', { kind: 'box', min: vec2(4, -1), max: vec2(6, 1) }),
    solid('post', { kind: 'circle', center: vec2(0, 8), radius: 0.5 }),
  ])

  it('reports the nearest collider, its distance and the hit point', () => {
    expect(raycast(set, vec2(0, 0), vec2(0, -1), 50)).toEqual({ id: 'fence', distance: 1.95, point: vec2(0, -1.95) })
    expect(raycast(set, vec2(0, 0), vec2(1, 0), 50)?.distance).toBeCloseTo(4, 9)
    expect(raycast(set, vec2(0, 0), vec2(0, 3), 50)?.distance).toBeCloseTo(7.5, 9)
  })

  it('passes colliders the filter lets through, and misses what is beyond maxDist', () => {
    expect(raycast(set, vec2(0, 0), vec2(0, -1), 50, (c) => c.blocksSight)?.id).toBe('near')
    expect(raycast(set, vec2(0, 0), vec2(0, -1), 1.9)).toBeNull()
    expect(raycast(set, vec2(0, 0), vec2(-1, 0), 50)).toBeNull()
  })

  it('hits at distance 0 from inside a collider', () => {
    expect(raycast(set, vec2(5, 0), vec2(1, 0), 50)).toEqual({ id: 'box', distance: 0, point: vec2(5, 0) })
  })

  it('agrees with marching the ray by distance to every collider', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const rng = createRng(seed)
      const colliders = randomScene(rng, 30).map((c) => ({ ...c, blocksMove: true }))
      const set = createColliderSet(colliders)
      for (let k = 0; k < 20; k++) {
        const o = vec2((rng.next() - 0.5) * 30, (rng.next() - 0.5) * 30)
        const d = randomStep(rng)
        if (length(d) === 0 || clearance(colliders, o) < 0.01) continue
        const hit = raycast(set, o, d, 40)
        const marched = marchedDistance(colliders, o, d, 40)
        expect(hit === null).toBe(marched === null)
        if (hit && marched !== null) expect(hit.distance).toBeCloseTo(marched, 4)
      }
    }
  })
})

/** Sphere tracing: steps along the ray by the distance to the nearest collider until it touches one. */
function marchedDistance(colliders: readonly Collider[], o: Vec2, dir: Vec2, maxDist: number): number | null {
  const d = scale(dir, 1 / length(dir))
  for (let t = 0; t <= maxDist; ) {
    const gap = clearance(colliders, add(o, scale(d, t)))
    if (gap < 1e-7) return t
    t += gap
  }
  return null
}

describe('lineOfSight', () => {
  const set = createColliderSet([
    solid('wall', wall(vec2(-5, 0), vec2(5, 0), 0.2)),
    fence('fence', wall(vec2(-5, 10), vec2(5, 10), 0.1)),
  ])

  it('is blocked by a wall, seen through a fence, and clear past the ends', () => {
    expect(lineOfSight(set, vec2(0, -3), vec2(0, 3))).toBe(false)
    expect(lineOfSight(set, vec2(0, 7), vec2(0, 13))).toBe(true)
    expect(lineOfSight(set, vec2(6, -3), vec2(6, 3))).toBe(true)
  })

  it('is symmetric and matches a sight-only raycast over the same segment', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const rng = createRng(seed)
      const set = createColliderSet(randomScene(rng, 30))
      for (let k = 0; k < 30; k++) {
        const a = vec2((rng.next() - 0.5) * 30, (rng.next() - 0.5) * 30)
        const b = vec2((rng.next() - 0.5) * 30, (rng.next() - 0.5) * 30)
        const seen = lineOfSight(set, a, b)
        expect(lineOfSight(set, b, a)).toBe(seen)
        expect(raycast(set, a, sub(b, a), length(sub(b, a)), (c) => c.blocksSight) === null).toBe(seen)
      }
    }
  })
})

describe('collidersIn', () => {
  it('returns every collider whose bounds overlap the area, each once', () => {
    // Others that share a grid cell with the area may come too; callers test each one exactly.
    for (let seed = 1; seed <= 20; seed++) {
      const rng = createRng(seed)
      const colliders = randomScene(rng, 200, 100)
      const set = createColliderSet(colliders, 1 + rng.next() * 6)
      for (let k = 0; k < 50; k++) {
        const min = vec2((rng.next() - 0.5) * 120, (rng.next() - 0.5) * 120)
        const max = add(min, vec2(rng.next() * 10, rng.next() * 10))
        const expected = colliders.filter((c) => {
          const b = shapeBounds(c.shape)
          return b.min.x <= max.x && b.max.x >= min.x && b.min.z <= max.z && b.max.z >= min.z
        })
        const found = collidersIn(set, { min, max })
        expect(found).toEqual(expect.arrayContaining(expected))
        expect(found).toHaveLength(new Set(found).size)
      }
    }
  })
})
