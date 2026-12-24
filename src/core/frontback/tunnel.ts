/**
 * The glass tunnel (R351): the stretch of a ride that goes through where an animal lives. A coaster has one where pieces of its track
 * are `glass`, a gondola between two `mouth`s; everything else about it is the same for both and is worked out here: what a place is
 * that one can go through, where in it each tunnel runs, why one may not lie there, and how those who live there bear it.
 *
 * The pen's squares stay the pen's: a tunnel stands in it as a rack does, and its fence is what it was.
 *
 * Lengths are in squares along the ride; a point is in squares on the plan.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { GLASS_ANSWERS, GLASS_TIRES, TUNNEL, type GlassSpec } from '../data/tunnel.ts'
import { CELL_WORLD_METRES } from '../data/scale.ts'
import type { Refusal } from './actions.ts'
import { runFor, type TrackPoint } from './coaster.ts'
import { KIND, N, cellOf, squareCells, sideOf, xOf, yOf, type FbCoaster, type FbLine, type FbPark, type GlassDays, type LinePost, type TrackNode } from './park.ts'

// ------------------------------------------------------------------ what one goes through

/** Where somebody lives, or water: what a tunnel can go through. */
export interface Place {
  /** `pen:7`, `herd:12`, `net`, `water`. */
  readonly key: string
  readonly kind: 'pen' | 'herd' | 'net' | 'water'
  /** The pen's id or the herd's; -1 for the others. */
  readonly id: number
  readonly name: string
  /** Who comes to the glass; null where nobody lives. */
  readonly lives: SpeciesId | 'pteranodon' | 'herd' | null
  readonly cells: ReadonlySet<number>
}
const NOWHERE: ReadonlyMap<number, Place> = new Map()
const placesKept = new WeakMap<FbPark, ReadonlyMap<number, Place>>()
/** What can be gone through on each square of the park. */
export function placesOf(park: FbPark): ReadonlyMap<number, Place> {
  let out = placesKept.get(park)
  if (out) return out
  const at = new Map<number, Place>(), put = (p: Place): void => { for (const c of p.cells) at.set(c, p) }
  for (const p of park.pens) put({ key: `pen:${p.id}`, kind: 'pen', id: p.id, name: p.name, lives: p.species, cells: new Set(squareCells(p.corner, sideOf(p)) ?? []) })
  if (park.herd) put({ key: `herd:${park.herd.id}`, kind: 'herd', id: park.herd.id, name: 'the mammoths', lives: 'herd', cells: new Set(park.herd.cells) })
  for (const h of park.about?.herds ?? []) put({ key: `herd:${h.id}`, kind: 'herd', id: h.id, name: 'the herd', lives: 'herd', cells: new Set(h.cells) })
  // A pen whose animal has gone keeps its fence, and what goes through it.
  for (const g of park.grounds) if (g.empty) put({ key: `pen:${g.empty.pen.id}`, kind: 'pen', id: g.id, name: g.name, lives: null, cells: new Set(g.cells) })
  const net = park.about?.net, over = new Set(net?.cells)
  const rides = new Set([...(park.lines ?? []), ...(park.coasters ?? [])].map((r) => r.id))
  /** Nothing stands there but, at most, a ride's own glass. */
  const bare = (c: number): boolean => park.kind[c] === KIND.free || (park.kind[c] === KIND.building && rides.has(park.owner[c]!))
  if (net) put({ key: 'net', kind: 'net', id: -1, name: '', lives: 'pteranodon', cells: new Set(net.cells.filter((c) => bare(c) && park.terrain[c] !== 'ridge')) })
  const water = new Set<number>()
  for (let c = 0; c < N; c++) if (park.terrain[c] === 'water' && bare(c) && !over.has(c) && !park.about?.kept.has(c) && !park.about?.tall.has(c)) water.add(c)
  if (water.size) put({ key: 'water', kind: 'water', id: -1, name: '', lives: null, cells: water })
  placesKept.set(park, (out = at.size ? at : NOWHERE))
  return out
}
export const placeAt = (park: FbPark, cell: number): Place | undefined => placesOf(park).get(cell)
export const specOf = (p: Pick<Place, 'lives'>): GlassSpec | null => (p.lives ? GLASS_ANSWERS[p.lives] : null)

// ------------------------------------------------------------------ in a track

/** The pieces of a track that run in glass, each tunnel from its first to its last. */
export function glassIn(track: readonly TrackNode[]): readonly (readonly [number, number])[] {
  const out: [number, number][] = []
  track.forEach((n, i) => { if (!n.glass) return; const last = out.at(-1); if (last?.[1] === i - 1) last[1] = i; else out.push([i, i]) })
  return out
}
/** The pieces that go together with piece `i`, from the first to the last: a tunnel with the piece down to its mouth and the piece that comes up out of it; any other alone. */
export function together(track: readonly TrackNode[], i: number): readonly [number, number] {
  const of = glassIn(track).find(([a, b]) => i >= a - 1 && i <= b + 1)
  return of ? [Math.max(0, of[0] - 1), Math.min(track.length - 1, of[1] + 1)] : [i, i]
}
/** A track without its last piece, or its last tunnel: nobody stands in the middle of one. */
export function lessOne(track: readonly TrackNode[]): readonly TrackNode[] {
  let n = track.length - 1
  if (track[n]?.glass) while (n > 0 && track[n - 1]!.up === 0) n--
  return track.slice(0, Math.max(0, n))
}
/** A near half that ends where something can be laid on, a far half that begins so: what of a tunnel was cut in two is gone. */
export function sound(track: readonly TrackNode[]): readonly TrackNode[] {
  let n = track.length
  while (n > 0 && track[n - 1]!.up === 0 && !(track[n - 1]!.glass && n === track.length)) n--
  return n === track.length ? track : track.slice(0, n)
}
export function soundAfter(after: readonly TrackNode[]): readonly TrackNode[] {
  let n = 0
  while (n < after.length && after[n]!.up === 0) n++
  return n ? after.slice(n) : after
}

/** Where a ride runs in glass: through what, from where to where along it, and how much of that is inside. */
export interface Tunnel {
  readonly ride: number
  /** The first of its pieces, or of its two mouths. */
  readonly i: number
  readonly place: Place
  readonly from: number
  readonly to: number
  readonly long: number
  readonly points: readonly { readonly x: number; readonly y: number; readonly s: number }[]
}
type Way = readonly { readonly x: number; readonly y: number; readonly s: number }[]
const under = (p: { readonly x: number; readonly y: number }): number => cellOf(Math.floor(p.x), Math.floor(p.y))
/** The one place a stretch of ride goes through, and how far; or why there is none. */
function through(park: FbPark, way: Way, own: number): { readonly place: Place; readonly long: number } | Refusal {
  const ends = new Set([under(way[0]!), under(way.at(-1)!)]), places = placesOf(park), across = new Map<Place, number>()
  for (let i = 1; i < way.length; i++) {
    const p = way[i]!, q = way[i - 1]!, c = under({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }), place = places.get(c)
    if (place && !ends.has(c)) { across.set(place, (across.get(place) ?? 0) + p.s - q.s); continue }
    if (c < 0) return { code: 'off-site' }
    if (park.kind[c] !== KIND.free && park.owner[c] !== own) return { code: 'glass', why: 'strikes', cell: c }
  }
  // A corner of a second place it only brushes is no second place.
  const all = [...across].filter(([, long]) => long > 0.12).sort((a, b) => b[1] - a[1]), first = all[0]
  if (!first) return { code: 'glass', why: 'none', cell: under(way[way.length >> 1]!) }
  if (all.length > 1) return { code: 'glass', why: 'two', cell: under(way[way.length >> 1]!) }
  if (first[1] > TUNNEL.most + 1e-6) return { code: 'glass', why: 'long', cell: under(way[way.length >> 1]!) }
  return { place: first[0], long: first[1] }
}
/** The squares a mouth can stand on: free, dry and flat, and nobody's home. */
export const takesMouth = (park: FbPark, c: number, own = -1): boolean =>
  c >= 0 && (park.kind[c] === KIND.free || (own >= 0 && park.owner[c] === own)) && park.terrain[c] !== 'water' && park.terrain[c] !== 'ridge' && !park.about?.kept.has(c) && !park.about?.tall.has(c)

const waysIn = (track: readonly TrackNode[], points: readonly TrackPoint[]): { readonly i: number; readonly way: TrackPoint[] }[] =>
  glassIn(track).flatMap(([a, b]) => { const from = points.findIndex((p) => p.piece === a), to = points.findLastIndex((p) => p.piece === b); return from < 1 ? [] : [{ i: a, way: points.slice(from - 1, to + 1) }] })
/** The tunnels of a track that lies as `points`, or the first thing wrong with one of them. `own`: its ride. */
export function trackTunnels(park: FbPark, track: readonly TrackNode[], points: readonly TrackPoint[], own: number): readonly Tunnel[] | Refusal {
  // On the ground only in glass and at its mouths.
  for (const [i, n] of track.entries()) {
    if (n.glass ? n.up !== 0 || (track[i - 1]?.up ?? 1) !== 0 : n.up === 0 && !track[i + 1]?.glass) return { code: 'steep', cell: n.cell }
  }
  const out: Tunnel[] = []
  for (const { i, way } of waysIn(track, points)) {
    const t = laid(park, way, i, own)
    if ('code' in t) return t
    out.push(t)
  }
  return only(park, out, own)
}
function laid(park: FbPark, way: Way, i: number, own: number): Tunnel | Refusal {
  for (const end of [way[0]!, way.at(-1)!]) if (!takesMouth(park, under(end), own)) return { code: 'glass', why: 'mouth', cell: under(end) }
  const on = through(park, way, own)
  return 'code' in on ? on : { ride: own, i, ...on, from: way[0]!.s, to: way.at(-1)!.s, points: way }
}
/** Each tunnel of a track about to be set down, by its first piece and its last, and what is wrong with it there. `points`: null where the track does not lie on the land. */
export function trackFaults(park: FbPark, track: readonly TrackNode[], points: readonly TrackPoint[] | null, own: number): readonly { readonly a: number; readonly b: number; readonly fault: Refusal | null }[] {
  const ways = points && waysIn(track, points), seen: Tunnel[] = []
  return glassIn(track).map(([a, b]) => {
    const way = ways?.find((w) => w.i === a)?.way, t = way ? laid(park, way, a, own) : ({ code: 'off-site' } as const)
    if ('code' in t) return { a, b, fault: t }
    const all = only(park, [...seen, t], own)
    if ('code' in all) return { a, b, fault: all }
    seen.push(t)
    return { a, b, fault: null }
  })
}

// ------------------------------------------------------------------ in a cable

/** The pairs of mouths of a line, each by the first of the two. */
export function mouthsIn(posts: readonly LinePost[]): readonly number[] {
  const out: number[] = []
  for (let i = 0; i < posts.length; i++) if (posts[i]!.what === 'mouth' && posts[i + 1]?.what === 'mouth') { out.push(i); i++ }
  return out
}
/** The cable from post `i` to the next runs in glass. */
export const inGlass = (posts: readonly LinePost[], i: number): boolean => posts[i]?.what === 'mouth' && mouthsIn(posts).includes(i)
const middle = (c: number): { readonly x: number; readonly y: number } => ({ x: xOf(c) + 0.5, y: yOf(c) + 0.5 })
/** The straight way between two mouths, `s0` squares along the line. */
export function mouthWay(a: number, b: number, s0 = 0): Way {
  const p = middle(a), q = middle(b), long = Math.sqrt((p.x - q.x) * (p.x - q.x) + (p.y - q.y) * (p.y - q.y)), n = Math.max(2, Math.ceil(long * 8))
  return Array.from({ length: n + 1 }, (_, i) => ({ x: p.x + ((q.x - p.x) * i) / n, y: p.y + ((q.y - p.y) * i) / n, s: s0 + (long * i) / n }))
}
/** The same of a line's cable. `sOf`: where along it each post stands. */
export function lineTunnels(park: FbPark, posts: readonly LinePost[], sOf: (post: number) => number, own: number): readonly Tunnel[] | Refusal {
  const out: Tunnel[] = [], pairs = mouthsIn(posts), paired = new Set(pairs.flatMap((i) => [i, i + 1]))
  for (const [i, p] of posts.entries()) if (p.what === 'mouth') {
    if (!paired.has(i)) return { code: 'glass', why: 'half', cell: p.cell }
    if (!takesMouth(park, p.cell, own)) return { code: 'glass', why: 'mouth', cell: p.cell }
  }
  for (const i of pairs) {
    const [a, b] = [posts[i] as Extract<LinePost, { what: 'mouth' }>, posts[i + 1] as Extract<LinePost, { what: 'mouth' }>], way = mouthWay(a.cell, b.cell, sOf(i)), on = through(park, way, own)
    if ('code' in on) return on
    out.push({ ride: own, i, ...on, from: way[0]!.s, to: way.at(-1)!.s, points: way })
  }
  return only(park, out, own)
}

// ------------------------------------------------------------------ all that stand

/** One to a place, whoever's it is; water takes any number. */
function only(park: FbPark, mine: readonly Tunnel[], own: number): readonly Tunnel[] | Refusal {
  const seen = new Set<string>()
  for (const t of mine) {
    if (t.place.kind === 'water') continue
    if (seen.has(t.place.key) || tunnelIn(park, t.place.key, own)) return { code: 'glass', why: 'taken', cell: under(t.points[t.points.length >> 1]!) }
    seen.add(t.place.key)
  }
  return mine
}
const NONE: readonly Tunnel[] = []
const kept = new WeakMap<FbPark, readonly Tunnel[]>()
const hasGlass = (park: FbPark): boolean => (park.coasters?.some((c) => c.track.some((n) => n.glass)) ?? false) || (park.lines?.some((l) => l.posts.some((p) => p.what === 'mouth')) ?? false)
/** Every tunnel that stands in the park. What stands was asked about when it was laid; one that no longer goes through anything is left out. */
export function tunnelsOf(park: FbPark): readonly Tunnel[] {
  let out = kept.get(park)
  if (out) return out
  if (!hasGlass(park)) out = NONE
  else {
    const all: Tunnel[] = [], add = (way: Way, i: number, own: number): void => { const on = through(park, way, own); if (!('code' in on)) all.push({ ride: own, i, ...on, from: way[0]!.s, to: way.at(-1)!.s, points: way }) }
    for (const c of park.coasters ?? []) for (const { i, way } of waysIn(c.track, runFor(c)?.points ?? [])) add(way, i, c.id)
    for (const l of park.lines ?? []) for (const i of mouthsIn(l.posts)) add(mouthWay((l.posts[i] as { cell: number }).cell, (l.posts[i + 1] as { cell: number }).cell, alongTo(l, i)), i, l.id)
    out = all
  }
  kept.set(park, out)
  return out
}
/** Squares along a line to a post. */
function alongTo(l: Pick<FbLine, 'posts'>, i: number): number {
  const at = (p: LinePost): { x: number; y: number } => (p.what === 'station' ? { x: xOf(p.corner) + 1, y: yOf(p.corner) + 1 } : middle(p.cell))
  let s = 0
  for (let k = 0; k < i; k++) { const a = at(l.posts[k]!), b = at(l.posts[k + 1]!); s += Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y)) }
  return s
}
export const tunnelIn = (park: FbPark, key: string, but = -1): Tunnel | undefined => tunnelsOf(park).find((t) => t.place.key === key && t.ride !== but)
export const tunnelsBy = (park: FbPark, ride: number): readonly Tunnel[] => tunnelsOf(park).filter((t) => t.ride === ride)
/** Whose glass goes through the home a square is part of; '' for none that stands. */
export function glassBy(park: FbPark, cell: number): string {
  const t = tunnelsOf(park).find((x) => x.place.cells.has(cell))
  return t ? [...(park.coasters ?? []), ...(park.lines ?? [])].find((r) => r.id === t.ride)?.name ?? '' : ''
}
/** The squares under all glass that stands. */
export function glassCells(park: FbPark): ReadonlySet<number> {
  const all = tunnelsOf(park)
  if (!all.length) return EMPTY
  let out = cellsKept.get(all)
  if (!out) cellsKept.set(all, (out = new Set(all.flatMap((t) => t.points.map(under)))))
  return out
}
const EMPTY: ReadonlySet<number> = new Set()
const cellsKept = new WeakMap<readonly Tunnel[], ReadonlySet<number>>()

/** Whether something `half` metres to each side of (x, z), metres, stands in the way of a ride's glass: what was in a pen before it is taken up for it. */
export function inGlassWay(park: FbPark, x: number, z: number, half: number, of: readonly Pick<Tunnel, 'points'>[] = tunnelsOf(park)): boolean {
  const near = half + TUNNEL.halfM
  return of.some((t) => t.points.some((p) => { const dx = Math.abs(p.x * CELL_WORLD_METRES - x), dz = Math.abs(p.y * CELL_WORLD_METRES - z); return dx < near && dz < near && dx * dx + dz * dz < near * near }))
}
/** A pen that is to go, or to stand elsewhere, while a ride goes through it: whose that is. Asked after anything is built. */
export function glassLeft(was: FbPark, now: FbPark): Refusal | null {
  const had = tunnelsOf(was)
  if (!had.length) return null
  for (const t of had) {
    const ride = (p: FbPark): FbCoaster | FbLine | undefined => p.coasters?.find((c) => c.id === t.ride) ?? p.lines?.find((l) => l.id === t.ride), as = ride(now)
    if (as && as === ride(was) && !tunnelsBy(now, t.ride).some((x) => x.place.key === t.place.key)) return { code: 'glass', why: 'home', cell: under(t.points[t.points.length >> 1]!) }
  }
  return null
}

// ------------------------------------------------------------------ what it costs

/** $M of a stretch of glass so many squares long, its two mouths with it. */
export const glassM = (long: number): number => TUNNEL.priceM.mouths + long * TUNNEL.priceM.square

// ------------------------------------------------------------------ how they bear it

/** How worn one is that somebody lives at `key`, today: 0 at ease, 1 all its patience gone. `trains`: trains' worth that go by it in a day. */
export function wornAt(park: Pick<FbPark, 'day'>, ride: Pick<FbCoaster | FbLine, 'glass'>, key: string, bears: number, trains: number): number {
  const { glass } = ride
  if (!glass) return 0
  let by = glass.worn.find((w) => w.at === key)?.by ?? 0
  const load = trains / bears, step = load > 1 ? GLASS_TIRES.aDay * (load - 1) : -GLASS_TIRES.rests
  for (let d = glass.day; d < park.day; d++) {
    by = Math.min(1, Math.max(0, by + (d === glass.blinds ? -GLASS_TIRES.blinds : step)))
    if ((by === 0 && step < 0) || (by === 1 && step > 0 && !(glass.blinds !== undefined && glass.blinds > d))) break
  }
  return Math.round(by * 1000) / 1000
}
export const blindsDown = (park: Pick<FbPark, 'day'>, ride: Pick<FbCoaster | FbLine, 'glass'>): boolean => ride.glass?.blinds === park.day
/** How those behind a ride's glass bear it today. `trains`: trains' worth that go by in a day. */
export interface Bearing { readonly worn: (p: Pick<Place, 'key' | 'lives'>) => number; readonly blinds: boolean }
export const bearingOf = (park: Pick<FbPark, 'day'>, ride: Pick<FbCoaster | FbLine, 'glass'>, trains: number): Bearing => ({
  blinds: blindsDown(park, ride),
  worn: (p) => { const spec = specOf(p); return spec && ride.glass ? wornAt(park, ride, p.key, spec.bears, trains) : 0 },
})
/** Of what one at the glass is worth, what is left of it. */
export const glassShare = (worn: number): number => 1 - GLASS_TIRES.takes * worn
export const turnsBack = (worn: number): boolean => worn >= GLASS_TIRES.turns
/** How they have borne it, written down as of today: before the number of trains, the glass or its blinds change. Undefined for a ride with no glass. */
export function wornNow(park: FbPark, was: FbCoaster | FbLine | null, places: readonly Pick<Place, 'key' | 'lives'>[], trains: number, blinds = was?.glass?.blinds): GlassDays | undefined {
  if (!places.length) return undefined
  const worn = places.flatMap((p) => { const spec = specOf(p), by = spec && was ? wornAt(park, was, p.key, spec.bears, trains) : 0; return by > 0 ? [{ at: p.key, by }] : [] })
  return { day: park.day, worn, ...(blinds !== undefined && blinds >= park.day ? { blinds } : {}) }
}
