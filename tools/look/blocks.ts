// Usage: node tools/look/blocks.ts [out dir] [--parks compact,exposed,sprawling]
// Round eleven, R126 (c): where the walker can stand against something that stops it and nothing is drawn
// there (BLOCKS in src/core/data/look.ts says how). Each reference park at the door (outside.ts), its colliders
// from the level, the drawn scenery from the built page (window.__fpRay, src/game/fp/fpScreen.ts). Prints per
// park the stand points, how many found nothing drawn within reach, and those by collider kind (the id up to
// its last ':'), and writes blocks-<park>.json in the out dir (default .audit/blocks) with every miss.
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Collider } from '../../src/core/geom/shapes.ts'
import { signedDistance, shapeBounds } from '../../src/core/geom/shapes.ts'
import { BLOCKS } from '../../src/core/data/look.ts'
import { PLAYER } from '../../src/core/data/breach.ts'
import { cellOf } from '../../src/core/geom/grid.ts'
import { levelNav } from '../../src/level/geometry.ts'
import { driveBuild, root } from '../drive.ts'
import { outside } from './outside.ts'

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? null) : null
}
const outDir = join(root, args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--')) ?? join('.audit', 'blocks'))
const parks = flag('--parks')?.split(',') ?? ['compact', 'exposed', 'sprawling']
const R = PLAYER.radius

interface Stand { readonly x: number; readonly z: number; readonly dx: number; readonly dz: number; readonly id: string }

/** Points along a collider's outline every BLOCKS.stepMetres, pushed out by the walker's radius, facing it. */
function standsOf(c: Collider): Stand[] {
  const s = c.shape
  const outline: { x: number; z: number }[] = []
  const along = (a: { x: number; z: number }, b: { x: number; z: number }) => {
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / BLOCKS.stepMetres))
    for (let i = 0; i <= n; i++) outline.push({ x: a.x + ((b.x - a.x) * i) / n, z: a.z + ((b.z - a.z) * i) / n })
  }
  if (s.kind === 'circle') {
    const n = Math.max(6, Math.ceil((2 * Math.PI * s.radius) / BLOCKS.stepMetres))
    for (let i = 0; i < n; i++) outline.push({ x: s.center.x + s.radius * Math.cos((2 * Math.PI * i) / n), z: s.center.z + s.radius * Math.sin((2 * Math.PI * i) / n) })
  } else if (s.kind === 'box') {
    const { min, max } = s
    along(min, { x: max.x, z: min.z })
    along({ x: max.x, z: min.z }, max)
    along(max, { x: min.x, z: max.z })
    along({ x: min.x, z: max.z }, min)
  } else {
    // Both faces of a wall: its line, a hair either side so the normal picks the face.
    const l = Math.hypot(s.b.x - s.a.x, s.b.z - s.a.z) || 1
    const [nx, nz] = [-(s.b.z - s.a.z) / l, (s.b.x - s.a.x) / l]
    for (const side of [1, -1]) {
      const off = (p: { x: number; z: number }) => ({ x: p.x + side * nx * 0.01, z: p.z + side * nz * 0.01 })
      along(off(s.a), off(s.b))
    }
  }
  return outline.map((p) => {
    const { distance, normal } = signedDistance(s, p)
    const out = R + 0.02 - distance
    return { x: p.x + normal.x * out, z: p.z + normal.z * out, dx: -normal.x, dz: -normal.z, id: c.id }
  })
}

await mkdir(outDir, { recursive: true })
const states = new Map(await Promise.all(parks.map(async (name) => [name, await outside(name)] as const)))
await driveBuild(3600, async (page, url) => {
  const served = join(root, 'dist', 'look-states')
  await mkdir(served, { recursive: true })
  for (const [name, act] of states) {
    // Water is not asked: it stops a walk where a water tile is drawn on its cell (src/core/view/dressing.ts), seen as water, not met by a ray.
    const colliders = act.level.geometry.colliders.filter((c) => c.blocksMove && !c.id.startsWith('water:'))
    const boxes = colliders.map((c) => shapeBounds(c.shape))
    const { bounds } = act.level.geometry
    // Only where a walker from the door gets to: the nav cell a cell and a half out from the stand point
    // (the nav grid blocks every cell the walker could touch something from) shares the door's region.
    const nav = levelNav(act.level)
    const regionAt = (x: number, z: number): number => {
      const { i, j } = cellOf(nav, { x, z })
      return i < 0 || j < 0 || i >= nav.cols || j >= nav.rows ? -1 : nav.region[j * nav.cols + i]!
    }
    const home = regionAt(act.breach.player.at.x, act.breach.player.at.z)
    const out = 1.5 * nav.cellSize
    // Only where the rules let the walker stand: clear of every collider by its radius, inside the site.
    const stands = colliders.flatMap(standsOf).filter((p) => regionAt(p.x - p.dx * out, p.z - p.dz * out) === home &&
      p.x >= bounds.min.x + R && p.x <= bounds.max.x - R && p.z >= bounds.min.z + R && p.z <= bounds.max.z - R &&
      colliders.every((c, i) => {
        const b = boxes[i]!
        if (p.x < b.min.x - R || p.x > b.max.x + R || p.z < b.min.z - R || p.z > b.max.z + R) return true
        return signedDistance(c.shape, p).distance >= R - 1e-3
      }))
    await writeFile(join(served, `blocks-${name}.json`), JSON.stringify(act))
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/blocks-${name}.json`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    await page.evaluate(() => window.__dino!.step(0))
    const reach = R + 0.02 + BLOCKS.reachMetres
    const near: number[] = []
    const drew: (string | null)[] = []
    for (let i = 0; i < stands.length; i += 1500) {
      const rays = stands.slice(i, i + 1500).flatMap((p) => BLOCKS.heights.map((y) => [p.x, y, p.z, p.dx, 0, p.dz]))
      const hits = await page.evaluate(([r, far]) => (window as unknown as { __fpRay: (r: unknown, f: number) => ([number, string] | null)[] }).__fpRay(r, far), [rays, reach + 3] as const)
      for (let k = 0; k < hits.length; k += BLOCKS.heights.length) {
        const row = hits.slice(k, k + BLOCKS.heights.length).filter((h): h is [number, string] => h !== null).sort((a, b) => a[0] - b[0])
        near.push(row[0]?.[0] ?? Infinity)
        drew.push(row[0]?.[1] ?? null)
      }
    }
    const misses = stands.flatMap((p, i) => (near[i]! <= reach ? [] : [{ ...p, nearest: Number.isFinite(near[i]!) ? Number(near[i]!.toFixed(2)) : null, drew: drew[i] }]))
    const byKind = new Map<string, number>()
    for (const m of misses) {
      const kind = m.id.replace(/:[^:]*$/, '')
      byKind.set(kind, (byKind.get(kind) ?? 0) + 1)
    }
    console.log(`${name}: ${stands.length} stand points against ${colliders.length} colliders; ${misses.length} with nothing drawn within ${reach.toFixed(2)} m (${((100 * misses.length) / Math.max(1, stands.length)).toFixed(1)}%)`)
    for (const [kind, n] of [...byKind].sort((a, b) => b[1] - a[1])) console.log(`  ${kind}  ${n}`)
    await writeFile(join(outDir, `blocks-${name}.json`), JSON.stringify(misses, null, 1))
  }
})
