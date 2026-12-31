/**
 * What passes over a square already: the cabins of the gondolas that hang there, and the tracks of the coasters. Whoever draws a ride under them asks
 * here, piece by piece, what the rules ask of the whole once it is built (lineAct.ts linesClear, coasterAct.ts coastersClear). Those were asked only
 * then: a track that fitted, with its button bright, was refused twice without a word for a cable of his own over its glass (day-4, D120, 2026-12-26).
 */
import { LINE } from '../data/gondola.ts'
import { FOOTBRIDGE } from '../data/frontBack.ts'
import { TUNNEL } from '../data/tunnel.ts'
import type { Refusal } from './actions.ts'
import * as exact from '../geom/exactMath.ts'
import { runFor } from './coaster.ts'
import { besideCorner, cornerAt, crossedBy, overOf } from './coasterAct.ts'
import { cableM, ropeAt, ropeOf } from './line.ts'
import { postCells } from './lineAct.ts'
import { cellOf, linesHere, type FbLine, type FbPark, type LinePost } from './park.ts'
import { homeOf, lineWays, placeAt } from './tunnel.ts'

/**
 * Squares from the middle of a cable to the far side of its cabins; near a mouth, where its way is rounded and cuts the corner; and to the far side of what is a ride
 * itself, half a train or the legs under it more.
 */
const SIDE = { ground: 0.22, mouth: 0.32, rides: 0.3 } as const
/** The floor of the cabins between two posts, square by square, in metres; not over the ground of either post, nor in glass, where it goes over nothing. */
export function floorsOf(park: Pick<FbPark, 'terrain'>, a: LinePost, b: LinePost): readonly { readonly cell: number; readonly h: number }[] {
  const rope = ropeOf(park, { posts: [a, b], ring: false })
  if (rope.spans[0]!.glass) return []
  const own = new Set([...postCells(a), ...postCells(b)]), n = Math.max(1, Math.ceil(rope.long * 6))
  return Array.from({ length: n + 1 }, (_, i) => { const p = ropeAt(rope, (rope.long * i) / n); return { cell: cellOf(Math.floor(p.x), Math.floor(p.y)), h: p.h - LINE.hangM } }).filter((p) => p.cell >= 0 && !own.has(p.cell))
}

/** A square that cabins pass over, or as `rides` a corner between squares (cornerAt), and the least and the most their floor is over its ground there, in metres. */
export interface Passed { readonly cell: number; readonly low: number; readonly high: number }
/**
 * The squares the cabins between two posts pass over in their whole width, not over the ground of either post. Asked of every pair of towers a hand might set, so each
 * square is there once. `rides`: as another ride has to know of them: by their towers and mouths too.
 */
export function passedOf(park: Pick<FbPark, 'terrain'>, a: LinePost, b: LinePost, rides = false): readonly Passed[] {
  const rope = ropeOf(park, { posts: [a, b], ring: false }), q = rope.spans[0]!
  if (q.glass) return []
  const own = [a, b].flatMap((p) => (rides && p.what !== 'station' ? [] : postCells(p))), n = Math.max(1, Math.ceil(rope.long * 6)), l = Math.max(1e-9, rope.long), ax = -(q.b.y - q.a.y) / l, ay = (q.b.x - q.a.x) / l
  const out: { cell: number; low: number; high: number }[] = []
  for (let i = 0; i <= n; i++) {
    const p = ropeAt(rope, (rope.long * i) / n), h = cableM(q, a.what, b.what, i / n) - LINE.hangM
    const side = rides ? SIDE.rides : (a.what === 'mouth' && (rope.long * i) / n < 1) || (b.what === 'mouth' && rope.long * (1 - i / n) < 1) ? SIDE.mouth : SIDE.ground
    const over = (cell: number): void => {
      // It is one of the last few or a new one: a cable goes straight.
      let j = out.length - 1
      while (j >= 0 && j >= out.length - 8 && out[j]!.cell !== cell) j--
      const o = j >= 0 && out[j]!.cell === cell ? out[j]! : null
      if (o) { o.low = Math.min(o.low, h); o.high = Math.max(o.high, h) } else out.push({ cell, low: h, high: h })
    }
    for (let k = -side; k <= side + 1e-9; k += side) {
      const cell = cellOf(Math.floor(p.x + ax * k), Math.floor(p.y + ay * k))
      if (cell >= 0 && !own.includes(cell)) over(cell)
    }
    // And the corner between four squares, by whose number the rails lie that cross there (coasterAct.ts).
    const x = Math.round(p.x), y = Math.round(p.y)
    if (rides && Math.abs(p.x - x) < side && Math.abs(p.y - y) < side && ![0, 1].some((q) => [0, 1].some((r) => own.includes(cellOf(x - q, y - r))))) over(cornerAt(x, y))
  }
  return out
}

const overKept = new WeakMap<readonly LinePost[], { readonly terrain: FbPark['terrain']; readonly over: readonly Passed[] }>()
/** The squares the cabins of a line pass over on their way, and the least and the most their floor is over the ground of each. */
export function cabinsOver(park: Pick<FbPark, 'terrain'>, line: Pick<FbLine, 'posts' | 'ring'>): readonly Passed[] {
  const known = overKept.get(line.posts)
  if (known?.terrain === park.terrain) return known.over
  const all = new Map<number, { cell: number; low: number; high: number }>()
  for (let i = 0; i < (line.ring ? line.posts.length : line.posts.length - 1); i++) for (const { cell, low, high } of passedOf(park, line.posts[i]!, line.posts[(i + 1) % line.posts.length]!, true)) {
    const o = all.get(cell)
    if (o) { o.low = Math.min(o.low, low); o.high = Math.max(o.high, high) } else all.set(cell, { cell, low, high })
  }
  const over = [...all.values()]
  overKept.set(line.posts, { terrain: park.terrain, over })
  return over
}

/** Metres from the crown of a gondola's glass to the rails of a track over it: what they lie on. */
export const OVER_GLASS = 1.5
const BY_CORNER = 0.42
/**
 * The squares a line's glass is over, and the corners between them, with the least its floor and the most its crown is up there. Where a mouth stands within a large pen the glass goes on to
 * the fence and climbs with the cable, to a crown of 21 m: a track by there was told of the cabins alone, and three trains in 322 rides went through the glass (2026-12-28).
 */
export function glassUp(park: FbPark, line: Pick<FbLine, 'posts' | 'ring'>): readonly Passed[] {
  const out = new Map<number, { cell: number; low: number; high: number }>()
  for (const { way } of lineWays(park, line)) {
    // Its gateways stand a step outside the fence, as they are drawn (tunnelScene.ts).
    const cells = homeOf(park, way)?.cells, home = way.map((p) => cells?.has(cellOf(Math.floor(p.x), Math.floor(p.y))) === true), gates = [Math.max(0, home.indexOf(true) - 1), Math.min(way.length - 1, home.lastIndexOf(true) + 1)]
    way.forEach((p, i) => {
      const a = way[Math.max(0, i - 1)]!, b = way[Math.min(way.length - 1, i + 1)]!, l = Math.max(1e-9, exact.hypot2(b.x - a.x, b.y - a.y)), ax = -(b.y - a.y) / l, ay = (b.x - a.x) / l, x = Math.round(p.x), y = Math.round(p.y), side = SIDE.rides
      const high = p.h + (gates.includes(i) ? TUNNEL.gateM : TUNNEL.topM) - TUNNEL.floorM
      const over = (cell: number): void => { const o = out.get(cell); if (o) { o.low = Math.min(o.low, p.h); o.high = Math.max(o.high, high) } else out.set(cell, { cell, low: p.h, high }) }
      for (const k of [-side, 0, side]) { const cell = cellOf(Math.floor(p.x + ax * k), Math.floor(p.y + ay * k)); if (cell >= 0) over(cell) }
      // Rails lie up to a sixth of a square beside the corner they are known by, and the gateways are wider than the glass.
      if (Math.abs(p.x - x) < BY_CORNER && Math.abs(p.y - y) < BY_CORNER) over(cornerAt(x, y))
    })
  }
  return [...out.values()]
}

const byCell = new WeakMap<readonly FbLine[], { readonly terrain: FbPark['terrain']; readonly all: ReadonlyMap<number, readonly (Passed & { readonly by: number })[]> }>()
const NONE: readonly (Passed & { readonly by: number })[] = []
/** The cabins of every standing line that pass over a square, but for those of the line `own`. */
export function cabinsAt(park: FbPark, cell: number, own: number): readonly (Passed & { readonly by: number })[] {
  const lines = linesHere(park)
  if (!lines.length) return NONE
  let of = byCell.get(lines)
  if (of?.terrain !== park.terrain) {
    const all = new Map<number, (Passed & { readonly by: number })[]>()
    for (const l of lines) for (const o of cabinsOver(park, l)) all.set(o.cell, [...(all.get(o.cell) ?? []), { ...o, by: l.id }])
    byCell.set(lines, (of = { terrain: park.terrain, all }))
  }
  const at = of.all.get(cell)
  return !at ? NONE : own < 0 ? at : at.filter((o) => o.by !== own)
}

/** A cable too low for glass to go under it: whose it is, and the squares of the mouths it goes to; its way down to its own is no fault. */
interface Low { readonly line: number; readonly mouths: readonly number[] }
export type Hanging = ReadonlyMap<number, readonly Low[]>
/** Where the cables of these lines hang too low for that. */
export function lowOver(park: Pick<FbPark, 'terrain'>, lines: readonly (Pick<FbLine, 'posts' | 'ring'> & { readonly id: number })[]): Hanging {
  const out = new Map<number, Low[]>()
  for (const l of lines) for (let i = 0; i < (l.ring ? l.posts.length : l.posts.length - 1); i++) {
    const a = l.posts[i]!, b = l.posts[(i + 1) % l.posts.length]!, mouths = [a, b].flatMap((p) => (p.what === 'mouth' ? [p.cell] : [])), seen = new Set<number>()
    for (const { cell, h } of floorsOf(park, a, b)) if (h < TUNNEL.topM + LINE.clearM && !seen.has(cell)) { seen.add(cell); out.set(cell, [...(out.get(cell) ?? []), { line: l.id, mouths }]) }
  }
  return out
}
const kept = new WeakMap<readonly FbLine[], Hanging>()
const EMPTY: Hanging = new Map()
const standing = (park: FbPark): Hanging => {
  const lines = linesHere(park)
  if (!lines.length) return EMPTY
  let out = kept.get(lines)
  if (!out) kept.set(lines, (out = lowOver(park, lines)))
  return out
}
/** The first square of a stretch of glass that a cable hangs too low over, or null. `over`: the cables asked about, those that stand unless told; `but`: a line that is being changed. */
export function cableOver(park: FbPark, glass: readonly number[], over: Hanging = standing(park), but = -1): Refusal | null {
  if (!over.size) return null
  const under = new Set(glass), hit = glass.find((c) => over.get(c)?.some((q) => q.line !== but && !q.mouths.some((m) => under.has(m))))
  return hit === undefined ? null : { code: 'glass', why: 'cable', cell: hit }
}
/** Whether people who are to walk on these squares would have the cabins of one of these lines in their hats, where it comes down to its glass. */
export function wayDownOver(park: FbPark, way: readonly number[], lines: readonly Pick<FbLine, 'posts' | 'ring'>[] = linesHere(park)): Refusal | null {
  if (!way.length) return null
  for (const l of lines) for (let i = 0; i < (l.ring ? l.posts.length : l.posts.length - 1); i++) {
    const a = l.posts[i]!, b = l.posts[(i + 1) % l.posts.length]!
    if (a.what !== 'mouth' && b.what !== 'mouth') continue
    const hit = floorsOf(park, a, b).find((p) => p.h < TUNNEL.clearM.path && way.includes(p.cell))
    if (hit) return { code: 'low', cell: hit.cell, needM: TUNNEL.clearM.path + LINE.hangM }
  }
  return null
}
/** Whose cable that is. */
export const cableBy = (park: FbPark, cell: number): string => { const id = standing(park).get(cell)?.[0]?.line; return linesHere(park).find((l) => l.id === id)?.name ?? '' }

/** Metres a standing track may be short by, over what is laid under it. */
export const TRACK_SLACK = 1.2
/** Whether what stands so many metres tall on a square, or people who need as many, would be struck by a train that passes there already; `but`: a coaster that is being changed. */
export function trackOver(park: FbPark, cell: number, tallM: number, but = -1): Refusal | null {
  if (!park.coasters?.length) return null
  return crossedBy(park, but).get(cell)?.some((o) => !o.cable && !(o.glass && placeAt(park, cell)) && o.low < tallM - TRACK_SLACK - 1e-6) ? { code: 'under-track', cell: cell < 0 ? besideCorner(cell) : cell } : null
}

const lowKept = new WeakMap<FbPark, ReadonlySet<number>>()
/** The squares a ride passes over so low that no footbridge has room under it (FOOTBRIDGE). Whoever lays a ride over one that stands goes higher (coasterAct.ts needsAt, lineAct.ts groundFault, tunnel.ts through). */
export function lowForBridge(park: FbPark): ReadonlySet<number> {
  let out = lowKept.get(park)
  if (out) return out
  const { rails, cabin, glass } = FOOTBRIDGE.clear, low = new Set<number>()
  for (const c of park.coasters ?? []) for (const o of overOf(runFor(c)?.points ?? [])) if (o.low < rails) low.add(o.cell)
  for (const l of linesHere(park)) {
    for (let i = 0; i < (l.ring ? l.posts.length : l.posts.length - 1); i++) for (const o of passedOf(park, l.posts[i]!, l.posts[(i + 1) % l.posts.length]!)) if (o.low < cabin) low.add(o.cell)
    for (const o of glassUp(park, l)) if (o.low < glass) low.add(o.cell)
  }
  lowKept.set(park, (out = low))
  return out
}
