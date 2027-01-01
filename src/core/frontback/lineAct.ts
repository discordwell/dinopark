/**
 * The act `line` (11 section 2, R288): a gondola built whole from what the hand has drawn, changed, coloured, priced, and
 * the last of it taken back. The hand asks these same functions before the click, so nothing is refused that it has not
 * said: where a post can stand (`postFault`), how far the next can be (`reaches`), what the cable clears (`cableFault`).
 */
import { CABIN_KINDS, CABIN_ROUND, LINE, LINE_CABINS, LINE_DRAW, LINE_INKS, LINE_NAME_MAX, LINE_TUNES, ROOF_M, type CabinKind, type LineInk, type LineTune } from '../data/gondola.ts'
import { FOOTBRIDGE, type Tag } from '../data/frontBack.ts'
import { cachedField, lay, type Laid, type Outcome, type Refusal } from './actions.ts'
import { cabinsFirst, cabinsMost, elsewhere, goesOut, headM, lineById, onRidge, passesOf, postAt, readLine, readLines, ropeOf, ropeAt, spanOf, type Drawn } from './line.ts'
import { H, KIND, TURNS, W, buildingById, cellOf, cheb, draftOf, endsOf, openTo, inParcel, isLane, isPath, isSolid, linesHere, penEnds, squareCells, xOf, yOf, type Draft, type FbLine, type FbPark, type GoneOn, type LineBack, type LinePost, type Turn } from './park.ts'
import { TUNNEL } from '../data/tunnel.ts'
import { CABIN_CLEAR, besideCorner, crossedBy } from './coasterAct.ts'
import { bridgesOf } from './bridge.ts'
import { OVER_GLASS, cabinsAt, floorsOf, glassUp, passedOf, trackOver, wayDownOver } from './overhead.ts'
import { prune, routeTo } from './ways.ts'
import { COASTER_CLEAR } from '../data/coaster.ts'
import { glassCells, lineMouth, lineTunnels, lineWays, mouthsIn, placeAt, tunnelsBy, wornNow, type Tunnel } from './tunnel.ts'
import { plantedOn, setOut } from './pieces.ts'

/** What the player may set on a standing line; the colours, the name and the tune cost nothing and change no number. */
export interface LineSet {
  readonly name?: string
  readonly ink?: Partial<FbLine['ink']>
  readonly tune?: LineTune
  readonly fareM?: number
  readonly cabins?: number
  readonly cabin?: CabinKind
  readonly theme?: Tag | null
  /** The blinds of its glass down for today, or up again (R351). */
  readonly blinds?: boolean
  /** Opened: guests may ride from now on. */
  readonly open?: true
}
export type LineAction =
  /** Built (`id` null) or changed: the whole line as it is to stand. */
  | { readonly type: 'line'; readonly do: 'lay'; readonly id: number | null; readonly posts: readonly LinePost[]; readonly ring: boolean; readonly set?: LineSet; /** It was a line of another zone's (GoneOn): for the island, which lays those that go from zone to zone. */ readonly home?: GoneOn['home'] }
  | { readonly type: 'line'; readonly do: 'set'; readonly id: number; readonly set: LineSet }
  /** The last thing done to a line, undone whole: the money, the posts, all of it. */
  | { readonly type: 'line'; readonly do: 'back' }

/** The ground a post stands on: none of this one where it stands elsewhere. */
export const postCells = (p: LinePost): readonly number[] => (elsewhere(p) ? [] : p.what === 'station' ? squareCells(p.corner, LINE.side) ?? [] : [p.cell])
/** The ground a line stands on, all of it. */
export const lineCells = (line: Pick<FbLine, 'posts'>): number[] => line.posts.flatMap(postCells)

/** The two cells before the side a station faces: its door is one of them. */
export function doorsOfStation(corner: number, turn: Turn): readonly number[] {
  const { front } = endsOf(corner, LINE.side, turn)
  const x = xOf(corner), y = yOf(corner)
  const other = turn === 'north' ? cellOf(x, y - 1) : turn === 'south' ? cellOf(x, y + LINE.side) : turn === 'east' ? cellOf(x + LINE.side, y) : cellOf(x - 1, y)
  return [front, other].filter((c) => c >= 0)
}

/** Metres of what of a gondola stands on a square, for a track that passes over it. */
export const LINE_STANDS = { station: 23, low: 18, high: 30 } as const
export const standsM = (p: LinePost): number => (p.what === 'mast' ? (p.high ? LINE_STANDS.high : LINE_STANDS.low) : LINE_STANDS.station)
/** The same where it stands: a tower on a ridge has that under it. */
export const standsOn = (park: Pick<FbPark, 'terrain'>, p: LinePost): number => standsM(p) + (p.what === 'mast' && onRidge(park, p) ? LINE.ridgeM : 0)
/** The least of a straight way on, as the cosine of its turn, that a cable has at a mouth and at a tower: a cabin that turned more sharply went through the glass beside it, or the mast (R405). */
const TURNS_BY = { mouth: 0.26, mast: -0.35 } as const
/** Whether a line that comes from `a` and goes on to `b` turns more sharply at the post between them than a cabin can. */
export function sharpAt(a: LinePost, post: LinePost, b: LinePost): boolean {
  if (post.what === 'station') return false
  const p = postAt(a), m = postAt(post), q = postAt(b), x1 = m.x - p.x, y1 = m.y - p.y, x2 = q.x - m.x, y2 = q.y - m.y
  return x1 * x2 + y1 * y2 < TURNS_BY[post.what] * Math.sqrt((x1 * x1 + y1 * y1) * (x2 * x2 + y2 * y2))
}
const roundIt = new WeakMap<FbPark, Map<string, readonly number[] | null>>()
/**
 * The squares of the path that lays itself to a station's stairs, the stairs' own first: the shortest, and where that runs over the station itself the one round it, as the act lays it. Null: none comes there. Kept, for whoever has the first
 * station down asks it of some two thousand places for the second, and again at every other place of the first: laid anew each time that took 200 ms and not 130 (2026-12-31).
 */
function stairsWay(park: FbPark, p: Extract<LinePost, { what: 'station' }>): readonly number[] | null {
  const way = routeTo(cachedField(park, 'path'), p.door), mine = postCells(p)
  if (!way || !way.cells.some((c) => mine.includes(c))) return way && way.cells
  let kept = roundIt.get(park)
  if (!kept) roundIt.set(park, (kept = new Map()))
  const key = `${p.corner}:${p.door}`
  let round = kept.get(key)
  if (round === undefined) {
    const stood = draftOf(park)
    for (const c of mine) stood.kind[c] = KIND.building
    const laid = lay(stood, park, 'path', p.door, mine)
    kept.set(key, (round = laid && [...new Set([p.door, ...laid.cells])]))
  }
  return round
}
/** Why a post cannot stand there, or null. `own`: the line being changed, whose own ground is free to it; `with`: posts it already has. */
export function postFault(park: FbPark, p: LinePost, own = -1, already: readonly LinePost[] = []): Refusal | null {
  // Of one that stands elsewhere its own ground is asked (areas/farLine.ts).
  if (elsewhere(p)) return null
  const cells = p.what === 'station' ? squareCells(p.corner, LINE.side) : p.cell >= 0 ? [p.cell] : null
  if (!cells) return { code: 'off-site' }
  const taken = new Set(already.flatMap(postCells))
  if (p.what === 'mouth' && p.cell >= 0 && placeAt(park, p.cell)?.lives !== undefined && lineMouth(park, p.cell, own) && !taken.has(p.cell)) return null
  if (p.what === 'mouth' && !(lineMouth(park, p.cell, own) && !taken.has(p.cell) && inParcel(park, p.cell))) return p.cell < 0 ? { code: 'off-site' } : { code: 'glass', why: 'mouth', cell: p.cell }
  for (const c of cells) {
    if (!inParcel(park, c)) return { code: 'parcel-closed', cell: c }
    if (park.about?.kept.has(c)) return { code: 'occupied', cell: c }
    // Trees go. A station wants flat, dry ground; a tower stands on a ridge, and in water on a pier.
    if (p.what === 'station' && (park.terrain[c] === 'ridge' || park.terrain[c] === 'water')) return { code: 'ground', cell: c }
    if ((park.kind[c] !== KIND.free && !(own >= 0 && park.owner[c] === own)) || taken.has(c)) return { code: 'occupied', cell: c }
    const under = trackOver(park, c, standsOn(park, p))
    if (under) return under
    if (cabinsAt(park, c, own).some((o) => o.low < standsOn(park, p) + CABIN_CLEAR.spare)) return { code: 'under-line', cell: c }
    if (cutsWay(park, already, own).has(c)) return { code: 'no-path', cell: c }
  }
  if (p.what === 'station') {
    const { door } = p, k = door >= 0 ? park.kind[door]! : KIND.building
    if (!doorsOfStation(p.corner, p.turn).includes(door) || !inParcel(park, door) || park.terrain[door] === 'ridge' || (isSolid(k) && !(own >= 0 && park.owner[door] === own)) || taken.has(door)) return { code: 'door-blocked', cell: door }
    // The path to it lays itself, as to a pen's front, and round the station: one was offered in a nook that it shut itself (2026-12-31).
    if (!stairsWay(park, p)) return { code: 'no-path', cell: door }
  }
  return null
}
/** A line that stands turns so already. */
const turnsSo = (park: FbPark, own: number, a: LinePost, b: LinePost, c: LinePost): boolean => {
  const line = linesHere(park).find((l) => l.id === own), posts = line?.posts ?? [], at = (i: number): LinePost | undefined => posts[i] ?? (line?.ring ? posts[(i + posts.length) % posts.length] : undefined)
  return posts.some((p, i) => same(p, b) && ((same(at(i - 1) ?? p, a) && same(at(i + 1) ?? p, c)) || (same(at(i - 1) ?? p, c) && same(at(i + 1) ?? p, a))))
}
/** Whether the next post of a line would have its cabins turn more sharply at the last one than they can, or null. `own`: the line that is changed, which may go on turning as it does. */
export function turnFault(park: FbPark, posts: readonly LinePost[], next: LinePost, own = -1): Refusal | null {
  const [before, last] = posts.slice(-2)
  if (!before || !last || !sharpAt(before, last, next) || (own >= 0 && turnsSo(park, own, before, last, next))) return null
  return { code: 'turn', cell: postCells(next)[0] ?? -1, glass: last.what === 'mouth' }
}
/** What the path to a station's door would cost, nothing where it stands on one. */
export const doorPathM = (park: FbPark, p: LinePost): number => (elsewhere(p) ? park.about?.beyond?.wayM(p) ?? 0 : p.what === 'station' && p.door >= 0 ? cachedField(park, 'path').dist[p.door]! : 0)
/** How many squares of a riding trail the path to a station's door runs over: each costs the trail riders, and nothing had said so before he paid (2026-12-29). */
export function trailCrossed(park: FbPark, p: LinePost): number {
  const loop = park.about?.loop?.cells
  if (!loop || p.what !== 'station' || p.door < 0) return 0
  return (stairsWay(park, p) ?? []).filter((c) => loop.includes(c)).length
}

/** Squares a little over the reach are the reach: a span is measured from middle to middle. */
export function reaches(a: LinePost, b: LinePost, park?: Pick<FbPark, 'about'>): boolean {
  const long = spanOf(a, b)
  if (long <= LINE.reach + 1e-9) return true
  if (leaves(a, b)) return long <= LINE.beyond + 1e-9 && a.what === 'mast' && b.what === 'mast' && a.high && b.high && park?.about?.beyond?.spans(a, b) === true
  if (long > LINE.overHerd + 1e-9 || !park?.about?.herds.length || a.what !== 'mast' || b.what !== 'mast' || !a.high || !b.high) return false
  const p = postAt(a), q = postAt(b), middle = cellOf(Math.floor((p.x + q.x) / 2), Math.floor((p.y + q.y) / 2))
  return park.about.herds.some((g) => g.cells.includes(middle))
}

/** Metres between the floors of the cabins of two lines where one goes over the other. */
const CABINS_APART = 4.7
/** The first house or ride a span's cabins would strike, or on the island what no cable passes over, or null. `own`: the line it is of, where that stands. */
export const cableFault = (park: FbPark, a: LinePost, b: LinePost, own = -1): Refusal | null => groundFault(park, a, b) ?? ridesFault(park, a, b, own) ?? (leaves(a, b) ? park.about?.beyond?.strikes(a, b, own) ?? null : null)
/** Whether a span has an end on other ground than this. */
export const leaves = (a: LinePost, b: LinePost): boolean => elsewhere(a) !== undefined || elsewhere(b) !== undefined
/** The other rides a span's cabins would strike. Asked while one is laid, and not again of a cable that stands: whoever lays a ride by it asks for his own, and he is let a little nearer (`TRACK_SLACK`). */
function ridesFault(park: FbPark, a: LinePost, b: LinePost, own: number): Refusal | null {
  const others = linesHere(park).filter((l) => l.id !== own), tracks = park.coasters?.length ? crossedBy(park, -1) : null
  if (!others.length && !tracks) return null
  for (const { cell: c, low, high } of passedOf(park, a, b, true)) {
    const cell = c < 0 ? besideCorner(c) : c
    // Over the stations and towers of another line, and over its cabins or under them.
    const line =park.kind[c] === KIND.building ? others.find((l) => l.id === park.owner[c]) : undefined, post = line?.posts.find((p) => p.what !== 'mouth' && postCells(p).includes(c))
    if (post && low < standsOn(park, post) + CABIN_CLEAR.spare) return { code: 'low', cell: c, needM: Math.ceil(standsOn(park, post) + CABIN_CLEAR.spare + LINE.hangM), by: line!.id }
    for (const o of cabinsAt(park, c, own)) if (low < o.high + CABINS_APART && high > o.low - CABINS_APART) return { code: 'low', cell, needM: Math.ceil(o.high + CABINS_APART + LINE.hangM), by: o.by }
    // Over a train's riders, or under what its rails lie on; over the glass it is in, and the roof of its station.
    for (const o of tracks?.get(c) ?? []) {
      const over = o.roofM !== undefined ? o.roofM + CABIN_CLEAR.spare : o.glass ? o.high + CABIN_CLEAR.spare : o.high + CABIN_CLEAR.under
      if (!o.cable && low < over && (o.glass || high > o.low - CABIN_CLEAR.over)) return { code: 'low', cell, needM: Math.ceil(over + LINE.hangM), ...(o.by === undefined ? {} : { by: o.by }) }
    }
  }
  return null
}
function groundFault(park: FbPark, a: LinePost, b: LinePost): Refusal | null {
  // Between two mouths it goes over nothing: whether it may go through there is asked for the whole line (`lineFault`).
  const down = a.what === 'mouth' || b.what === 'mouth', roofs = glassCells(park, [a, b].flatMap((p) => (p.what === 'mouth' ? [p.cell] : []))), home = new Set([a, b].flatMap((p) => (p.what === 'mouth' ? [placeAt(park, p.cell)?.key] : [])))
  // What stands beside the middle of a cable stands in the way of a cabin as well as what is under it.
  for (const { cell: c, low: h } of passedOf(park, a, b)) {
    // R449: over a corner of the block that is not his, where the zone beside this one may have a ride that these rules know nothing of.
    // One that goes on to other ground goes over whatever lies between: of that `beyond` is asked, or the island's own act (areas/farLine.ts).
    if (!inParcel(park, c)) { if (leaves(a, b)) continue; return { code: 'parcel-closed', cell: c } }
    if (park.about?.tall.has(c)) return { code: 'tall', cell: c }
    if (roofs.has(c) && h < TUNNEL.topM + LINE.clearM) return { code: 'house', cell: c }
    const stands = Math.max(park.about?.high.get(c) ?? 0, park.terrain[c] === 'ridge' ? LINE.ridgeM : 0), house = park.kind[c] === KIND.building ? buildingById(park, park.owner[c]!) : undefined
    if (h < stands + CABIN_CLEAR.spare) return { code: 'low', cell: c, needM: Math.ceil(stands + CABIN_CLEAR.spare + LINE.hangM) }
    if (house && h < ROOF_M[house.kind] + LINE.clearM) return { code: 'house', cell: c }
    if (h < FOOTBRIDGE.clear.cabin && bridgesOf(park).has(c)) return { code: 'low', cell: c, needM: FOOTBRIDGE.clear.cabin + LINE.hangM }
  }
  // On its way down to a mouth no cabin brushes the hats of those who walk there, nor a back.
  if (down) for (const { cell: c, h } of floorsOf(park, a, b)) {
      const k = park.kind[c]!, needM = home.has(placeAt(park, c)?.key) && placeAt(park, c) ? 0 : isPath(k) || isLane(k) ? TUNNEL.clearM.path : k === KIND.pen || k === KIND.plot ? TUNNEL.clearM.pen : 0
      if (h < needM) return { code: 'low', cell: c, needM: needM + LINE.hangM }
  }
  return null
}

/** The first thing wrong with a whole line, or null. What stands of it already and stays as it is was asked about when it was laid, and is not asked about again: a lane laid under it since is not the line's fault. */
export function lineFault(park: FbPark, posts: readonly LinePost[], ring: boolean, own = -1): Refusal | null {
  if (posts[0]?.what !== 'station' || (!ring && posts.at(-1)?.what !== 'station') || posts.length < (ring ? 3 : 2)) return { code: 'half-line' }
  const was = own < 0 ? null : lineById(park, own) ?? null, next = (of: readonly LinePost[], i: number, round: boolean): LinePost | undefined => of[i + 1] ?? (round ? of[0] : undefined)
  const stands = (a: LinePost, b: LinePost): boolean => was !== null && was.posts.some((p, i) => { const q = next(was.posts, i, was.ring); return q !== undefined && ((same(p, a) && same(q, b)) || (same(p, b) && same(q, a))) })
  for (let i = 0; i < posts.length; i++) {
    const fault = postFault(park, posts[i]!, own, posts.slice(0, i)) ?? turnFault(park, posts.slice(0, i), posts[i]!, own)
    if (fault) return fault
  }
  const home = ring ? turnFault(park, posts.slice(-2), posts[0]!, own) : null
  if (home) return home
  for (let i = 0; i < (ring ? posts.length : posts.length - 1); i++) {
    const a = posts[i]!, b = posts[(i + 1) % posts.length]!
    if (stands(a, b)) continue
    if (!reaches(a, b, park)) return { code: 'span', cell: postCells(b)[0]! }
    const fault = cableFault(park, a, b, own)
    if (fault) return fault
  }
  const rope = ropeOf(park, { posts, ring })
  if (rope.long < LINE.least) return { code: 'half-line' }
  if (posts.some((p) => p.what === 'mouth')) {
    const glass = lineTunnels(park, { posts, ring }, own)
    if ('code' in glass) return glass
    // Nor does it come back low over its own glass: the act asks that of every cable once it stands, and the hand had drawn such a line whole (overhead.test.ts, 2027-01-01).
    for (let i = 0; i < (ring ? posts.length : posts.length - 1); i++) {
      const a = posts[i]!, b = posts[(i + 1) % posts.length]!, roofs = glassCells(park, [a, b].flatMap((p) => (p.what === 'mouth' ? [p.cell] : [])), glass), hit = roofs.size ? passedOf(park, a, b).find(({ cell, low }) => roofs.has(cell) && low < TUNNEL.topM + LINE.clearM) : undefined
      if (hit) return { code: 'house', cell: hit.cell }
    }
    // The ground its glass stands on, under a track that passes there already.
    for (const c of glassOver(park, { posts, ring }, own)) { const under = was && lineWays(park, was).length && park.owner[c] === own ? null : trackOver(park, c, LINE_STANDS.station); if (under) return under }
    // And the glass itself, as high as it climbs; what of it stands already was asked about then.
    const had = new Map(was === null ? [] : glassUp(park, was).map((o) => [o.cell, o.high]))
    for (const { cell, high } of glassUp(park, { posts, ring })) if ((had.get(cell) ?? 0) < high - 1e-6) { const under = trackOver(park, cell, high + OVER_GLASS); if (under) return under }
  }
  return waysTo(park, posts, ring, own)
}
/** Whether a path comes to every station of it, with the posts themselves standing: a last station shut in by its own first towers had been drawn, and could not be built. And whether one goes under a track that is too low for people. */
export function waysTo(park: FbPark, posts: readonly LinePost[], ring: boolean, own: number): Refusal | null {
  const doors = posts.flatMap((p) => (p.what === 'station' && p.door >= 0 && !isPath(park.kind[p.door]!) ? [p.door] : []))
  if (!doors.length) return null
  // One after the other on the ground as it will be, as the order itself lays them (lineAct): the second goes by the first.
  const mine = lineCells({ posts }), stood = draftOf(park)
  if (own >= 0) lift(stood, own)
  for (const c of [...mine, ...glassOver(park, { posts, ring }, own)]) stood.kind[c] = KIND.building
  for (const d of doors) {
    if (isPath(stood.kind[d]!)) continue
    const way = lay(stood, park, 'path', d, mine)?.cells
    if (!way) return { code: 'no-path', cell: d }
    for (const c of way) { const under = trackOver(park, c, COASTER_CLEAR.path); if (under) return under }
    const low = wayDownOver(park, way, [{ posts, ring }, ...linesHere(park).filter((l) => l.id !== own)])
    if (low) return low
  }
  return null
}

const cutsKept = new WeakMap<FbPark, Map<string, ReadonlySet<number>>>(), NO_CUTS: ReadonlySet<number> = new Set()
/** The squares on which one post more would leave a station drawn already without its path: only one of the way it has now can. */
function cutsWay(park: FbPark, posts: readonly LinePost[], own: number): ReadonlySet<number> {
  const doors = posts.flatMap((p) => (p.what === 'station' && p.door >= 0 && !isPath(park.kind[p.door]!) ? [p.door] : []))
  if (!doors.length) return NO_CUTS
  let of = cutsKept.get(park)
  if (!of) cutsKept.set(park, (of = new Map()))
  const key = `${own}:${JSON.stringify(posts)}`, had = of.get(key)
  if (had) return had
  const mine = lineCells({ posts }), stood = draftOf(park)
  if (own >= 0) lift(stood, own)
  for (const c of mine) stood.kind[c] = KIND.building
  const way = doors.flatMap((d) => [d, ...(isPath(stood.kind[d]!) ? [] : lay(stood, park, 'path', d, mine)?.cells ?? [])])
  const out = new Set(way.filter((c) => doors.includes(c) || waysTo(park, [...posts, { what: 'mast', cell: c, high: true }], false, own) !== null))
  of.set(key, out)
  return out
}

/** Whether every standing line still clears what stands under it: asked after a house goes up. What was wrong with a cable before (`was`) is not the fault of what is built now. */
export function linesClear(park: FbPark, was?: FbPark): Refusal | null {
  for (const l of linesHere(park)) {
    const old = was && linesHere(was).find((x) => x.id === l.id)
    for (let i = 0; i < (l.ring ? l.posts.length : l.posts.length - 1); i++) {
      const a = l.posts[i]!, b = l.posts[(i + 1) % l.posts.length]!, fault = groundFault(park, a, b)
      if (!fault) continue
      const stood = old && old.posts.some((p, k) => { const q = old.posts[k + 1] ?? (old.ring ? old.posts[0] : undefined); return q !== undefined && ((same(p, a) && same(q, b)) || (same(p, b) && same(q, a))) })
      if (stood && JSON.stringify(groundFault(was!, a, b)) === JSON.stringify(fault)) continue
      return { code: 'under-line', cell: 'cell' in fault ? fault.cell : -1 }
    }
  }
  return null
}

// ------------------------------------------------------------------ what it costs

const priceOf = (p: LinePost): number => (p.what === 'station' ? LINE.priceM.station : p.what === 'mouth' ? TUNNEL.priceM.mouths / 2 : p.high ? LINE.priceM.high : LINE.priceM.low)
export const same = (a: LinePost, b: LinePost): boolean => { const p = elsewhere(a), q = elsewhere(b); return alike(a, b) && p?.zone === q?.zone && p?.cell === q?.cell && p?.door === q?.door }
const alike = (a: LinePost, b: LinePost): boolean => (a.what === 'station' ? b.what === 'station' && a.corner === b.corner && a.turn === b.turn && a.door === b.door : a.what === 'mouth' ? b.what === 'mouth' && a.cell === b.cell : b.what === 'mast' && a.cell === b.cell && a.high === b.high)
const cents = (m: number): number => Math.round(m * 100) / 100
/** Squares of cable as they are paid for: whole ones. */
export const cableSquares = (park: Pick<FbPark, 'terrain'>, posts: readonly LinePost[], ring: boolean): number => (posts.length < 2 ? 0 : Math.ceil(ropeOf(park, { posts, ring }).long - 1e-6))

/** Squares of cable that run in glass, from mouth to mouth. */
const glassSquares = (posts: readonly LinePost[]): number => mouthsIn(posts).reduce((n, i) => n + spanOf(posts[i]!, posts[i + 1]!), 0)
/** The least a whole line costs: two stations, and as little cable as it may have. */
export const LEAST_LINE_M = cents(2 * LINE.priceM.station + LINE.least * LINE.priceM.cable)
export interface LinePrice { readonly priceM: number; /** What went into the line as it will stand. */ readonly costM: number }
/**
 * What a line costs to build, or to change into: a post that is new at its price, one taken down half back, one set
 * somewhere else its small fee and what a higher one costs more; cable by the square, half back for what is left over.
 */
export function linePrice(park: FbPark, posts: readonly LinePost[], ring: boolean, was: FbLine | null): LinePrice {
  const cableM = (at: readonly LinePost[], round: boolean): number => cableSquares(park, at, round) * (goesOut(at) ? LINE.priceM.farCable : LINE.priceM.cable) + glassSquares(at) * TUNNEL.priceM.square, cable = cableM(posts, ring)
  const whole = cents(posts.reduce((n, p) => n + priceOf(p), 0) + cable)
  if (!was) return { priceM: whole, costM: whole }
  // Not open yet, it is still being built: what is new at its price, what is taken away back whole.
  const costM = cents(whole + extraCabinsM(was.cabins, ropeOf(park, { posts, ring }).long))
  if (!was.open) return { priceM: cents(costM - was.costM), costM }
  const gone = was.posts.filter((p) => !posts.some((q) => same(p, q))), come = posts.filter((p) => !was.posts.some((q) => same(p, q)))
  let priceM = 0
  for (const what of ['mast', 'station', 'mouth'] as const) {
    const out = gone.filter((p) => p.what === what), into = come.filter((p) => p.what === what)
    for (const p of into) {
      // The one it was, where it stands still: only its height changes.
      const at = out.findIndex((q) => q.what === 'mast' && p.what === 'mast' && q.cell === p.cell), i = at >= 0 ? at : out.length ? 0 : -1
      if (i < 0) { priceM += priceOf(p); continue }
      const [q] = out.splice(i, 1)
      priceM += Math.max(0, priceOf(p) - priceOf(q!)) + (at >= 0 ? 0 : LINE.moveM[what === 'mouth' ? 'station' : what])
    }
    for (const q of out) priceM -= priceOf(q) * LINE.sellShare
  }
  const more = cable - cableM(was.posts, was.ring)
  priceM += more > 0 ? more : more * LINE.sellShare
  return { priceM: cents(priceM), costM }
}
/** What the cabins beyond those that come with so much cable cost. */
export const extraCabinsM = (cabins: number, long: number): number => Math.max(0, cabins - cabinsFirst(long)) * LINE_CABINS.priceM

// ------------------------------------------------------------------ the act

const NAMES = ['The High Line', 'The Long Way Round', 'The Treetop', 'The Blue Line', 'The Old Line', 'The Sunday Line']
const freeName = (park: FbPark): string => { const worn = new Set((park.lines ?? []).map((l) => l.name)); return NAMES.find((n) => !worn.has(n)) ?? `Gondola ${(park.lines?.length ?? 0) + 1}` }

/** Takes a line's ground, its posts' doors and the path only they kept off the draft. */
export function lift(draft: Draft, id: number): void {
  for (let c = 0; c < draft.owner.length; c++) if (draft.owner[c] === id) { draft.kind[c] = KIND.free; draft.owner[c] = -1 }
}
const shown = (park: FbPark, l: Drawn): string => readLine(park, l).marks.flatMap((m) => (m.mark === 'sight' ? [m.thing.key] : [])).sort().join()

/** The line with its best View and its news as the park stands. */
function weighed(park: FbPark, l: FbLine, was: FbLine | null, wasPark: FbPark): FbLine {
  const view = readLine(park, l).view
  const news = was === null || !was.open || shown(park, l) !== shown(wasPark, was) ? park.day : was.news
  // A board keeps what guests have seen: nothing before the first of them rides.
  return { ...l, best: l.open ? Math.max(was?.best ?? 0, view) : 0, news }
}

const refuse = (refusal: Refusal): Outcome => ({ ok: false, refusal })

/** What actions.ts lends: a path laid to a door on the draft, and the cash checked once, at one place. */
export interface Tools {
  readonly lay: (draft: Draft, target: number) => { readonly cells: readonly number[]; readonly priceM: number } | null
  readonly finish: (draft: Draft, priceM: number, laid: Laid) => Outcome
}
const NONE: Laid = { path: [], lane: [], pathM: 0, laneM: 0 }

export function lineAct(park: FbPark, action: LineAction, { lay: layTo, finish }: Tools): Outcome {
  if (openTo(park) < LINE.round) return refuse({ code: 'not-yet', round: LINE.round })
  switch (action.do) {
    case 'lay': {
      const was = action.id === null ? null : lineById(park, action.id) ?? null
      if (action.id !== null && !was) return refuse({ code: 'unknown', id: action.id })
      const id = was?.id ?? park.nextId
      // One that stands on other ground as well is the island's to lay (areas/farLine.ts).
      if (action.posts.some((p) => elsewhere(p))) return refuse({ code: 'off-site' })
      const fault = lineFault(park, action.posts, action.ring, was ? id : -1)
      if (fault) return refuse(fault)
      if (was && was.ring === action.ring && was.posts.length === action.posts.length && was.posts.every((p, i) => same(p, action.posts[i]!))) return refuse({ code: 'same' })
      const { priceM, costM } = linePrice(park, action.posts, action.ring, was)
      const draft = draftOf(park)
      if (was) lift(draft, id)
      else draft.nextId++
      const long = ropeOf(park, action).long
      const plain: FbLine = was
        ? { ...was, posts: action.posts, ring: action.ring, costM, cabins: Math.min(Math.max(was.cabins, cabinsFirst(long)), cabinsMost(action, long)) }
        : { id, posts: action.posts, ring: action.ring, name: freeName(park), cabin: CABIN_KINDS[0], cabins: cabinsFirst(long), ink: { cabins: 'red', towers: 'cream', lamps: 'gold' }, tune: 'waltz', costM, best: 0, news: park.day }
      const made = dressed(plain, action.set ?? {})
      if (!made) return refuse({ code: 'name' })
      const l = glazed(park, made, was, made.posts.some((p) => p.what === 'mouth') ? lineTunnels(park, made, was ? id : -1) as readonly Tunnel[] : [])
      for (const c of glassOver(park, l, id)) { draft.kind[c] = KIND.building; draft.owner[c] = id }
      for (const c of lineCells(l)) if (draft.kind[c] === KIND.free || draft.owner[c] === id) { draft.kind[c] = KIND.building; draft.owner[c] = id }
      draft.lines = was ? park.lines!.map((x) => (x.id === id ? l : x)) : [...(park.lines ?? []), l]
      const path: number[] = []
      let pathM = 0
      for (const p of l.posts) {
        if (p.what !== 'station' || isPath(draft.kind[p.door]!)) continue
        const way = layTo(draft, p.door)
        if (!way) return refuse({ code: 'no-path', cell: p.door })
        path.push(...way.cells)
        pathM += way.priceM
      }
      prune(draft)
      draft.lines = draft.lines.map((x) => (x.id === id ? weighed({ ...draft }, l, was, park) : x))
      const allM = cents(priceM + pathM)
      return finish(Object.assign(draft, { lineBack: { id, was, priceM: allM, ...earlier(park, id) } }), allM, { path, lane: [], pathM, laneM: 0 })
    }
    case 'set': {
      const was = lineById(park, action.id)
      if (!was) return refuse({ code: 'unknown', id: action.id })
      const { set } = action
      if (set.cabin !== undefined && openTo(park) < CABIN_ROUND[set.cabin]) return refuse({ code: 'not-yet', round: CABIN_ROUND[set.cabin] })
      const plain = dressed(was, set)
      if (!plain) return refuse({ code: 'name' })
      const opens = plain.open && !was.open, dress = set.cabins === undefined && set.blinds === undefined ? plain : glazed(park, plain, was, tunnelsBy(park, was.id), set.blinds)
      const l = opens ? { ...dress, news: park.day, best: readLine(park, dress).view } : dress
      if (set.cabins !== undefined && (set.cabins < 1 || set.cabins > cabinsMost(was, ropeOf(park, was).long))) return refuse({ code: 'same' })
      const { long } = ropeOf(park, was), moreM = extraCabinsM(l.cabins, long) - extraCabinsM(was.cabins, long)
      const priceM = cents((moreM > 0 ? moreM : moreM * LINE.sellShare) + (l.cabin !== was.cabin ? l.cabins * LINE_CABINS.kindM[l.cabin] : 0))
      const draft = draftOf(park)
      draft.lines = park.lines!.map((x) => (x.id === l.id ? { ...l, costM: cents(was.costM + moreM) } : x))
      // Paint is no news and no thing to take back; a cabin bought is both. And taking the cabin back leaves the paint and the name (day-3: they went with it).
      if (priceM !== 0) draft.lineBack = { id: l.id, was, priceM, ...earlier(park, l.id) }
      else if (park.lineBack?.id === l.id) draft.lineBack = alsoSet(park.lineBack, set)
      return finish(draft, priceM, NONE)
    }
    case 'back': {
      const { lineBack } = park
      if (!lineBack) return refuse({ code: 'same' })
      const draft = draftOf(park)
      lift(draft, lineBack.id)
      draft.lines = lineBack.was ? park.lines!.map((l) => (l.id === lineBack.id ? lineBack.was! : l)) : park.lines!.filter((l) => l.id !== lineBack.id)
      if (lineBack.was) for (const c of [...lineCells(lineBack.was), ...glassOver({ ...park, kind: draft.kind, owner: draft.owner, lines: draft.lines }, lineBack.was, lineBack.id)]) if (draft.kind[c] === KIND.free) { draft.kind[c] = KIND.building; draft.owner[c] = lineBack.id }
      prune(draft)
      if (lineBack.decor) setOut(draft, lineBack.decor)
      const before = lineBack.before?.slice(0, -1), last = lineBack.before?.at(-1)
      draft.lineBack = last && { ...last, ...(before?.length ? { before } : {}) }
      return finish(draft, -lineBack.priceM, NONE)
    }
  }
}

/** The most that is kept of what was done to a line before the last thing. */
const BACKS = 12
/** What was done to it before this and can be taken back after it. */
function earlier(park: FbPark, id: number): Pick<LineBack, 'before'> {
  if (park.lineBack?.id !== id) return {}
  const { before = [], ...last } = park.lineBack
  return { before: [...before, last].slice(-BACKS) }
}
/** What costs nothing, done to the line as it was before the last things bought for it too. */
function alsoSet(back: LineBack, set: LineSet): LineBack {
  const on = <T extends Omit<LineBack, 'before'>>(b: T): T => ({ ...b, was: b.was && (dressed(b.was, set) ?? b.was) })
  return { ...on(back), ...(back.before ? { before: back.before.map(on) } : {}) }
}

/** The free squares its glass stands on, water or grass: the squares of a pen stay the pen's. */
function glassOver(park: FbPark, l: Pick<FbLine, 'posts' | 'ring'>, own: number): number[] {
  // One that is only drawn has no number yet; nor has the walk, which is nobody's.
  return lineWays(park, l).flatMap((w) => w.way).map((p) => cellOf(Math.floor(p.x), Math.floor(p.y))).filter((c, i, all) => all.indexOf(c) === i && (park.kind[c] === KIND.free || (own >= 0 && park.owner[c] === own)))
}
/** A line with what its glass is to those behind it, as of today; none in one that has no tunnel. */
function glazed(park: FbPark, l: FbLine, was: FbLine | null, tunnels: readonly Tunnel[], blinds?: boolean): FbLine {
  const { glass: _, ...bare } = l, glass = wornNow(park, was, tunnels.map((t) => t.place), was ? passesOf(was, ropeOf(park, was).long) : 0, blinds === undefined ? was?.glass?.blinds : blinds ? park.day : undefined)
  return glass ? { ...bare, glass } : bare
}

/** A line with what is set on it; null for a name no board takes. */
export function dressed(l: FbLine, set: LineSet): FbLine | null {
  const name = set.name?.trim()
  if (name !== undefined && (!name || name.length > LINE_NAME_MAX)) return null
  const ink = { ...l.ink, ...set.ink }
  if (!Object.values(ink).every((x) => (LINE_INKS as readonly LineInk[]).includes(x))) return null
  if (set.tune !== undefined && !LINE_TUNES.includes(set.tune)) return null
  const out: { -readonly [K in keyof FbLine]: FbLine[K] } = { ...l, ink }
  if (name !== undefined) { out.name = name; out.named = true }
  if (set.tune !== undefined) out.tune = set.tune
  if (set.fareM !== undefined) out.fareM = Math.max(0, Math.round(set.fareM / LINE_DRAW.fareStepM)) * LINE_DRAW.fareStepM
  if (set.cabins !== undefined) out.cabins = set.cabins
  if (set.cabin !== undefined) out.cabin = set.cabin
  if (set.open) out.open = true
  if (set.theme === null) delete (out as { theme?: Tag }).theme
  else if (set.theme !== undefined) out.theme = set.theme
  return out
}

/** What of a line comes along when the zoo is left: its name, its colours, its tune and its cabins, not what stands on the ground (11 section 2). */
export type LineCrate = Pick<FbLine, 'name' | 'named' | 'ink' | 'tune' | 'cabin' | 'cabins' | 'best'>
export function crateOf(park: Pick<FbPark, 'lines'>): LineCrate | null {
  // Of several, the one that showed the most.
  const l = (park.lines ?? []).filter((x) => x.open).reduce<FbLine | null>((a, b) => (!a || b.best > a.best ? b : a), null)
  return l && { name: l.name, ...(l.named ? { named: true as const } : {}), ink: l.ink, tune: l.tune, cabin: l.cabin, cabins: l.cabins, best: l.best }
}
/** The first line laid where it was carried to has them from the first: handed to the act `line` as its `set`. */
export const fromCrate = (c: LineCrate): LineSet => ({ name: c.name, ink: c.ink, tune: c.tune, cabin: c.cabin })

/** $M a line brings when it is sold: half of what went into it, and all of it before it has opened. */
export const soldM = (l: FbLine): number => cents(l.costM * (l.open ? LINE.sellShare : 1))

/** A line sold: its ground free, the path only it used taken up. */
export function sellLine(park: FbPark, id: number, finish: Tools['finish']): Outcome {
  const l = lineById(park, id)!
  const draft = draftOf(park)
  lift(draft, id)
  draft.lines = park.lines!.filter((x) => x.id !== id)
  prune(draft)
  return finish(draft, -soldM(l), NONE)
}

// ------------------------------------------------------------------ where the hand would put things

export interface StationSpot { readonly post: Extract<LinePost, { what: 'station' }>; /** $M of path to its door, and the squares of a riding trail that runs over. */ readonly wayM: number; readonly crosses: number }
const spotsKept = new WeakMap<FbPark, Map<string, readonly StationSpot[]>>()
/** Every place a station can stand, each way round and with either cell before it as its door; remembered per park. */
export function stationSpots(park: FbPark, own = -1, already: readonly LinePost[] = []): readonly StationSpot[] {
  let of = spotsKept.get(park)
  if (!of) spotsKept.set(park, (of = new Map()))
  const key = `${own}:${already.flatMap(postCells).join()}`
  let out = of.get(key)
  if (!out) {
    const list: StationSpot[] = []
    for (let corner = 0; corner < W * H; corner++) {
      if (!squareCells(corner, LINE.side)) continue
      for (const turn of TURNS) for (const door of doorsOfStation(corner, turn)) {
        const post = { what: 'station', corner, turn, door } as const
        if (!postFault(park, post, own, already)) list.push({ post, wayM: doorPathM(park, post), crosses: trailCrossed(park, post) })
      }
    }
    of.set(key, (out = list))
  }
  return out
}

/** Squares off the pointer a station's middle may be and still be the one pointed at (the coordinator, 2026-12-29: "only within two squares does it go to the nearest fit"). */
const NEAR = 2
/** What $1M of path to its stairs weighs against a square nearer the pointer: it stands by a path there is, if one is near. */
const WAY = 7
/** A place that is not under the pointer, against any that is; and ground with something he planted on it, against any without: his trees stand in its way as a pen does (day-5, 2026-12-26, nine hovers for a free one). */
const ASIDE = 100, PLANTED = 1000
/** One whose path runs over a riding trail, against one that leaves it whole. */
const CROSSES = 90
/**
 * The station the hand holds with the pointer at `at`, facing `turn` where the player has said so: on a path, beside it with its door there if it can; on open ground,
 * about the pointer, its path laid as far as it needs. Under the pointer, or the nearest that fits within two squares of it (`aside`: the hand says so); none there is said as such. `among`: the places
 * that would do, where the whole line has a say in it. (To 2026-12-29 it went as far as four squares, without a word, and the line no longer passed what he had drawn it for.)
 */
export function stationNear<S extends StationSpot>(park: FbPark, at: { readonly x: number; readonly y: number }, own = -1, already: readonly LinePost[] = [], turn: Turn | null = null, among: readonly S[] = stationSpots(park, own, already) as readonly S[]): { readonly post: LinePost; readonly fault: Refusal | null; readonly aside?: true; readonly spot?: S } | null {
  const under = cellOf(Math.floor(at.x), Math.floor(at.y)), onPath = under >= 0 && isPath(park.kind[under]!)
  const his = plantedOn(park)
  let best: S | null = null, bestRank = Infinity
  /** It stands under the pointer, or its stairs do. */
  const isUnder = (s: S): boolean => postCells(s.post).includes(under) || (onPath && s.post.door === under)
  for (const s of among) {
    const { corner, door } = s.post
    if (turn && s.post.turn !== turn) continue
    const mx = xOf(corner) + LINE.side / 2 - at.x, my = yOf(corner) + LINE.side / 2 - at.y, d = mx * mx + my * my
    if (d > NEAR * NEAR && !isUnder(s)) continue
    const dx = xOf(door) + 0.5 - at.x, dy = yOf(door) + 0.5 - at.y
    const rank = (onPath ? dx * dx + dy * dy + 0.3 * d : d) + WAY * s.wayM + (s.crosses ? CROSSES : 0) + (isUnder(s) ? 0 : ASIDE) + (postCells(s.post).some((c) => his.has(c)) ? PLANTED : 0)
    if (rank < bestRank - 1e-9) { best = s; bestRank = rank }
  }
  if (best) return { post: best.post, fault: null, spot: best, ...(isUnder(best) ? {} : { aside: true as const }) }
  // None: the ground under the pointer, with the reason.
  const corner = cellOf(Math.min(W - LINE.side, Math.max(0, Math.round(at.x - LINE.side / 2))), Math.min(H - LINE.side, Math.max(0, Math.round(at.y - LINE.side / 2))))
  if (corner < 0) return null
  const post: LinePost = { what: 'station', corner, turn: 'south', door: doorsOfStation(corner, 'south')[0] ?? -1 }
  return { post, fault: postFault(park, post, own, already) ?? { code: 'occupied', cell: corner } }
}

/** The ground nearest the pointer that takes a station, however far; null where none does. */
export function stationNearest(park: FbPark, at: { readonly x: number; readonly y: number }, own = -1, already: readonly LinePost[] = [], among: readonly StationSpot[] = stationSpots(park, own, already)): StationSpot | null {
  let best: StationSpot | null = null, least = Infinity
  for (const s of among) {
    const dx = xOf(s.post.corner) + LINE.side / 2 - at.x, dy = yOf(s.post.corner) + LINE.side / 2 - at.y, d = dx * dx + dy * dy + s.wayM + (s.crosses ? W * W + H * H : 0)
    if (d < least - 1e-9) { best = s; least = d }
  }
  return best
}

/** Squares from a platform within which a station carries people to it. */
const BY_A_PEN = 3
/** Where a station would fit by a pen's platform, nearest to it and with the least path to lay; null where none does. */
export function stationBy(park: FbPark, pen: number): StationSpot | null {
  const of = park.pens.find((p) => p.id === pen), front = of ? penEnds(of).front : -1
  if (front < 0) return null
  let best: StationSpot | null = null, least = Infinity
  for (const s of stationSpots(park)) {
    const off = cheb(s.post.door, front), rank = off + WAY * s.wayM
    if (off <= BY_A_PEN && rank < least - 1e-9) { best = s; least = rank }
  }
  return best
}

/** Every square a tower could stand on in reach of `from`, for the hand to light before the click. */
export function squaresInReach(park: FbPark, from: LinePost, high: boolean, own = -1, already: readonly LinePost[] = []): number[] {
  const out: number[] = [], f = postAt(from), r = (elsewhere(from) ? LINE.beyond : park.about?.herds.length ? LINE.overHerd : LINE.reach) + 1
  for (let y = Math.max(0, Math.floor(f.y - r)); y <= f.y + r; y++) for (let x = Math.max(0, Math.floor(f.x - r)); x <= f.x + r; x++) {
    const cell = cellOf(x, y)
    if (cell < 0) continue
    const post: LinePost = { what: 'mast', cell, high }
    if (reaches(from, post, park) && !postFault(park, post, own, already) && !cableFault(park, from, post, own) && !turnFault(park, already, post, own)) out.push(cell)
  }
  return out
}
export { headM, readLines }
