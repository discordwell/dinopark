/**
 * Going round what stands on the site: an animal out, a truck or men on foot go from cell to cell round pens,
 * buildings and staked plots (park.ts isSolid), never through a fence. A pen's own animal may go back into its pen.
 * The step is toward the neighbouring cell nearest the goal by a breadth-first field over the site's cells, kept per
 * park and goal (pure: the same park and goal always give the same field).
 */
import { FB_SITE } from '../data/frontBack.ts'
import { H, W, isSolid, type FbPark } from '../frontback/park.ts'
import * as exact from '../geom/exactMath.ts'

export interface Spot {
  readonly x: number
  readonly y: number
}

const M = FB_SITE.cellPaperMetres
const UNREACHED = 0x7fffffff
const cellAt = (s: Spot): number => {
  const x = Math.min(W - 1, Math.max(0, Math.floor(s.x / M)))
  const y = Math.min(H - 1, Math.max(0, Math.floor(s.y / M)))
  return y * W + x
}
const middle = (c: number): Spot => ({ x: ((c % W) + 0.5) * M, y: (Math.floor(c / W) + 0.5) * M })
const dist = (a: Spot, b: Spot): number => exact.hypot2(a.x - b.x, a.y - b.y)
const toward = (a: Spot, b: Spot, m: number): Spot => {
  const d = dist(a, b)
  if (d <= m || d === 0) return { ...b }
  return { x: a.x + ((b.x - a.x) / d) * m, y: a.y + ((b.y - a.y) / d) * m }
}

const fields = new WeakMap<FbPark, Map<string, Int32Array>>()

/** Whether `c` can be stood on by one who may enter pen `own` (-1: no pen). */
const open = (park: FbPark, c: number, own: number): boolean => !isSolid(park.kind[c]!) || (own >= 0 && park.owner[c] === own)

/** Steps (8-way, no corner cut) from each cell to `goal`, through open cells. */
function fieldTo(park: FbPark, goal: number, own: number): Int32Array {
  let byPark = fields.get(park)
  if (!byPark) fields.set(park, (byPark = new Map()))
  const key = `${goal}:${own}`
  const known = byPark.get(key)
  if (known) return known
  const f = new Int32Array(W * H).fill(UNREACHED)
  f[goal] = 0
  const queue = [goal]
  for (let i = 0; i < queue.length; i++) {
    const c = queue[i]!
    for (const n of neighbours(park, c, own)) {
      if (f[n] !== UNREACHED) continue
      f[n] = f[c]! + 1
      queue.push(n)
    }
  }
  byPark.set(key, f)
  return f
}

function neighbours(park: FbPark, c: number, own: number): number[] {
  const x = c % W, y = Math.floor(c / W), out: number[] = []
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if ((dx === 0 && dy === 0) || x + dx < 0 || y + dy < 0 || x + dx >= W || y + dy >= H) continue
      const n = (y + dy) * W + x + dx
      if (!open(park, n, own)) continue
      if (dx !== 0 && dy !== 0 && (!open(park, y * W + x + dx, own) || !open(park, (y + dy) * W + x, own))) continue
      out.push(n)
    }
  }
  return out
}

/** `metres` from `from` toward `to`, going round what stands; straight when already a cell away or no way round is known. */
export function stepOver(park: FbPark, from: Spot, to: Spot, metres: number, own = -1): Spot {
  const a = cellAt(from), b = cellAt(to)
  const ax = a % W, ay = Math.floor(a / W), bx = b % W, by = Math.floor(b / W)
  if (Math.max(Math.abs(ax - bx), Math.abs(ay - by)) <= 1) return toward(from, to, metres)
  const f = fieldTo(park, b, own)
  if (f[a] === UNREACHED) return toward(from, to, metres)
  let next = a
  for (const n of neighbours(park, a, own)) if (f[n]! < f[next]!) next = n
  return next === a ? toward(from, to, metres) : toward(from, middle(next), metres)
}

/** `metres` along the ground from `from` toward `to`: stepOver again and again, until walked or there. */
export function walkOver(park: FbPark, from: Spot, to: Spot, metres: number, own = -1): Spot {
  let at = from
  let left = metres
  for (let i = 0; i < 4 * (W + H) && left > 1e-9; i++) {
    const next = stepOver(park, at, to, left, own)
    const d = dist(at, next)
    if (d < 1e-9) break
    left -= d
    at = next
  }
  return at
}

/** The way from `from` to `to` round what stands, as the points it turns at (both ends among them). */
export function routeOver(park: FbPark, from: Spot, to: Spot, own = -1): Spot[] {
  const out = [from]
  let at = from
  for (let i = 0; i < 4 * (W + H) && dist(at, to) > 1e-6; i++) {
    const next = stepOver(park, at, to, Infinity, own)
    if (dist(at, next) < 1e-9) break
    out.push(next)
    at = next
  }
  if (dist(at, to) > 1e-6) out.push(to)
  return out
}

/** The point `share` (0 to 1) of the way along a route. */
export function alongRoute(route: readonly Spot[], share: number): Spot {
  let total = 0
  for (let i = 1; i < route.length; i++) total += dist(route[i - 1]!, route[i]!)
  let left = Math.max(0, Math.min(1, share)) * total
  for (let i = 1; i < route.length; i++) {
    const d = dist(route[i - 1]!, route[i]!)
    if (left <= d) return toward(route[i - 1]!, route[i]!, left)
    left -= d
  }
  return route[route.length - 1]!
}
