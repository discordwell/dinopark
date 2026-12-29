/**
 * Where the rides go as they are drawn, in the site's metres: a coaster's track with its lean, a gondola's cable between its posts and a cabin
 * on it, and the room a train or a cabin takes on its way (R405). Where they go is the rules' (core/frontback); the scenes lay the art along it,
 * and whatever is drawn beside a ride keeps out of that room (rideRoom.ts).
 */
import { Vector3 } from 'three'
import type { V } from '../../assets/looks/brochure/ink.ts'
import type { TrackSpot } from '../../assets/looks/brochure/coaster/index.ts'
import { GONDOLA, wayPast, type HungAt } from '../../assets/looks/brochure/gondola/index.ts'
import { COASTER_RUN } from '../../core/data/coaster.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { cabinAt, roundFor, type CabinAt } from '../../core/frontback/cabins.ts'
import { runFor, type TrackPoint } from '../../core/frontback/coaster.ts'
import { cableM, headM, postAt, sagOf as hangs } from '../../core/frontback/line.ts'
import { H, W, linesHere, type FbLine, type FbPark } from '../../core/frontback/park.ts'

export interface Placed { readonly x: number; readonly y: number; readonly z: number; readonly facing: number }

// ------------------------------------------------------------------ a track

/** How far the track leans into a curve: as far as a rider needs not to slide, nearly. */
const LEAN = { share: 0.75, most: 0.95 }
/** A place on the track as the art wants it, `lean` in radians to the right. */
function spotAt(p: Pick<TrackPoint, 'x' | 'y' | 'h'>, dir: Vector3, lean: number): TrackSpot {
  const ahead = dir.clone().normalize(), right = new Vector3().crossVectors(ahead, new Vector3(0, 1, 0)).normalize(), up = new Vector3().crossVectors(right, ahead)
  const c = Math.cos(lean), s = Math.sin(lean), r = right.clone().multiplyScalar(c).addScaledVector(up, -s), u = up.multiplyScalar(c).addScaledVector(right, s)
  return { at: [p.x * M, p.h, p.y * M], ahead: ahead.toArray() as V, right: r.toArray() as V, up: u.toArray() as V }
}
/** Every point of a track as a place, each leaning a little less sudden than the curve begins. */
export function spotsOf(points: readonly TrackPoint[], ring: boolean): TrackSpot[] {
  const n = points.length, lean = points.map((p) => Math.max(-LEAN.most, Math.min(LEAN.most, Math.atan2(p.v * p.v * p.bend, COASTER_RUN.g) * LEAN.share)))
  return points.map((p, i) => {
    const a = points[i > 0 ? i - 1 : ring ? n - 2 : 0]!, b = points[i < n - 1 ? i + 1 : ring ? 1 : n - 1]!
    let sum = 0, of = 0
    for (let k = -4; k <= 4; k++) { const q = lean[i + k]; if (q !== undefined) { sum += q * (5 - Math.abs(k)); of += 5 - Math.abs(k) } }
    return spotAt(p, new Vector3((b.x - a.x) * M, b.h - a.h, (b.y - a.y) * M), sum / of)
  })
}

// ------------------------------------------------------------------ a cable

type Land = Pick<FbPark, 'terrain'>
export type Shape = Pick<FbLine, 'posts' | 'ring'>
export const hungOf = (land: Land, line: Shape): HungAt[] => line.posts.map((p) => { const at = postAt(p); return { x: at.x * M, z: at.y * M, y: headM(land, p) } })
export const waysOf = (hung: readonly HungAt[], ring: boolean): number[] => hung.map((h, i) => {
  const n = hung.length
  return wayPast(i > 0 ? hung[i - 1]! : ring && n > 1 ? hung[n - 1]! : null, h, i < n - 1 ? hung[i + 1]! : ring && n > 1 ? hung[0]! : null)
})
/** Metres from the middle of a line to each of its cables between two mouths: nearer together than outside, for a cabin has the glass beside it. */
export const IN_GLASS_GAUGE = 2.4
/** How much farther out its cables run past a tower at which the line turns: as far as they are from its middle between two of them, or a cabin's corner goes through the mast. */
const OUT_MOST = 2.2
/** Metres from its middle to its cables at each post of a line. */
export const gaugesOf = (line: Shape, hung: readonly HungAt[]): number[] => hung.map((h, i) => {
  const n = hung.length, a = i > 0 ? hung[i - 1]! : line.ring ? hung[n - 1]! : null, b = i < n - 1 ? hung[i + 1]! : line.ring ? hung[0]! : null, { what } = line.posts[i]!
  if (what !== 'mast' || !a || !b) return what === 'mouth' ? IN_GLASS_GAUGE : GONDOLA.gaugeM
  const turn = Math.atan2(b.x - h.x, b.z - h.z) - Math.atan2(h.x - a.x, h.z - a.z), half = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) / 2
  return GONDOLA.gaugeM * Math.min(OUT_MOST, 1 / Math.max(0.1, Math.cos(half)))
})
/** A cable's place at a post, `side` (1 out, -1 home) of the line's middle and `gauge` metres from it. */
export const beside = (h: HungAt, way: number, side: number, gauge: number): [number, number, number] => [h.x + Math.cos(way) * gauge * side, h.y, h.z - Math.sin(way) * gauge * side]

/** Metres over the ground of the cable from post `i` to post `j`, `t` of the way, as its cabins hang from it. */
export function cableY(line: Shape, hung: readonly HungAt[], i: number, j: number, t: number): number {
  const a = hung[i]!, b = hung[j]!, long = Math.hypot(a.x - b.x, a.z - b.z) / M
  return cableM({ ha: a.y, hb: b.y, long, sag: hangs(line.posts, i, long) }, line.posts[i]!.what, line.posts[j]!.what, t)
}

/** Squares to each side of a mouth over which a line's way is rounded, its glass with it, and from a mouth at which that is over. */
const ROUNDS = { by: 0.5, till: 1 } as const
/** How far to each side of a place along a line its way is taken together there, squares. */
function roundsAt(line: Shape, starts: readonly number[], s: number): number {
  let near = Infinity
  line.posts.forEach((p, i) => { if (p.what === 'mouth') near = Math.min(near, Math.abs(starts[i]! - s)) })
  return ROUNDS.by * Math.min(1, Math.max(0, (ROUNDS.till - near) / (ROUNDS.till - ROUNDS.by)))
}
/** Squares along a line at which each of its posts stands. */
function startsOf(hung: readonly HungAt[]): number[] {
  const out = [0]
  for (let i = 1; i < hung.length; i++) out.push(out[i - 1]! + Math.hypot(hung[i]!.x - hung[i - 1]!.x, hung[i]!.z - hung[i - 1]!.z) / M)
  return out
}
const TOGETHER = 4
/** Where the middle of a line runs `s` squares along it, in squares on the plan: rounded where it turns at a mouth, as its cabins go. */
export function middleAt(land: Land, line: Shape, s: number): { readonly x: number; readonly y: number } {
  const hung = hungOf(land, line), starts = startsOf(hung), by = roundsAt(line, starts, s), n = hung.length, end = starts.at(-1)!
  let x = 0, y = 0
  for (let k = -TOGETHER; k <= TOGETHER; k++) {
    const at = Math.min(end, Math.max(0, s + (by * k) / TOGETHER))
    let i = 0
    while (i < n - 2 && at > starts[i + 1]!) i++
    const t = (at - starts[i]!) / Math.max(1e-6, starts[i + 1]! - starts[i]!), a = hung[i]!, b = hung[i + 1]!
    x += a.x + (b.x - a.x) * t
    y += a.z + (b.z - a.z) * t
  }
  return { x: x / (2 * TOGETHER + 1) / M, y: y / (2 * TOGETHER + 1) / M }
}

/** Where the wheels of a mouth stand, and the way they look: on the rounded way. */
export function mouthAt(land: Land, line: Shape, hung: readonly HungAt[], i: number): readonly [HungAt, number] {
  const s = startsOf(hung)[i]!, p = middleAt(land, line, s), a = middleAt(land, line, s - 0.1), b = middleAt(land, line, s + 0.1)
  return [{ x: p.x * M, z: p.y * M, y: hung[i]!.y }, Math.atan2(b.x - a.x, b.y - a.y)]
}

/** Squares past a mouth its glass may go on (core/frontback/tunnel.ts). */
const PAST_MOUTH = 3
/** Squares to each side of a post over which a cabin turns to the way it goes on. */
const TURNS = 0.22
/** Where a cabin hangs from its cable, and the way it looks. */
export function cabinPlace(land: Land, line: Shape, at: Pick<CabinAt, 's' | 'way' | 'stand' | 'turns' | 't'>): Placed {
  if (at.stand !== null || !line.posts.some((p) => p.what === 'mouth')) return hangsAt(land, line, at)
  const starts = startsOf(hungOf(land, line)), by = roundsAt(line, starts, at.s)
  if (by <= 0) return hangsAt(land, line, at)
  const all = Array.from({ length: 2 * TOGETHER + 1 }, (_, k) => hangsAt(land, line, { ...at, s: Math.min(starts.at(-1)!, Math.max(0, at.s + (by * (k - TOGETHER)) / TOGETHER)) }))
  const mean = (of: (p: Placed) => number): number => all.reduce((n, p) => n + of(p), 0) / all.length, a = all[0]!, b = all.at(-1)!, w = at.way
  return { x: mean((p) => p.x), y: hangsAt(land, line, at).y, z: mean((p) => p.z), facing: Math.atan2((b.x - a.x) * w, (b.z - a.z) * w) }
}
/** What every cabin of a line asks of its posts, kept while they and the ground they stand on are the same: each of forty had it worked out afresh, every frame. */
const hangs_ = new WeakMap<Shape['posts'], { readonly terrain: Land['terrain']; readonly ring: boolean; readonly hung: readonly HungAt[]; readonly ways: readonly number[]; readonly gauges: readonly number[] }>()
function hangsOf(land: Land, line: Shape): { readonly hung: readonly HungAt[]; readonly ways: readonly number[]; readonly gauges: readonly number[] } {
  const had = hangs_.get(line.posts)
  if (had?.terrain === land.terrain && had.ring === line.ring) return had
  const hung = hungOf(land, line), out = { terrain: land.terrain, ring: line.ring, hung, ways: waysOf(hung, line.ring), gauges: gaugesOf(line, hung) }
  hangs_.set(line.posts, out)
  return out
}
function hangsAt(land: Land, line: Shape, at: Pick<CabinAt, 's' | 'way' | 'stand' | 'turns' | 't'>): Placed {
  const { hung, ways, gauges } = hangsOf(land, line), n = hung.length
  if (at.stand !== null && at.turns) {
    // Round the wheel at the line's end: in on one side, a stand, out on the other.
    const h = hung[at.stand]!, way = ways[at.stand]!, first = at.stand === 0
    const u = at.t < 0.3 ? at.t / 0.3 * 0.5 : at.t > 0.7 ? 0.5 + ((at.t - 0.7) / 0.3) * 0.5 : 0.5, a = Math.PI * u
    const across = first ? -Math.cos(a) : Math.cos(a), ahead = first ? -Math.sin(a) : Math.sin(a), g = GONDOLA.gaugeM
    return { x: h.x + (Math.cos(way) * across + Math.sin(way) * ahead) * g, y: h.y, z: h.z + (-Math.sin(way) * across + Math.cos(way) * ahead) * g, facing: first ? way + Math.PI - a : way - a }
  }
  let s = at.s, i = 0
  const long = (k: number): number => Math.hypot(hung[k]!.x - hung[(k + 1) % n]!.x, hung[k]!.z - hung[(k + 1) % n]!.z) / M
  const spans = line.ring ? n : n - 1
  while (i < spans - 1 && s > long(i)) { s -= long(i); i++ }
  const j = (i + 1) % n, t = Math.min(1, Math.max(0, s / Math.max(1e-6, long(i))))
  const on = (k: number): [number, number, number] => beside(hung[k]!, ways[k]!, at.way, gauges[k]!), looks = (k: number): number => { const p = on(k), q = on((k + 1) % n); return Math.atan2(q[0] - p[0], q[2] - p[2]) }
  const a = on(i), b = on(j)
  let facing = looks(i)
  // It turns as it goes by a post, not all at once.
  const turns = (to: number, d: number): void => { if (d < TURNS) facing += Math.atan2(Math.sin(looks(to) - facing), Math.cos(looks(to) - facing)) * 0.5 * (1 - d / TURNS) }
  if (line.ring || i > 0) turns((i - 1 + n) % n, t * long(i))
  if (line.ring || i < spans - 1) turns(j, (1 - t) * long(i))
  // The two cables stay between the walls of their glass as far as that may go on past a mouth, and part after it.
  const held = Math.min(PAST_MOUTH, long(i) * 0.7) / Math.max(1e-6, long(i)), from = line.posts[i]!.what === 'mouth', to = line.posts[j]!.what === 'mouth'
  const u = from === to ? t : from ? Math.max(0, (t - held) / (1 - held)) : Math.min(1, t / (1 - held)), p = hung[i]!, q = hung[j]!
  const beyond = (mid: number, next: number, one: number, other: number): number => mid + (next - mid) * t + (one - mid) * (1 - u) + (other - next) * u
  return { x: beyond(p.x, q.x, a[0], b[0]), y: cableY(line, hung, i, j, t), z: beyond(p.z, q.z, a[2], b[2]), facing: at.way > 0 ? facing : facing + Math.PI }
}

// ------------------------------------------------------------------ the room they take

/** Metres to each side of the middle of its track, from over the rails to over the riders' heads; and of a cabin, from its floor to its roof, from the cable down. */
export const ROOM = { train: { wide: 1.45, from: 0.5, to: 2.7 }, cabin: { wide: 1.9, from: -3.85, to: -1.05 }, long: 1 } as const

/** A stretch of a ride's room, two metres long: a box about `at`, by its own right, up and ahead, `half` as large each way. */
export interface Slot { readonly ride: number; /** Squares along it. */ readonly s: number; readonly at: Vector3; readonly x: Vector3; readonly y: Vector3; readonly z: Vector3; readonly half: Vector3; /** It is in glass here. */ readonly glass?: true }
const slot = (ride: number, s: number, foot: Vector3, x: Vector3, y: Vector3, z: Vector3, room: { readonly wide: number; readonly from: number; readonly to: number }, glass = false): Slot =>
  ({ ride, s, at: foot.clone().addScaledVector(y, (room.from + room.to) / 2), x, y, z, half: new Vector3(room.wide, (room.to - room.from) / 2, ROOM.long), ...(glass ? { glass: true as const } : {}) })

function trackSlots(ride: number, c: Parameters<typeof runFor>[0]): Slot[] {
  const run = runFor(c), out: Slot[] = []
  if (!run) return out
  const spots = spotsOf(run.points, run.whole)
  for (let i = 1; i < spots.length; i++) {
    const a = spots[i - 1]!, b = spots[i]!, from = new Vector3(...a.at), to = new Vector3(...b.at), n = Math.max(1, Math.ceil(from.distanceTo(to) / (2 * ROOM.long)))
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n, mix = (p: V, q: V): Vector3 => new Vector3(...p).lerp(new Vector3(...q), t).normalize()
      const z = mix(a.ahead, b.ahead), y = mix(a.up, b.up), x = new Vector3().crossVectors(y, z).normalize()
      out.push(slot(ride, run.points[i - 1]!.s + (run.points[i]!.s - run.points[i - 1]!.s) * t, from.clone().lerp(to, t), x, y, z, ROOM.train, run.points[i]!.glass))
    }
  }
  return out
}
function cableSlots(park: FbPark, l: FbLine): Slot[] {
  // Where a cabin is through one whole round, half a tick at a time.
  const round = roundFor(park, l), out: Slot[] = [], up = new Vector3(0, 1, 0), mouths = l.posts.some((p) => p.what === 'mouth')
  let last: Vector3 | null = null
  for (let t = 0; t < round.ticks; t += 0.25) {
    const c = cabinAt(round, l, 0, t), p = cabinPlace(park, l, c), at = new Vector3(p.x, p.y, p.z)
    if (last && last.distanceTo(at) < 1.6) continue
    last = at
    // Of a line from zone to zone only what is over this ground, or just beside it.
    if (at.x < -M || at.z < -M || at.x > (W + 1) * M || at.z > (H + 1) * M) continue
    const z = new Vector3(Math.sin(p.facing), 0, Math.cos(p.facing))
    out.push(slot(l.id, c.s, at, new Vector3().crossVectors(up, z), up, z, ROOM.cabin, mouths && p.y < 7.5))
  }
  return out
}

const trackKept = new WeakMap<object, readonly Slot[]>(), cableKept = new WeakMap<object, { readonly terrain: FbPark['terrain']; readonly slots: readonly Slot[] }>()
/** The room of every ride that stands, as boxes one after another along its way. */
export function slotsOf(park: FbPark): readonly Slot[] {
  return [
    ...(park.coasters ?? []).flatMap((c) => { let s = trackKept.get(c.track); if (!s) trackKept.set(c.track, (s = trackSlots(c.id, c))); return s }),
    ...linesHere(park).flatMap((l) => { let s = cableKept.get(l.posts); if (s?.terrain !== park.terrain) cableKept.set(l.posts, (s = { terrain: park.terrain, slots: cableSlots(park, l) })); return s!.slots }),
  ]
}
