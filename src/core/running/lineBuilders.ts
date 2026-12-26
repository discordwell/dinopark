/**
 * Scripted players who lay gondolas (11 section 2, R288), so that a line's worth can be measured: a good one, who tries
 * where it could go, reads the ride and moves its towers until it is no better for it, as a player does after a test; and
 * a careless one, who joins two stations by the first towers that will do and never looks. Both use the hand's own
 * functions, so neither sees more than a person holding a tower would.
 */
import { LINE } from '../data/gondola.ts'
import { act, type Action } from '../frontback/actions.ts'
import { asDrawn, postAt, readLine } from '../frontback/line.ts'
import { doorPathM, lineFault, linePrice, postFault, stationSpots } from '../frontback/lineAct.ts'
import { towersToward } from '../frontback/lineWay.ts'
import { H, W, cellOf, xOf, yOf, type FbPark, type LinePost } from '../frontback/park.ts'
import type { Rng } from '../rng.ts'
import { drawsOf } from './sights.ts'

export type LineBuilder = 'good' | 'careless'

const priceOf = (park: FbPark, posts: readonly LinePost[], ring = false): number => linePrice(park, posts, ring, null).priceM + posts.reduce((n, p) => n + doorPathM(park, p), 0)
const far = (a: LinePost, b: LinePost): number => { const p = postAt(a), q = postAt(b); return Math.sqrt((p.x - q.x) * (p.x - q.x) + (p.y - q.y) * (p.y - q.y)) }
/** Guests a day for each $M below which he keeps his money. */
const WORTH = 6
const lay = (posts: readonly LinePost[], ring = false): Action => ({ type: 'line', do: 'lay', id: null, posts, ring, set: { open: true } })

/** Stations worth trying: near a path, spread about the park. */
function stations(park: FbPark, rng: Rng, n: number): LinePost[] {
  const near = stationSpots(park).filter((s) => s.wayM <= 0.4)
  const out: LinePost[] = []
  for (let i = 0; i < n * 6 && out.length < n && near.length; i++) {
    const s = near[rng.int(near.length)]!.post
    if (out.every((q) => far(q, s) >= 3)) out.push(s)
  }
  return out
}

/** Rounds over a herd's range on the island, from a station, high over the middle of it and home: what a player tries there first. */
function* overHerds(park: FbPark, rng: Rng, at: readonly LinePost[]): Generator<readonly LinePost[]> {
  for (const g of park.about?.herds ?? []) {
    const own = new Set(g.cells), outside = Array.from({ length: W * H }, (_, c) => c).filter((c) => !own.has(c) && [-2, -1, 0, 1, 2].some((d) => own.has(cellOf(xOf(c) + d, yOf(c))) || own.has(cellOf(xOf(c), yOf(c) + d))) && !postFault(park, { what: 'mast', cell: c, high: true }))
    for (let k = 0; k < 60 && at.length && outside.length > 2; k++) {
      const s = at[rng.int(at.length)]!, masts: LinePost[] = Array.from({ length: 1 + rng.int(3) }, () => ({ what: 'mast', cell: outside[rng.int(outside.length)]!, high: true })), posts: LinePost[] = [s]
      for (const m of [...masts, s]) {
        const way = towersToward(park, posts.at(-1)!, m, true, -1, posts)
        if (!way) break
        posts.push(...way, ...(m === s ? [] : [m]))
        if (m === s && posts.length >= 3 && !lineFault(park, posts, true)) yield posts
      }
    }
  }
}

/** The line a player who tries things ends with: as many guests a dollar as he can find, for no more than `mostM`; null where it brings less than `least` guests a day for each $M. */
export function goodLine(park: FbPark, rng: Rng, mostM: number, least = WORTH): Action | null {
  const at = stations(park, rng, 14)
  let best: { posts: readonly LinePost[]; worth: number; ring?: true } | null = null
  const worthOf = (posts: readonly LinePost[], ring = false): number => {
    const priceM = priceOf(park, posts, ring)
    return priceM > mostM ? -Infinity : readLine(park, asDrawn(park, posts, ring)).guests - priceM * 4
  }
  for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) {
    const d = far(at[i]!, at[j]!)
    if (d < 6 || d > 19) continue
    const way = towersToward(park, at[i]!, at[j]!, false)
    if (!way) continue
    const posts = [at[i]!, ...way, at[j]!], worth = worthOf(posts)
    if (worth > (best?.worth ?? -Infinity)) best = { posts, worth }
  }
  for (const posts of overHerds(park, rng, at)) { const worth = worthOf(posts, true); if (worth > (best?.worth ?? -Infinity)) best = { posts, worth, ring: true } }
  if (!best) return null
  const ring = best.ring === true
  // After the ride: each tower a square or two over, higher or lower, as long as the ride is better for it.
  for (let round = 0; round < 3; round++) {
    let moved = false
    for (let i = 1; i < best.posts.length - (ring ? 0 : 1); i++) {
      const p = best.posts[i]!
      if (p.what !== 'mast') continue
      for (const dx of [-2, -1, 0, 1, 2]) for (const dy of [-2, -1, 0, 1, 2]) for (const high of [false, true]) {
        const cell = cellOf(xOf(p.cell) + dx, yOf(p.cell) + dy)
        if (cell < 0 || (cell === p.cell && high === p.high)) continue
        const posts: readonly LinePost[] = best!.posts.map((q, k) => (k === i ? { what: 'mast', cell, high } : q))
        if (lineFault(park, posts, ring)) continue
        const worth = worthOf(posts, ring)
        if (worth > best!.worth + 1) { best = { posts, worth, ...(ring ? { ring } : {}) }; moved = true }
      }
    }
    if (!moved) break
  }
  // One worth having: a third line over what two show already is money for nothing.
  const action = lay(best.posts, ring), gain = gainOf(park, action)
  return gain && gain.guests >= least * gain.priceM ? action : null
}

/** Two stations somewhere and the first towers that will do. */
export function carelessLine(park: FbPark, rng: Rng, mostM: number): Action | null {
  const at = stations(park, rng, 8)
  for (let k = 0; k < 20 && at.length > 1; k++) {
    const a = at[rng.int(at.length)]!, b = at[rng.int(at.length)]!
    if (far(a, b) < LINE.least + 1 || far(a, b) > 20) continue
    const way = towersToward(park, a, b, rng.next() < 0.4)
    if (!way) continue
    const posts = [a, ...way, b]
    if (!lineFault(park, posts, false) && priceOf(park, posts) <= mostM) return lay(posts)
  }
  return null
}
export const LINE_BUILDER: Readonly<Record<LineBuilder, typeof goodLine>> = { good: goodLine, careless: carelessLine }

/** Guests a day an act would bring, the walk counted. */
export function gainOf(park: FbPark, action: Action): { readonly guests: number; readonly priceM: number; readonly park: FbPark } | null {
  const out = act({ ...park, cashM: 1e6 }, action)
  return out.ok ? { guests: drawsOf(out.park) - drawsOf(park), priceM: out.priceM, park: out.park } : null
}
