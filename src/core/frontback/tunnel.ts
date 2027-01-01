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
import { FOOTBRIDGE } from '../data/frontBack.ts'
import { GLASS_ANSWERS, GLASS_TIRES, TUNNEL, type GlassSpec } from '../data/tunnel.ts'
import { CELL_WORLD_METRES } from '../data/scale.ts'
import type { Refusal } from './actions.ts'
import { LINE } from '../data/gondola.ts'
import { runFor, type TrackPoint } from './coaster.ts'
import { ropeAt, ropeOf } from './line.ts'
import { bridgesOf } from './bridge.ts'
import { cableOver, lowOver } from './overhead.ts'
import { KIND, N, cellOf, herdName, isLane, isPath, linesHere, squareCells, sideOf, xOf, yOf, type FbCoaster, type FbLine, type FbPark, type GlassDays, type LinePost, type TrackNode } from './park.ts'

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
  for (const h of park.about?.herds ?? []) put({ key: `herd:${h.id}`, kind: 'herd', id: h.id, name: herdName(h, h.herd ? 'herd' : 'pack'), lives: 'herd', cells: new Set(h.cells) })
  // A pen whose animal has gone keeps its fence, and what goes through it.
  for (const g of park.grounds) if (g.empty) put({ key: `pen:${g.empty.pen.id}`, kind: 'pen', id: g.id, name: g.name, lives: null, cells: new Set(g.cells) })
  const net = park.about?.net, over = new Set(net?.cells)
  const rides = new Set([...linesHere(park), ...(park.coasters ?? [])].map((r) => r.id))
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
/** The first and the last piece of what goes with piece `i`: a tunnel, with the piece down to its mouth and the piece up out of it where those stand on the ground; any other piece alone. */
export function together(track: readonly TrackNode[], i: number): readonly [number, number] {
  for (const [a, b] of glassIn(track)) {
    const from = track[a - 1]?.up === 0 ? a - 1 : a, to = track[b]!.up === 0 && b + 1 < track.length ? b + 1 : b
    if (i >= from && i <= to) return [from, to]
  }
  return [i, i]
}
/** A near half of a track, its first `n` pieces or a few less: it never ends in the middle of a tunnel, nor on the ground with none to go into. */
export function sound(track: readonly TrackNode[], n: number): readonly TrackNode[] {
  const inside = glassIn(track).find(([a, b]) => n > a && n <= b)
  let k = inside ? inside[0] : n
  if (k > 0 && track[k - 1]!.up === 0 && !track[k - 1]!.glass) k--
  return track.slice(0, Math.max(0, k))
}
/** A far half that begins at the end of piece `n`, or a little on: it never begins in a tunnel, nor on the ground. */
export function soundAfter(track: readonly TrackNode[], n: number): readonly TrackNode[] {
  let k = n
  for (const [a, b] of glassIn(track)) if (k >= a - (track[a - 1]?.up === 0 ? 1 : 0) && k < b) k = b
  while (k < track.length - 1 && track[k]!.up === 0) k++
  return track.slice(k)
}
/** A track without its last piece, or its last tunnel. */
export const lessOne = (track: readonly TrackNode[]): readonly TrackNode[] => sound(track, together(track, track.length - 1)[0])

/** Where a ride runs in glass: through what, from where to where along it, and how much of that is inside. */
export interface Tunnel {
  readonly ride: number
  /** The first of its pieces, or of its two mouths. */
  readonly i: number
  readonly place: Place
  readonly from: number
  readonly to: number
  readonly long: number
  readonly points: Way
}
/** Its middle line: `h` metres over the ground its rails lie, or a cabin's floor hangs. */
type Way = readonly { readonly x: number; readonly y: number; readonly s: number; readonly h: number }[]
const under = (p: { readonly x: number; readonly y: number }): number => cellOf(Math.floor(p.x), Math.floor(p.y))
/** Lower than this over the ground, metres, a tunnel stands on it and in the way of whoever walks there. */
const LOW = 5
/** Squares from its middle to its walls, but for a hand's breadth. */
const WALL = 0.2
/**
 * The one place a stretch of ride goes through, and how far; or why there is none. `stands`: it is there already, and what has been laid under it since is no fault of its own (playtest day-4,
 * 2026-12-26: a keepers' lane went under the end of a tunnel; from then on every change to that ride was refused, and the tunnel counted for nothing).
 */
function through(park: FbPark, way: Way, own: number, stands = false): { readonly place: Place; readonly long: number } | Refusal {
  const places = placesOf(park), across = new Map<Place, number>(), at = under(way[way.length >> 1]!)
  let low = Infinity
  for (let i = 1; i < way.length; i++) {
    const p = way[i]!, q = way[i - 1]!, c = under({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }), place = places.get(c)
    // Its walls want room too: past the corner of a house it stood in that (R405).
    if (!stands && p.h < LOW) {
      const long = Math.sqrt((p.x - q.x) * (p.x - q.x) + (p.y - q.y) * (p.y - q.y)) || 1, ax = (-(p.y - q.y) / long) * WALL, ay = ((p.x - q.x) / long) * WALL
      for (const s of [-1, 1]) { const b = under({ x: p.x + ax * s, y: p.y + ay * s }); if (b >= 0 && b !== c && park.kind[b] === KIND.building && !(own >= 0 && park.owner[b] === own)) return { code: 'glass', why: 'strikes', cell: b } }
    }
    if (place) { across.set(place, (across.get(place) ?? 0) + p.s - q.s); low = Math.min(low, p.h); continue }
    if (c < 0) return { code: 'off-site' }
    // Paths and lanes are nobody's, and a ride that is only drawn has no number yet: until 2026-12-26 the two were taken for the same, and it struck none of them until it stood.
    const k = park.kind[c]!, mine = own >= 0 && park.owner[c] === own
    if (!stands && k !== KIND.free && !mine && p.h < (bridgesOf(park).has(c) ? FOOTBRIDGE.clear.glass : isPath(k) || isLane(k) ? TUNNEL.clearM.path : LOW)) return { code: 'glass', why: 'strikes', cell: c }
  }
  // A corner of a second place it only brushes is no second place, nor is water before somebody's fence.
  const met = [...across].filter(([, long]) => long > 0.12).sort((a, b) => b[1] - a[1]), homes = met.filter(([p]) => p.kind !== 'water'), all = homes.length ? homes : met, first = all[0]
  if (!first) return { code: 'glass', why: 'none', cell: at }
  if (all.length > 1) return { code: 'glass', why: 'two', cell: at }
  if (first[1] > TUNNEL.most + 0.1) return { code: 'glass', why: 'long', cell: at }
  // It goes down among them: over their heads is no tunnel.
  return low > LOW ? { code: 'glass', why: 'none', cell: at } : { place: first[0], long: first[1] }
}
/** What a stretch of ride goes through most of, somebody's home before water; undefined over plain ground. */
export function homeOf(park: FbPark, way: readonly { readonly x: number; readonly y: number }[]): Place | undefined {
  const n = new Map<Place, number>()
  for (const p of way) { const at = placeAt(park, under(p)); if (at) n.set(at, (n.get(at) ?? 0) + (at.kind === 'water' ? 0.01 : 1)) }
  return [...n].sort((a, b) => b[1] - a[1])[0]?.[0]
}
/** The squares a mouth can stand on: free, dry and flat, and nobody's home. */
export const takesMouth = (park: FbPark, c: number, own = -1): boolean =>
  c >= 0 && (park.kind[c] === KIND.free || (own >= 0 && park.owner[c] === own)) && park.terrain[c] !== 'water' && park.terrain[c] !== 'ridge' && !park.about?.kept.has(c) && !park.about?.tall.has(c)

const waysIn = (track: readonly TrackNode[], points: readonly TrackPoint[]): { readonly i: number; readonly way: TrackPoint[] }[] =>
  glassIn(track).flatMap(([a, b]) => { const from = points.findIndex((p) => p.piece === a), to = points.findLastIndex((p) => p.piece === b); return from < 1 ? [] : [{ i: a, way: points.slice(from - 1, to + 1) }] })
/** The tunnels of a track that lies as `points`, or the first thing wrong with one of them. `own`: its ride. */
export function trackTunnels(park: FbPark, track: readonly TrackNode[], points: readonly TrackPoint[], own: number): readonly Tunnel[] | Refusal {
  // On the ground only in glass and at its mouths.
  for (const [i, n] of track.entries()) if (n.up === 0 && !n.glass && !track[i + 1]?.glass) return { code: 'steep', cell: n.cell }
  const out: Tunnel[] = []
  for (const { i, way } of waysIn(track, points)) {
    const t = laid(park, way, i, own, stood(park, track, i, own))
    if ('code' in t) return t
    out.push(t)
  }
  return only(park, out, own)
}
/** Whether the tunnel that begins with piece `i` stands on that ride already, piece for piece. */
function stood(park: FbPark, track: readonly TrackNode[], i: number, own: number): boolean {
  const was = own < 0 ? undefined : park.coasters?.find((c) => c.id === own)?.track, pieces = (t: readonly TrackNode[], [a, b]: readonly [number, number]): string => JSON.stringify(t.slice(Math.max(0, a - 1), b + 1))
  const mine = was && glassIn(track).find(([a]) => a === i)
  return mine !== undefined && glassIn(was!).some((g) => pieces(was!, g) === pieces(track, mine))
}
function laid(park: FbPark, way: Way, i: number, own: number, stands: boolean): Tunnel | Refusal {
  if (!stands) for (const end of [way[0]!, way.at(-1)!]) if (end.h < LOW ? !takesMouth(park, under(end), own) : (placeAt(park, under(end))?.kind ?? 'water') !== 'water') return { code: 'glass', why: 'mouth', cell: under(end) }
  const on = through(park, way, own, stands), hung = stands ? null : cableOver(park, way.map(under))
  return 'code' in on ? on : hung ? hung : { ride: own, i, ...on, from: way[0]!.s, to: way.at(-1)!.s, points: way }
}
/** Each tunnel of a track about to be set down, by its first piece and its last, and what is wrong with it there. `points`: null where the track does not lie on the land. */
export function trackFaults(park: FbPark, track: readonly TrackNode[], points: readonly TrackPoint[] | null, own: number): readonly { readonly a: number; readonly b: number; readonly fault: Refusal | null }[] {
  const ways = points && waysIn(track, points), seen: Tunnel[] = []
  return glassIn(track).map(([a, b]) => {
    const way = ways?.find((w) => w.i === a)?.way, t = way ? laid(park, way, a, own, stood(park, track, a, own)) : ({ code: 'off-site' } as const)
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
/** Squares a cable goes on in glass past a mouth that stands inside the fence, at most: it comes down there from over the walk outside. */
const PAST = 3
/** The middle line of the glass from mouth `i` to the next, and on to the fence at either end where they stand inside it. */
function mouthWay(park: FbPark, line: Pick<FbLine, 'posts' | 'ring'>, i: number): Way {
  const rope = ropeOf(park, line), q = rope.spans[i]!, places = placesOf(park), cell = (p: LinePost): number => (p.what === 'mouth' ? p.cell : -1)
  const at = (s: number): Way[number] => { const p = ropeAt(rope, s); return { x: p.x, y: p.y, s, h: p.h - LINE.hangM } }
  const home = (c: number): Place | undefined => { const p = places.get(c); return p && (p.kind === 'pen' || p.kind === 'herd') ? p : undefined }
  const a = home(cell(line.posts[i]!)), b = home(cell(line.posts[(i + 1) % line.posts.length]!)), step = 1 / 8
  const out = Array.from({ length: Math.max(2, Math.ceil(q.long / step)) + 1 }, (_, k, all = Math.max(2, Math.ceil(q.long / step))) => at(q.s + (q.long * k) / all))
  if (a) for (let k = 1; k <= PAST / step; k++) { const p = at(q.s - k * step); out.unshift(p); if (places.get(under(p)) !== a) break }
  if (b) for (let k = 1; k <= PAST / step; k++) { const p = at(q.s + q.long + k * step); out.push(p); if (places.get(under(p)) !== b) break }
  return out
}
/** The stretches of a line that run in glass, whatever they go through. */
export const lineWays = (park: FbPark, line: Pick<FbLine, 'posts' | 'ring'>): readonly { readonly i: number; readonly way: Way }[] => mouthsIn(line.posts).map((i) => ({ i, way: mouthWay(park, line, i) }))
/** The squares one of a line's mouths can stand on: a free one by the fence, or one inside it. */
export const lineMouth = (park: FbPark, c: number, own = -1): boolean => { const k = placeAt(park, c)?.kind; return k === 'pen' || k === 'herd' || takesMouth(park, c, own) }
/** A line that is being drawn, among those that stand. */
const MINE = -2
/** The tunnels of a line's cable, or the first thing wrong with one of them. */
export function lineTunnels(park: FbPark, line: Pick<FbLine, 'posts' | 'ring'>, own: number): readonly Tunnel[] | Refusal {
  const out: Tunnel[] = [], paired = new Set(mouthsIn(line.posts).flatMap((i) => [i, i + 1])), was = own < 0 ? undefined : park.lines?.find((l) => l.id === own)?.posts
  const mouthAt = (posts: readonly LinePost[], i: number): number => { const p = posts[i]; return p?.what === 'mouth' ? p.cell : -1 }
  /** The pairs of mouths that stand on it already, either way round. */
  const stood = new Set((was ? mouthsIn(was) : []).flatMap((i) => [`${mouthAt(was!, i)},${mouthAt(was!, i + 1)}`, `${mouthAt(was!, i + 1)},${mouthAt(was!, i)}`]))
  const stands = (i: number): boolean => stood.has(`${mouthAt(line.posts, i)},${mouthAt(line.posts, i + 1)}`), there = new Set(mouthsIn(line.posts).filter(stands).flatMap((i) => [i, i + 1]))
  for (const [i, p] of line.posts.entries()) if (p.what === 'mouth') {
    if (!paired.has(i)) return { code: 'glass', why: 'half', cell: p.cell }
    if (!there.has(i) && !lineMouth(park, p.cell, own)) return { code: 'glass', why: 'mouth', cell: p.cell }
  }
  for (const { i, way } of lineWays(park, line)) {
    const on = through(park, way, own, stands(i))
    if ('code' in on) return on
    // Under another's cable, or its own farther on.
    const glass = way.map(under), hung = stands(i) ? null : cableOver(park, glass, undefined, own) ?? cableOver(park, glass, lowOver(park, [{ id: MINE, posts: line.posts, ring: line.ring }]))
    if (hung) return hung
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
    const all: Tunnel[] = [], add = (way: Way, i: number, own: number): void => { const on = through(park, way, own, true); if (!('code' in on)) all.push({ ride: own, i, ...on, from: way[0]!.s, to: way.at(-1)!.s, points: way }) }
    for (const c of park.coasters ?? []) for (const { i, way } of waysIn(c.track, runFor(c)?.points ?? [])) add(way, i, c.id)
    for (const l of park.lines ?? []) for (const { i, way } of lineWays(park, l)) add(way, i, l.id)
    out = all
  }
  kept.set(park, out)
  return out
}
export const tunnelIn = (park: FbPark, key: string, but = -1): Tunnel | undefined => tunnelsOf(park).find((t) => t.place.key === key && t.ride !== but)
export const tunnelsBy = (park: FbPark, ride: number): readonly Tunnel[] => tunnelsOf(park).filter((t) => t.ride === ride)
/** Whose glass goes through the home a square is part of; '' for none that stands. */
export function glassBy(park: FbPark, cell: number): string {
  const t = tunnelsOf(park).find((x) => x.place.cells.has(cell))
  return t ? [...(park.coasters ?? []), ...(park.lines ?? [])].find((r) => r.id === t.ride)?.name ?? '' : ''
}
/** The squares under all glass that stands, but that which one of these mouths is of: a cable on its way down to its own strikes nothing. */
export function glassCells(park: FbPark, mouths: readonly number[] = [], every: readonly Tunnel[] = tunnelsOf(park)): ReadonlySet<number> {
  const all = mouths.length ? every.filter((t) => !t.points.some((p) => mouths.includes(under(p)))) : every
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
