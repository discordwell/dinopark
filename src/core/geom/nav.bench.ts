// Times path-finding on a 200 by 200 cell grid (100 m square at 0.5 m cells, agent radius 0.3 m).
// Usage: pnpm exec vitest bench --run src/core/geom/nav.bench.ts
import { expect, test, type TestContext } from 'vitest'
import { createRng } from '../rng.ts'
import { createColliderSet } from './colliders.ts'
import { buildNavGrid, findPath } from './nav.ts'
import type { Collider, Shape } from './shapes.ts'
import { add, vec2, type Bounds, type Vec2 } from './vec2.ts'

const bounds: Bounds = { min: vec2(0, 0), max: vec2(100, 100) }
const CELL = 0.5
const AGENT = 0.3
const solid = (id: string, shape: Shape): Collider => ({ id, shape, blocksMove: true, blocksSight: true })

/** 300 boxes, posts and walls from a fixed seed. */
function clutter(): Collider[] {
  const rng = createRng(2026)
  const at = (): Vec2 => vec2(rng.next() * 100, rng.next() * 100)
  return Array.from({ length: 300 }, (_, k) => {
    const a = at()
    if (k % 3 === 0) return solid(`b${k}`, { kind: 'box', min: a, max: add(a, vec2(0.5 + rng.next() * 4, 0.5 + rng.next() * 4)) })
    if (k % 3 === 1) return solid(`c${k}`, { kind: 'circle', center: a, radius: 0.2 + rng.next() * 1.5 })
    return solid(`w${k}`, { kind: 'wall', a, b: add(a, vec2((rng.next() - 0.5) * 16, (rng.next() - 0.5) * 16)), thickness: 0.2 })
  })
}

/** Nine walls across the field, each open at alternate ends, so the only route snakes 1 km; and a closed pen. */
function serpentine(): Collider[] {
  const walls = Array.from({ length: 9 }, (_, k) => {
    const z = 10 * (k + 1)
    return solid(`s${k}`, { kind: 'wall', a: vec2(k % 2 ? 4 : 0, z), b: vec2(k % 2 ? 100 : 96, z), thickness: 0.3 })
  })
  const corners = [vec2(80, 2), vec2(90, 2), vec2(90, 8), vec2(80, 8)]
  const pen = corners.map((a, k) => solid(`p${k}`, { kind: 'wall', a, b: corners[(k + 1) % 4] ?? a, thickness: 0.3 }))
  return [...walls, ...pen]
}

type Bench = TestContext['bench']

/** Times `fn` and prints its median and range per call in milliseconds. */
async function time(bench: Bench, name: string, fn: () => void): Promise<void> {
  const { latency } = await bench(name, fn).run()
  const ms = (x: number | undefined) => (x ?? NaN).toFixed(3)
  console.log(`${name}: median ${ms(latency.p50)} ms, range ${ms(latency.min)} to ${ms(latency.max)} ms, ${latency.samplesCount} runs`)
}

test('findPath and buildNavGrid on 200 x 200 cells', { timeout: 120_000 }, async ({ bench }) => {
  const open = buildNavGrid(createColliderSet([]), bounds, CELL, AGENT)
  const cluttered = buildNavGrid(createColliderSet(clutter()), bounds, CELL, AGENT)
  const snake = buildNavGrid(createColliderSet(serpentine()), bounds, CELL, AGENT)

  const rng = createRng(7)
  const pairs = Array.from({ length: 200 }, () => [vec2(rng.next() * 100, rng.next() * 100), vec2(rng.next() * 100, rng.next() * 100)] as const)
    .filter(([a, b]) => findPath(cluttered, a, b) !== null)
    .slice(0, 50)

  // Every timed query must do the work: a path that exists, of the expected shape.
  expect(open.cols * open.rows).toBe(40_000)
  expect(findPath(open, vec2(1, 1), vec2(99, 99))).toHaveLength(2)
  expect(pairs).toHaveLength(50)
  expect(findPath(snake, vec2(50, 5), vec2(50, 95))?.length).toBeGreaterThan(9)
  expect(findPath(snake, vec2(50, 5), vec2(85, 5))).toBeNull()

  await time(bench, 'findPath, open ground, corner to corner', () => {
    findPath(open, vec2(1, 1), vec2(99, 99))
  })
  let next = 0
  await time(bench, 'findPath, 300 obstacles, 50 reachable random pairs in turn', () => {
    const [a, b] = pairs[next++ % pairs.length]!
    findPath(cluttered, a, b)
  })
  await time(bench, 'findPath, serpentine, a 1 km route through nine walls', () => {
    findPath(snake, vec2(50, 5), vec2(50, 95))
  })
  await time(bench, 'findPath, no route: into a closed pen', () => {
    findPath(snake, vec2(50, 5), vec2(85, 5))
  })
  await time(bench, 'buildNavGrid, 300 obstacles', () => {
    buildNavGrid(createColliderSet(clutter()), bounds, CELL, AGENT)
  })
})
