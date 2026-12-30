/** The edge of an area for one who walks in it (R444): posts and two ropes round his land, a metre inside its line. From above that line is drawn on the ground; he would come to its end and see nothing that held him. */
import type { Mesh } from 'three'
import { byFields } from '../../gfx/form/bySize.ts'
import { Cut, lookStock } from '../../assets/looks/brochure/index.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { BLOCK, SQUARE_CELLS } from '../../core/data/squares.ts'

const IN = 1, EVERY = 6, HIGH = 1.15
const POST = '#a8743f', CAP = '#f6ead0', ROPE = '#e9d3a0'

const SIDE = SQUARE_CELLS * M, ALL = Array.from({ length: BLOCK.w * BLOCK.h }, (_, k) => k)
/** Round squares of a block, by their numbers in it: each side that has none of them beyond, so much inside it, from corner to corner. */
export function ropeRuns(squares: readonly number[]): readonly (readonly [ax: number, az: number, bx: number, bz: number])[] {
  const his = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < BLOCK.w && z < BLOCK.h && squares.includes(z * BLOCK.w + x)
  return squares.flatMap((k) => {
    const x = k % BLOCK.w, z = Math.floor(k / BLOCK.w)
    return ([[0, -1], [1, 0], [0, 1], [-1, 0]] as const).filter(([ox, oz]) => !his(x + ox, z + oz)).map(([ox, oz]) => {
      // Along it, with the outside on his left; at an end it stops short of the next side, or goes on to it round a square that is not his.
      const [ux, uz] = [-oz, ox], mx = (x + 0.5) * SIDE + ox * (SIDE / 2 - IN), mz = (z + 0.5) * SIDE + oz * (SIDE / 2 - IN)
      const end = (s: 1 | -1): number => SIDE / 2 + (!his(x + ux * s, z + uz * s) ? -IN : his(x + ux * s + ox, z + uz * s + oz) ? IN : 0)
      const [a, b] = [end(-1), end(1)]
      return [mx - ux * a, mz - uz * a, mx + ux * b, mz + uz * b] as const
    })
  })
}

/** Metres from the middle of an arch to its posts (looks/brochure/areas/isle.ts `zoneArches`), where the rope ends. */
const POSTS = 11
type Run = ReturnType<typeof ropeRuns>[number]
/** What is left of a rope with the arches of its own line cut out of it. */
export const openAt = (run: Run, arches: readonly { readonly x: number; readonly z: number }[]): readonly Run[] => arches.reduce<readonly Run[]>((all, g) => all.flatMap((r) => {
  const [ax, az, bx, bz] = r, long = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / long, uz = (bz - az) / long, s = (g.x - ax) * ux + (g.z - az) * uz, off = Math.abs((g.x - ax) * uz - (g.z - az) * ux)
  if (off > IN + 0.5 || s < -POSTS || s > long + POSTS) return [r]
  const from = s - POSTS, to = s + POSTS
  return [...(from > 0 ? [[ax, az, ax + ux * from, az + uz * from] as const] : []), ...(to < long ? [[ax + ux * to, az + uz * to, bx, bz] as const] : [])]
}), [run])

/**
 * `up`: metres the ground is raised at a place; `free`: nothing stands there already that would hold him; `squares`: those of the site that are his (FbPark.squares), all of them where it does not say;
 * `arches`: the middles of those he can go through into the next zone, in the site's metres.
 */
export function siteRope(up: (x: number, z: number) => number, free: (x: number, z: number) => boolean, squares: readonly number[] = ALL, arches: readonly { readonly x: number; readonly z: number }[] = []): Mesh {
  const m = new Cut(lookStock('builder'))
  const side = (ax: number, az: number, bx: number, bz: number): void => {
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / EVERY)), at = (k: number): readonly [number, number, number] => { const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n; return [x, up(x, z), z] }
    for (let k = 0; k <= n; k++) {
      const [x, y, z] = at(k)
      if (!free(x, z)) continue
      m.box(POST, x, y + HIGH / 2 - 0.3, z, 0.2, HIGH + 0.6, 0.2)
      m.box(CAP, x, y + HIGH + 0.05, z, 0.26, 0.1, 0.26)
      if (k === n) continue
      const [p, q, r] = at(k + 1)
      if (free(p, r)) for (const h of [0.55, 0.98]) { const mx = (x + p) / 2, mz = (z + r) / 2, my = Math.max((y + q) / 2, up(mx, mz)) + h - 0.09; m.beam(ROPE, [x, y + h, z], [mx, my, mz], 0.06); m.beam(ROPE, [mx, my, mz], [p, q + h, r], 0.06) }
    }
  }
  for (const run of ropeRuns(squares)) for (const r of openAt(run, arches)) side(...r)
  const mesh = m.finish(false)
  mesh.name = 'the rope'
  byFields(mesh, 40)
  return mesh
}
