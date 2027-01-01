/**
 * Where a glass tunnel could go (R351), for the hand to propose: every way through a place from one side of its fence to another or the
 * same, and of those the one the player points at. A gondola's is a straight line between two mouths; a coaster's is laid of the track's
 * own pieces, and with it come the pieces that take the track to the fence. Where nobody walks outside it the ride goes in on the ground;
 * where a walk or a lane lies there it comes in over that and down inside the glass.
 */
import { COASTER, COASTER_CLEAR } from '../data/coaster.ts'
import { LINE } from '../data/gondola.ts'
import { TUNNEL } from '../data/tunnel.ts'
import type { Refusal } from './actions.ts'
import { SHAPES, WAY, endOf, longOf, metresOf, runFor } from './coaster.ts'
import { needsAt, stationCells } from './coasterAct.ts'
import { footOf, goesOn, headOf, stands, wayTo, waysToAny, type Half } from './coasterWay.ts'
import { cableFault, postCells, postFault, reaches, sharpAt, squaresInReach } from './lineAct.ts'
import { postAt } from './line.ts'
import { towersToward } from './lineWay.ts'
import { H, KIND, W, cellOf, xOf, yOf, type FbPark, type LinePost, type TrackNode, type Way8 } from './park.ts'
import { lineTunnels, placesOf, takesMouth, trackTunnels, tunnelIn, type Place } from './tunnel.ts'

type At = { readonly x: number; readonly y: number }
const gap = (a: At, b: At): number => Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y))
const midOf = (c: number): At => ({ x: xOf(c) + 0.5, y: yOf(c) + 0.5 })
/** Squares off a place the pointer may be and still mean it. */
const NEAR = 1.6
/** The place under the pointer, or a step from it: somebody's home before a pool. */
export function placeBy(park: FbPark, at: At): Place | null {
  const places = placesOf(park), under = places.get(cellOf(Math.floor(at.x), Math.floor(at.y)))
  if (under) return under
  let best: Place | null = null, d = NEAR
  for (let y = Math.floor(at.y - NEAR); y <= at.y + NEAR; y++) for (let x = Math.floor(at.x - NEAR); x <= at.x + NEAR; x++) {
    const c = cellOf(x, y), p = c < 0 ? undefined : places.get(c)
    if (!p) continue
    const dx = Math.max(x - at.x, 0, at.x - x - 1), dy = Math.max(y - at.y, 0, at.y - y - 1), off = Math.sqrt(dx * dx + dy * dy) + (p.lives ? 0 : 0.8)
    if (off < d) { d = off; best = p }
  }
  return best
}
/** Why nothing can go through a place at all, or null. */
export function placeFault(park: FbPark, place: Place | null, cell: number, own: number): Refusal | null {
  if (!place) return { code: 'glass', why: 'none', cell }
  if (place.kind !== 'water' && tunnelIn(park, place.key, own)) return { code: 'glass', why: 'taken', cell }
  return null
}

/** A place this large is looked at about the pointer only: a river is long. */
const LARGE = 36
/** The squares round a place on which `takes` says yes, and with `rim` those just inside it. */
function round(place: Place, about: At, takes: (c: number) => boolean, rim = false): number[] {
  const out: number[] = [], r = place.cells.size > LARGE ? TUNNEL.most + 2 : 40
  for (let y = Math.max(0, Math.floor(about.y - r)); y <= Math.min(H - 1, about.y + r); y++) for (let x = Math.max(0, Math.floor(about.x - r)); x <= Math.min(W - 1, about.x + r); x++) {
    const c = cellOf(x, y), inside = place.cells.has(c)
    if (inside && !rim) continue
    let by = false
    for (let dy = -1; dy <= 1 && !by; dy++) for (let dx = -1; dx <= 1 && !by; dx++) { const n = cellOf(x + dx, y + dy); by = n >= 0 && place.cells.has(n) !== inside }
    if (by && takes(c)) out.push(c)
  }
  return out
}

// ------------------------------------------------------------------ a cable's

const mouthsAt = (park: FbPark, place: Place, at: At, own: number, already: readonly LinePost[] = []): number[] =>
  round(place, at, (c) => !postFault(park, { what: 'mouth', cell: c }, own, already), place.kind === 'pen' || place.kind === 'herd')
/** The squares a mouth can stand on by the home at the pointer. */
export function waysAcross(park: FbPark, at: At, own: number): readonly number[] {
  const place = placeBy(park, at)
  return place && !placeFault(park, place, 0, own) ? mouthsAt(park, place, at, own).filter((c) => !place.cells.has(c)) : []
}
/** Squares from a mouth at most a tower stands that is set for its sake: the cable has to come down steeply over a walk. */
const SERVES = 4.6
const serversKept = new WeakMap<FbPark, Map<string, readonly LinePost[]>>()
/** The towers, low before high and near before far, from which a cable comes down to a mouth clear of whoever walks outside the fence. */
function serversOf(park: FbPark, mouth: number, own: number): readonly LinePost[] {
  let of = serversKept.get(park)
  if (!of) serversKept.set(park, (of = new Map()))
  const key = `${mouth}:${own}`
  let out = of.get(key)
  if (out) return out
  const m: LinePost = { what: 'mouth', cell: mouth }, at = midOf(mouth), all: { post: LinePost; rank: number }[] = []
  for (let y = Math.max(0, Math.floor(at.y - SERVES)); y <= Math.min(H - 1, at.y + SERVES); y++) for (let x = Math.max(0, Math.floor(at.x - SERVES)); x <= Math.min(W - 1, at.x + SERVES); x++) {
    const cell = cellOf(x, y), far = gap(at, midOf(cell))
    if (far > SERVES || (park.kind[cell] !== KIND.free && !(own >= 0 && park.owner[cell] === own))) continue
    for (const high of [false, true]) {
      const post: LinePost = { what: 'mast', cell, high }
      if (postFault(park, post, own) || cableFault(park, post, m, own)) continue
      all.push({ post, rank: far + (high ? 1.5 : 0) })
      break
    }
  }
  of.set(key, (out = all.sort((p, q) => p.rank - q.rank).map((x) => x.post)))
  return out
}
/** Pairs of mouths tried, and those among them to which more than one tower is looked for. With 40 tried, 16 of 2070 stations near a pen were told that there is no way in, and each had one; with 80 none (2027-01-01). */
const PAIRS = { most: 100, far: 10 } as const
/** The two mouths, and the towers to the first of them, that bring a cable from `last` through the place at the pointer; or why none does. */
export function mouthsTo(park: FbPark, last: LinePost, at: At, high: boolean, own: number, already: readonly LinePost[]): { readonly add: readonly LinePost[] } | Refusal {
  const cell = cellOf(Math.floor(at.x), Math.floor(at.y)), place = placeBy(park, at), no = placeFault(park, place, cell, own)
  if (no || !place) return no!
  const mouths = mouthsAt(park, place, at, own, already), from = postAt(last), found: { a: number; b: number; rank: number }[] = [], taken = new Set(already.flatMap(postCells))
  let long = false, hung: Refusal | null = null
  for (const a of mouths) for (const b of mouths) {
    if (a === b) continue
    const p = midOf(a), q = midOf(b), l = gap(p, q), within = (place.cells.has(a) ? 1 : 0) + (place.cells.has(b) ? 1 : 0)
    if (l < 2 - 0.5 * within || l > LINE.reach) continue
    if (l + within > TUNNEL.most + 2.2) { long = true; continue }
    // Nearest the pointer, and rather in on the side the cable comes from; a mouth inside the fence only where none stands outside.
    const t = Math.min(1, Math.max(0, ((at.x - p.x) * (q.x - p.x) + (at.y - p.y) * (q.y - p.y)) / (l * l))), off = gap(at, { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t })
    if (off > 2.2) continue
    found.push({ a, b, rank: off * 2.2 + gap(from, p) * 0.5 - gap(from, q) * 0.22 + within * 0.5 })
  }
  found.sort((x, y) => x.rank - y.rank || x.a - y.a || x.b - y.b)
  // Somewhere the cable can go on to from there, without turning more sharply than a cabin does.
  const serves = (c: number, but: readonly LinePost[], A: LinePost, B: LinePost): LinePost | undefined => serversOf(park, c, own).find((t) => t.what === 'mast' && !taken.has(t.cell) && !but.some((x) => x.what !== 'station' && x.cell === t.cell) && !sharpAt(A, B, t))
  const goes = (A: LinePost, B: LinePost, way: readonly LinePost[]): boolean => {
    const seq = [...already.filter((p) => p !== last).slice(-1), last, ...way, A, B]
    if (seq.some((p, i) => i > 1 && sharpAt(seq[i - 2]!, seq[i - 1]!, p))) return false
    const all = lineTunnels(park, { posts: [last, ...way, A, B], ring: false }, own)
    if ('code' in all) { if (all.code === 'glass' && all.why === 'long') long = true; if (all.code === 'glass' && all.why === 'cable') hung ??= all; return false }
    return all.length === 1 && all[0]!.place.key === place.key && serves((B as { cell: number }).cell, [...way, A], A, B) !== undefined
  }
  let tries = 0
  for (const { a, b } of found) {
    if (++tries > PAIRS.most) break
    const A: LinePost = { what: 'mouth', cell: a }, B: LinePost = { what: 'mouth', cell: b }
    if (reaches(last, A) && !cableFault(park, last, A, own)) { if (goes(A, B, [])) return { add: [A, B] }; continue }
    // By one tower more, that stands where the cable comes down right; or by as many as the way there takes.
    const by = serversOf(park, a, own).filter((t) => t.what === 'mast' && !taken.has(t.cell)).slice(0, 14)
    const near = by.filter((t) => reaches(last, t) && !cableFault(park, last, t, own)).sort((p, q) => gap(from, postAt(p)) - gap(from, postAt(q)))[0]
    if (near && goes(A, B, [near])) return { add: [near, A, B] }
    if (near || tries > PAIRS.far || !by[0]) continue
    const way = towersToward(park, last, by[0], high, own, [...already, A, B])
    if (way && goes(A, B, [...way, by[0]])) return { add: [...way, by[0], A, B] }
  }
  return hung ?? { code: 'glass', why: found.length ? 'reach' : long ? 'long' : 'mouth', cell }
}

// ------------------------------------------------------------------ a track's

/** A way through a place laid of the track's pieces: from the middle of a square outside at one of `ups`, along the ground inside, to the middle of another outside. */
interface Run { readonly cell: number; readonly way: Way8; readonly ups: readonly number[]; readonly inside: readonly TrackNode[]; readonly out: { readonly cell: number; readonly way: Way8; readonly ups: readonly number[] }; readonly over: readonly At[]; readonly bends: number; readonly long: number }
const runsKept = new WeakMap<FbPark, Map<string, readonly Run[]>>()
/** Pieces of one at most, and the steps a track comes in from and goes out to: 0 on the ground. */
const PIECES = 4, IN = [0, 2, 3, 4], OUT = [0, 2, 3]
/** Of a piece a square long that lies level at both ends, how much of its fall is behind it where it leaves the square it began in, but for that square's very edge. */
const FALLEN = 0.381
/** The heights at which a track may pass from the middle of a square outside into a place, or out of it. */
function heightsAt(park: FbPark, c: number, own: number, ends: ReadonlySet<number>, of: readonly number[]): number[] {
  if (ends.has(c)) return []
  const need = needsAt(park, c, own)
  if ('code' in need) return []
  // Nobody walks there: low, or on the ground.
  const free = need.m < COASTER_CLEAR.path
  return of.filter((up) => (up === 0 ? takesMouth(park, c, own) : metresOf(up) - (metresOf(up) - metresOf(0)) * FALLEN >= need.m) && (up === 0 || !free || up === 2))
}
function runsThrough(park: FbPark, place: Place, about: At, own: number, station: ReadonlySet<number>): readonly Run[] {
  let of = runsKept.get(park)
  if (!of) runsKept.set(park, (of = new Map()))
  const large = place.cells.size > LARGE, key = `${place.key}:${own}:${[...station][0]}:${large ? `${Math.floor(about.x)},${Math.floor(about.y)}` : ''}`
  let out = of.get(key)
  if (out) return out
  const all: Run[] = [], centre = large ? about : midOf([...place.cells][place.cells.size >> 1]!), ins = new Map<number, number[]>(), outs = new Map<number, number[]>()
  for (const c of round(place, centre, () => true)) { ins.set(c, heightsAt(park, c, own, station, IN)); outs.set(c, heightsAt(park, c, own, station, OUT)) }
  const open = (c: number): boolean => park.kind[c] === KIND.free || (own >= 0 && park.owner[c] === own)
  for (const [c, ups] of ins) if (ups.length) for (let w = 0; w < 8; w++) {
    const best = new Map<number, number>()
    const go = (from: TrackNode, inside: readonly TrackNode[], long: number, over: readonly At[], bends: number): void => {
      for (const shape of SHAPES[from.way]!) {
        const flat = endOf(from, shape), whole = long + longOf(from.way, shape)
        if (!flat || whole > TUNNEL.most + 1) continue
        const home = place.cells.has(flat.cell), exit = home ? null : outs.get(flat.cell)
        if (!home && !exit?.length) continue
        if (home && inside.length + 2 > PIECES) continue
        const foot = footOf(from.way, shape).map((f) => cellOf(xOf(from.cell) + f.dx, yOf(from.cell) + f.dy))
        if (!foot.every((q) => q >= 0 && (place.cells.has(q) || q === c || q === flat.cell || open(q)))) continue
        const turns = bends + Math.abs(shape.by) + (shape.kind === 'shift' ? 1 : 0), k = flat.cell * 8 + flat.way
        if ((best.get(k) ?? Infinity) <= whole + turns * 0.3 + 1e-9) continue
        best.set(k, whole + turns * 0.3)
        const passed = [...over, ...foot.filter((q) => place.cells.has(q)).map(midOf)]
        if (home) { go({ ...flat, up: 0 }, [...inside, { ...flat, up: 0, glass: true }], whole, passed, turns); continue }
        // Straight from one side to the other without a place to come down on: only along the ground.
        const low = inside.length ? { ups, out: exit! } : { ups: ups.filter((u) => u === 0), out: exit!.filter((u) => u === 0) }
        if (flat.cell === c || !low.ups.length || !low.out.length || !passed.length) continue
        all.push({ cell: c, way: w as Way8, ups: low.ups, inside, out: { cell: flat.cell, way: flat.way, ups: low.out }, over: passed, bends: turns, long: whole })
      }
    }
    go({ cell: c, way: w as Way8, up: 0 }, [], 0, [], 0)
  }
  of.set(key, (out = all))
  return out
}

/** The squares a tunnel through the place at the pointer can come out on, for the plan to ring. */
export function waysOut(park: FbPark, h: Half, at: At): readonly number[] {
  const own = h.of ?? -1, place = placeBy(park, at)
  return place && !placeFault(park, place, 0, own) ? [...new Set(runsThrough(park, place, at, own, new Set(stationCells(h.station))).map((r) => r.out.cell))] : []
}

const keyOf = (cell: number, way: number, up: number): number => (cell * 8 + way) * 12 + up
interface Reach { readonly ways: ReadonlyMap<number, readonly TrackNode[]>; readonly tried: Map<Run, readonly TrackNode[] | Refusal | null> }
const reachKept = new WeakMap<readonly TrackNode[], { readonly key: string; readonly park: FbPark; readonly reach: Reach }>()
/** How the track gets to every way into a place from where it ends: worked out once, however the pointer moves over it. */
function reachOf(park: FbPark, h: Half, place: Place, runs: readonly Run[], at: At): Reach {
  const key = `${place.key}:${h.station.corner}:${h.after.length}:${place.cells.size > LARGE ? `${Math.floor(at.x)},${Math.floor(at.y)}` : ''}`, kept = reachKept.get(h.before)
  if (kept && kept.key === key && kept.park === park) return kept.reach
  const ends = new Map<number, TrackNode[]>(), seen = new Set<number>()
  for (const r of runs) for (const up of r.ups) { const k = keyOf(r.cell, r.way, up); if (!seen.has(k)) { seen.add(k); ends.set(r.cell, [...(ends.get(r.cell) ?? []), { cell: r.cell, way: r.way, up }]) } }
  const head = headOf(h), ways = new Map<number, readonly TrackNode[]>()
  // From the very square it stands on, too.
  for (const e of ends.get(head.cell) ?? []) if (e.way === head.way && e.up === head.up && head.up > 0) ways.set(keyOf(e.cell, e.way, e.up), [])
  for (const [k, way] of waysToAny(park, h, ends, Math.min(COASTER.up.most, Math.max(2, Math.min(5, head.up))))) if (!ways.has(k)) ways.set(k, way)
  const reach: Reach = { ways, tried: new Map() }
  reachKept.set(h.before, { key, park, reach })
  return reach
}
/** Ways in tried whole at one asking. */
const FRESH = 9
/** The pieces that bring a track to the fence, through the place at the pointer and out of it; or why none do. */
export function glassTo(park: FbPark, h: Half, at: At): readonly TrackNode[] | Refusal {
  const own = h.of ?? -1, cell = cellOf(Math.floor(at.x), Math.floor(at.y)), place = placeBy(park, at), no = placeFault(park, place, cell, own)
  if (no || !place) return no!
  if (place.kind !== 'water' && [...h.before, ...h.after].some((n) => n.glass && place.cells.has(n.cell))) return { code: 'glass', why: 'taken', cell }
  const runs = runsThrough(park, place, at, own, new Set(stationCells(h.station)))
  if (!runs.length) return { code: 'glass', why: 'mouth', cell }
  const { ways, tried } = reachOf(park, h, place, runs, at), head = midOf(headOf(h).cell), inside = place.cells.has(cell)
  const ranked = runs.flatMap((r) => {
    const up = r.ups.filter((u) => ways.has(keyOf(r.cell, r.way, u))).sort((a, b) => ways.get(keyOf(r.cell, r.way, a))!.length - ways.get(keyOf(r.cell, r.way, b))!.length)[0]
    if (up === undefined) return []
    const off = inside ? r.over.reduce((d, p) => Math.min(d, gap(p, at)), Infinity) : gap(midOf(r.out.cell), at)
    // Where he points; then by the plainest way to it and through it, and out on the far side.
    return [{ r, up, rank: off * 2 + ways.get(keyOf(r.cell, r.way, up))!.length * 0.5 + gap(head, midOf(r.cell)) * 0.3 - gap(midOf(r.cell), midOf(r.out.cell)) * 0.25 + r.bends * 0.35 + r.inside.length * 0.15 }]
  }).sort((a, b) => a.rank - b.rank)
  // What was tried is kept, and who asks again of the same place goes on from there.
  let fresh = 0, hung: Refusal | null = null
  for (const { r, up } of ranked) {
    let add = tried.get(r)
    if (add === undefined) {
      if (++fresh > FRESH) break
      tried.set(r, (add = whole(park, h, r, ways.get(keyOf(r.cell, r.way, up))!)))
    }
    if (add && 'code' in add) hung ??= add
    else if (add) return add
  }
  // Where nothing but somebody's cable is in the way, that is said: "come from farther off" would be looked for in vain (day-4, D120).
  return hung ?? { code: 'glass', why: 'reach', cell }
}
/** One way in, through and out that stands as it is and from which the track can go on; as low out of it as may be. */
function whole(park: FbPark, h: Half, r: Run, to: readonly TrackNode[]): readonly TrackNode[] | Refusal | null {
  let hung: Refusal | null = null
  for (const up of r.out.ups) {
    const add = [...to, ...r.inside, { cell: r.out.cell, way: r.out.way, up, glass: true as const }], track = [...h.before, ...add], run = runFor({ station: h.station, track })
    const glass = run && trackTunnels(park, track, run.points, h.of ?? -1)
    if (glass && 'code' in glass) { if (glass.code === 'glass' && glass.why === 'cable') hung ??= glass; continue }
    if (stands(park, h, add) && goesOn(park, { ...h, before: track }, 1)) return add
  }
  return hung
}

// ------------------------------------------------------------------ and where from, when not from here

/** Places tried for that, and how many are enough. */
const FROM = { tries: 28, most: 5, apart: 2.5, back: 4 } as const
/**
 * The squares the track can be led to first so that from there it goes in by glass where he points: "start farther away" had been the word from three sides of a pen, and none which way (a newcomer, 2027-01-01). Each is tried
 * whole: the way there as the hand lays it, and the tunnel after it. One at a step, for they take some thousandths of a second; the nearest to the track's end first, and none close to another.
 */
export function* leadsIn(park: FbPark, h: Half, at: At, wish: number): Generator<void, readonly number[]> {
  const place = placeBy(park, at), own = h.of ?? -1, out: number[] = []
  if (!place || placeFault(park, place, 0, own)) return out
  // First whether it does not get in from here after all: a pointer that passes has some ways in tried and no more (`FRESH`), and "cannot get in here" had been said with others left that it does by.
  for (let tried = -1; ; ) {
    if (Array.isArray(glassTo(park, h, at))) return out
    const now = reachKept.get(h.before)?.reach.tried.size ?? 0
    if (now === tried) break
    tried = now
    yield
  }
  const head = midOf(headOf(h).cell), before = new Set<number>()
  for (const r of runsThrough(park, place, at, own, new Set(stationCells(h.station)))) for (let k = 1; k <= FROM.back; k++) { const c = cellOf(xOf(r.cell) - WAY[r.way]![0] * k, yOf(r.cell) - WAY[r.way]![1] * k); if (c >= 0 && park.kind[c] === KIND.free && !place.cells.has(c)) before.add(c) }
  yield
  const all = [...before].sort((a, b) => gap(midOf(a), head) - gap(midOf(b), head) || a - b), tried: number[] = []
  for (const c of all) {
    if (out.length >= FROM.most || tried.length >= FROM.tries) break
    if (gap(midOf(c), head) < 1.5 || tried.some((t) => gap(midOf(t), midOf(c)) < 1.5) || out.some((o) => gap(midOf(o), midOf(c)) < FROM.apart)) continue
    tried.push(c)
    const way = wayTo(park, h, c, wish)
    yield
    if (way?.length && Array.isArray(glassTo(park, { ...h, before: [...h.before, ...way] }, at))) out.push(c)
    yield
  }
  return out
}
/** The same of a cable: the tower, one cable on, from which it goes in there; null where none of the nearest does. */
export function* towerIn(park: FbPark, posts: readonly LinePost[], at: At, own: number): Generator<void, LinePost | null> {
  const last = posts.at(-1)!, tried: LinePost[] = []
  for (const cell of squaresInReach(park, last, false, own, posts).sort((a, b) => gap(midOf(a), at) - gap(midOf(b), at) || a - b)) {
    const post: LinePost = { what: 'mast', cell, high: false }
    if (tried.some((t) => gap(postAt(t), midOf(cell)) < 1.5)) continue
    if (tried.push(post) > FROM.tries) break
    if (!('code' in mouthsTo(park, post, at, false, own, [...posts, post]))) return post
    yield
  }
  return null
}
