/** The way over an area's ground for whoever is no guest: by its walks, its keepers' lanes and what lies free, round every pen and house and water. Metres of the area. */
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { H, KIND, N, W, cellOf, isPath, xOf, yOf, type FbPark } from '../frontback/park.ts'
import type { Vec2 } from '../geom/vec2.ts'

type Ground = Pick<FbPark, 'kind' | 'terrain'>
const cellAt = (p: Vec2): number => cellOf(Math.floor(p.x / M), Math.floor(p.z / M))
const mid = (c: number): Vec2 => ({ x: (xOf(c) + 0.5) * M, z: (yOf(c) + 0.5) * M })
const open = (site: Ground, c: number): boolean => { const k = site.kind[c]!; return (k === KIND.free || k === KIND.lane || isPath(k)) && site.terrain[c] !== 'water' && site.terrain[c] !== 'ridge' }
/** From which square each is come to, from `a` on, -1 where nobody comes; till `b`, which itself may be a door. */
function spread(site: Ground, a: number, b: number): Int32Array {
  const came = new Int32Array(N).fill(-1), queue = [a]
  came[a] = a
  for (let i = 0; i < queue.length && (b < 0 || came[b]! < 0); i++) {
    const c = queue[i]!, x = xOf(c), y = yOf(c)
    for (const [u, v] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as const) {
      const n = u < 0 || v < 0 || u >= W || v >= H ? -1 : v * W + u
      if (n >= 0 && came[n]! < 0 && (n === b || open(site, n))) { came[n] = c; queue.push(n) }
    }
  }
  return came
}
const back = (came: Int32Array, a: number, b: number): number[] => { const cells: number[] = []; for (let c = b; c !== a; c = came[c]!) cells.push(c); return cells.reverse() }

/** From one place to another, by the middles of the squares between; null where there is none. */
export function wayOnFoot(site: Ground, from: Vec2, to: Vec2): readonly Vec2[] | null {
  const a = cellAt(from), b = cellAt(to)
  if (a < 0 || b < 0) return null
  if (a === b) return [to]
  const came = spread(site, a, b)
  return came[b]! < 0 ? null : [...back(came, a, b).slice(0, -1).map(mid), to]
}
/** Off the area altogether, by the square of its edge that is nearest to a place outside it; null where it is shut in. */
export function wayOut(site: Ground, from: Vec2, toward: Vec2): readonly Vec2[] | null {
  const a = cellAt(from)
  if (a < 0) return null
  const came = spread(site, a, -1), far = (c: number): number => { const p = mid(c); return (p.x - toward.x) ** 2 + (p.z - toward.z) ** 2 }
  let best = -1
  for (let c = 0; c < N; c++) if (came[c]! >= 0 && (xOf(c) === 0 || yOf(c) === 0 || xOf(c) === W - 1 || yOf(c) === H - 1) && (best < 0 || far(c) < far(best))) best = c
  if (best < 0) return null
  // And a step past the edge before he turns: along it stands a house as often as not.
  const p = mid(best), out = [...(xOf(best) === 0 ? [{ x: p.x - M, z: p.z }] : []), ...(xOf(best) === W - 1 ? [{ x: p.x + M, z: p.z }] : []), ...(yOf(best) === 0 ? [{ x: p.x, z: p.z - M }] : []), ...(yOf(best) === H - 1 ? [{ x: p.x, z: p.z + M }] : [])]
  const off = (q: Vec2): number => (q.x - toward.x) ** 2 + (q.z - toward.z) ** 2
  return [...back(came, a, best).map(mid), out.reduce((q, r) => (off(r) < off(q) ? r : q))]
}
