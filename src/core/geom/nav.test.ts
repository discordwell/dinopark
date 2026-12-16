import { describe, expect, it } from 'vitest'
import { createRng, type Rng } from '../rng.ts'
import { createColliderSet } from './colliders.ts'
import { cellOf } from './grid.ts'
import { buildNavGrid, findPath, type NavGrid } from './nav.ts'
import { signedDistance, type Collider, type Shape } from './shapes.ts'
import { add, distance, lerp, vec2, type Bounds, type Vec2 } from './vec2.ts'

const solid = (id: string, shape: Shape): Collider => ({ id, shape, blocksMove: true, blocksSight: true })
const wall = (a: Vec2, b: Vec2): Shape => ({ kind: 'wall', a, b, thickness: 0.2 })
const yard: Bounds = { min: vec2(-10, -10), max: vec2(10, 10) }
const AGENT = 0.3

const isWalkable = (grid: NavGrid, p: Vec2): boolean => {
  const { i, j } = cellOf(grid, p)
  return i >= 0 && j >= 0 && i < grid.cols && j < grid.rows && grid.blocked[j * grid.cols + i] === 0
}

/** Points every 5 cm along the path, a fifth of the smallest cell used here. */
function* along(path: readonly Vec2[]): Generator<Vec2> {
  for (let k = 1; k < path.length; k++) {
    const a = path[k - 1]!
    const b = path[k]!
    const n = Math.ceil(distance(a, b) / 0.05)
    for (let s = 0; s <= n; s++) yield lerp(a, b, s / n)
  }
}

/** The smallest distance from any of the points to any of the colliders. */
const clearance = (colliders: readonly Collider[], points: readonly Vec2[]): number =>
  Math.min(...points.flatMap((p) => colliders.map((c) => signedDistance(c.shape, p).distance)))

const pathLength = (path: readonly Vec2[]): number =>
  path.slice(1).reduce((sum, p, k) => sum + distance(path[k]!, p), 0)

describe('findPath', () => {
  it('goes straight across open ground', () => {
    const grid = buildNavGrid(createColliderSet([]), yard, 0.5, AGENT)
    expect(findPath(grid, vec2(-8, -7), vec2(6, 9))).toEqual([vec2(-8, -7), vec2(6, 9)])
  })

  it('goes round a wall through its gap, clear of the wall for the agent', () => {
    const colliders = [solid('l', wall(vec2(-10, 0), vec2(4, 0))), solid('r', wall(vec2(6, 0), vec2(10, 0)))]
    const grid = buildNavGrid(createColliderSet(colliders), yard, 0.5, AGENT)
    const path = findPath(grid, vec2(0, -5), vec2(0, 5))
    expect(path).not.toBeNull()
    expect(path?.[0]).toEqual(vec2(0, -5))
    expect(path?.at(-1)).toEqual(vec2(0, 5))
    // Straight through would be 10 m; the detour through the gap at x = 4..6 is longer but not wildly so.
    expect(pathLength(path ?? [])).toBeGreaterThan(2 * Math.hypot(4.4, 5))
    expect(pathLength(path ?? [])).toBeLessThan(2 * Math.hypot(5, 5) + 1)
    expect(path?.length).toBeLessThanOrEqual(4)
    expect(clearance(colliders, [...along(path ?? [])])).toBeGreaterThanOrEqual(AGENT)
  })

  it('finds nothing into a closed pen, or from outside the grid', () => {
    const corners = [vec2(-3, -3), vec2(3, -3), vec2(3, 3), vec2(-3, 3)]
    const pen = createColliderSet(corners.map((a, k) => solid(`s${k}`, wall(a, corners[(k + 1) % 4] ?? a))))
    const grid = buildNavGrid(pen, yard, 0.5, AGENT)
    expect(findPath(grid, vec2(-8, -8), vec2(0, 0))).toBeNull()
    expect(findPath(grid, vec2(-8, -8), vec2(8, 8))).not.toBeNull()
    expect(findPath(grid, vec2(-12, 0), vec2(8, 8))).toBeNull()
  })

  it('never cuts between two blocked cells that meet at a corner', () => {
    // A speck in a cell's centre blocks that cell alone, at cell size 1 and no agent radius.
    const speck = (x: number, z: number): Collider => solid(`${x},${z}`, { kind: 'circle', center: vec2(x, z), radius: 0.01 })
    const grid = buildNavGrid(createColliderSet([speck(0.5, 0.5), speck(1.5, 1.5)]), yard, 1, 0)
    const path = findPath(grid, vec2(0.5, 1.5), vec2(1.5, 0.5))
    expect(path).not.toBeNull()
    expect(pathLength(path ?? [])).toBeGreaterThan(2)
  })

  it('ends at the nearest reachable cell when the goal is too close to a wall', () => {
    const grid = buildNavGrid(createColliderSet([solid('w', wall(vec2(-10, 0), vec2(10, 0)))]), yard, 0.5, AGENT)
    const goal = vec2(2, -0.35)
    expect(isWalkable(grid, goal)).toBe(false)
    const end = findPath(grid, vec2(2, -6), goal)?.at(-1)
    expect(end && isWalkable(grid, end)).toBe(true)
    expect(end && end.z < 0 && distance(end, goal) < 1.5).toBe(true)
  })

  it('keeps every random path in walkable cells and clear of colliders for the agent', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const rng = createRng(seed)
      const colliders = randomYard(rng)
      const grid = buildNavGrid(createColliderSet(colliders), yard, 0.25 + rng.next() * 0.75, AGENT)
      for (let k = 0; k < 10; k++) {
        const from = randomPoint(rng)
        const to = randomPoint(rng)
        const path = findPath(grid, from, to)
        if (!path || !isWalkable(grid, from) || !isWalkable(grid, to)) continue
        expect(path[0]).toEqual(from)
        expect(path.at(-1)).toEqual(to)
        const points = [...along(path)]
        expect(points.every((p) => isWalkable(grid, p))).toBe(true)
        expect(clearance(colliders, points)).toBeGreaterThanOrEqual(AGENT)
      }
    }
  })

  it('gives the same path for the same input', () => {
    const run = () => {
      const rng = createRng(7)
      const grid = buildNavGrid(createColliderSet(randomYard(rng)), yard, 0.5, AGENT)
      return Array.from({ length: 20 }, () => findPath(grid, randomPoint(rng), randomPoint(rng)))
    }
    expect(run()).toEqual(run())
  })
})

const randomPoint = (rng: Rng): Vec2 => vec2((rng.next() - 0.5) * 19.9, (rng.next() - 0.5) * 19.9)

function randomYard(rng: Rng): Collider[] {
  return Array.from({ length: 25 }, (_, k) => {
    const a = randomPoint(rng)
    const shape: Shape =
      k % 3 === 0
        ? { kind: 'box', min: a, max: add(a, vec2(0.2 + rng.next() * 3, 0.2 + rng.next() * 3)) }
        : k % 3 === 1
          ? { kind: 'circle', center: a, radius: 0.1 + rng.next() }
          : wall(a, add(a, vec2((rng.next() - 0.5) * 10, (rng.next() - 0.5) * 10)))
    return solid(`c${k}`, shape)
  })
}
