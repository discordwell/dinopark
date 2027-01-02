/**
 * The act `coaster` (11 section 2b, R324, R325): one laid whole from what the hand has drawn, changed, opened, dressed, and its
 * last change taken back; and what the player keeps on paper. The hand asks these same functions before the click, so
 * nothing is refused that it has not said: over what a track clears (`needsAt`), how high a piece has to go (`fitted`), where
 * its posts stand (`groundOf`).
 */
import { COASTER, COASTER_CLEAR, COASTER_LOOKS, type CoasterLook } from '../data/coaster.ts'
import { FB_SPECIES, FOOTBRIDGE } from '../data/frontBack.ts'
import { LINE_NAME_MAX } from '../data/gondola.ts'
import { LINE, LINE_DRAW, LINE_INKS, LINE_TUNES, ROOF_M, type LineInk, type LineTune } from '../data/gondola.ts'
import { lay, type Laid, type Outcome, type Refusal } from './actions.ts'
import { endsOfStation, longOf, roundsAMonth, runFor, sameEnd, shapeOf, trainsMost, type PieceShape, type TrackPoint, type TrackRun } from './coaster.ts'
import { coasterById, readCoaster } from './coasterRead.ts'
import { LINE_STANDS, postFault, standsOn } from './lineAct.ts'
import { bridgesOf } from './bridge.ts'
import { OVER_GLASS, TRACK_SLACK, cabinsOver, cableOver, glassUp, trackOver, wayDownOver } from './overhead.ts'
import { H, KIND, TURNS, W, buildingById, cellOf, draftOf, inParcel, isLane, isPath, linesHere, penById, squareCells, xOf, yOf, type Chalk, type CoasterBack, type CoasterStation, type Draft, type Drawing, type FbCoaster, type FbPark, type LinePost, type TrackNode, type Turn, type Way8 } from './park.ts'
import { glassM, placeAt, sound, soundAfter, together, trackFaults, trackTunnels, tunnelsBy, wornNow, type Tunnel } from './tunnel.ts'
import { TUNNEL } from '../data/tunnel.ts'
import { setOut } from './pieces.ts'
import { prune } from './ways.ts'

export interface CoasterSet {
  readonly name?: string
  readonly look?: CoasterLook
  readonly ink?: Partial<FbCoaster['ink']>
  readonly tune?: LineTune
  readonly trains?: number
  readonly fareM?: number
  /** The pen whose animal's head the front car wears; none, nobody's. */
  readonly head?: number
  readonly camera?: number
  readonly open?: true
  /** The blinds of its glass down for today, or up again (R351). */
  readonly blinds?: boolean
}
export type CoasterAction =
  /** Built (`id` null) or changed: the whole track as it is to run. `paper`: the drawing it is set down from. */
  | { readonly type: 'coaster'; readonly do: 'lay'; readonly id: number | null; readonly station: CoasterStation; readonly track: readonly TrackNode[]; readonly set?: CoasterSet; readonly paper?: number }
  | { readonly type: 'coaster'; readonly do: 'set'; readonly id: number; readonly set: CoasterSet }
  | { readonly type: 'coaster'; readonly do: 'back' }
  /** What is half drawn, kept; null rubs it out. */
  | { readonly type: 'coaster'; readonly do: 'chalk'; readonly chalk: Chalk | null }
  /** A coaster put on paper, and one of the papers thrown away. */
  | { readonly type: 'coaster'; readonly do: 'draw'; readonly id: number }
  | { readonly type: 'coaster'; readonly do: 'tear'; readonly drawing: number }
  /** What it is built of is to go along when the zoo is left, and is paid for now. It runs on till then. */
  | { readonly type: 'coaster'; readonly do: 'ship'; readonly id: number }

type Where = Pick<FbPark, 'coasters'>
const cents = (m: number): number => Math.round(m * 100) / 100
/** The post a station is to the rules of the gondola's: they stand by the same paths in the same ways. */
export const stationPost = (st: Pick<CoasterStation, 'corner' | 'turn' | 'door'>): Extract<LinePost, { what: 'station' }> => ({ what: 'station', corner: st.corner, turn: st.turn, door: st.door })
export const stationCells = (st: Pick<CoasterStation, 'corner'>): readonly number[] => squareCells(st.corner, LINE.side) ?? []

// ------------------------------------------------------------------ over what it goes

/** A square a track passes over, how low it is there and how high, in metres, and the squares along it it passes from and to. */
export interface Over { readonly cell: number; readonly low: number; readonly high: number; readonly from: number; readonly to: number; /** In a glass tunnel: `high` is its roof. */ readonly glass?: true }
/** How far into a square a track has to come to be over it: past a corner it is not. */
const EDGE = 0.08
/** Metres to its rails, or in glass to the crown of that: it goes up with the track. */
const topOf = (p: Pick<TrackPoint, 'h' | 'glass'>): number => (p.glass ? p.h + TUNNEL.topM - TUNNEL.railM : p.h)
/** The squares a stretch of track passes over, in the order it comes to them; one it comes to twice is there twice. */
export function overOf(points: readonly Pick<TrackPoint, 'x' | 'y' | 's' | 'h' | 'glass'>[]): Over[] {
  const out: { cell: number; low: number; high: number; from: number; to: number; glass?: true }[] = []
  for (const p of points) {
    const x = Math.floor(p.x), y = Math.floor(p.y), fx = p.x - x, fy = p.y - y
    if (fx < EDGE || fy < EDGE || fx > 1 - EDGE || fy > 1 - EDGE) continue
    const cell = cellOf(x, y), last = out.at(-1), top = topOf(p)
    if (last?.cell === cell) { last.low = Math.min(last.low, p.h); last.high = Math.max(last.high, top); last.to = p.s } else out.push({ cell, low: p.h, high: top, from: p.s, to: p.s })
    if (p.glass) out.at(-1)!.glass = true
  }
  return out
}

/** The corner between four squares where a track goes from one to the one across, for two that cross there share no square (R405: one train went through the other). It has a number of its own under those of the squares. */
export const cornerAt = (x: number, y: number): number => -2 - x - y * (W + 1)
/** A square by a corner, for a refusal to light. */
export const besideCorner = (c: number): number => cellOf(Math.min(W - 1, (-2 - c) % (W + 1)), Math.min(H - 1, Math.floor((-2 - c) / (W + 1))))
function cornersOf(points: readonly Pick<TrackPoint, 'x' | 'y' | 's' | 'h' | 'glass'>[]): Over[] {
  const out: { cell: number; low: number; high: number; from: number; to: number; glass?: true }[] = []
  for (const p of points) {
    const x = Math.round(p.x), y = Math.round(p.y)
    if (Math.abs(p.x - x) >= 2 * EDGE || Math.abs(p.y - y) >= 2 * EDGE) continue
    const cell = cornerAt(x, y), last = out.at(-1), top = topOf(p)
    if (last?.cell === cell) { last.low = Math.min(last.low, p.h); last.high = Math.max(last.high, top); last.to = p.s } else out.push({ cell, low: p.h, high: top, from: p.s, to: p.s })
    if (p.glass) out.at(-1)!.glass = true
  }
  return out
}
/** What a stretch of track passes over, and the corners between squares it goes across. */
export const crossesOf = (points: readonly Pick<TrackPoint, 'x' | 'y' | 's' | 'h' | 'glass'>[]): Over[] => [...overOf(points), ...cornersOf(points)]

/** What a track has to clear on a square, in metres, or why none can go there. Its own ground (`own`) is free to it. */
export function needsAt(park: FbPark, cell: number, own: number): { readonly m: number } | Refusal {
  if (!inParcel(park, cell)) return cell < 0 ? { code: 'off-site' } : { code: 'parcel-closed', cell }
  if (park.about?.tall.has(cell)) return { code: 'tall', cell }
  const k = park.kind[cell]!, C = COASTER_CLEAR, land = park.terrain[cell] === 'ridge' ? LINE.ridgeM + 1 : 0, high = (park.about?.high.get(cell) ?? 0) + 1
  if (own >= 0 && park.owner[cell] === own) return { m: land }
  if (isPath(k) || isLane(k) || park.about?.kept.has(cell)) return { m: Math.max(C.path + land, high, bridgesOf(park).has(cell) ? FOOTBRIDGE.clear.rails : 0) }
  if (k === KIND.pen || k === KIND.plot) { const pen = penById(park, park.owner[cell]!); return { m: pen && FB_SPECIES[pen.species].tags.includes('colossal') ? C.pen + 5 : C.pen } }
  if (k === KIND.building) {
    const house = buildingById(park, park.owner[cell]!)
    if (house) return { m: ROOF_M[house.kind] + 2 }
    const line = linesHere(park).find((l) => l.id === park.owner[cell])
    if (line) return { m: standsOn(park, line.posts.find((p) => p.what === 'mast' && p.cell === cell) ?? line.posts[0]!) }
    if (coasterById(park, park.owner[cell]!)) return { m: 0 }
    return { code: 'occupied', cell }
  }
  return { m: land }
}

/** Where other track, a standing coaster's or this one's own, already passes, by cell; and where the cabins of a gondola do (`cable`), as the track they are to it. */
export type Crossed = ReadonlyMap<number, readonly { readonly low: number; readonly high: number; readonly glass?: true; readonly cable?: true; /** It is a station, with a roof so high. */ readonly roofM?: number; /** Which ride it is; absent: its own track. */ readonly by?: number }[]>
/**
 * Metres between a cabin's floor and the rails of a track that goes over the cabins there, and that goes under them (R405: from the front seat one went through a
 * cabin). Over: the cabin, its cable, and what the rails lie on. Under: the people in the train, their arms up. (3.5 until 2026-12-28, and a track might be short of that by `TRACK_SLACK`:
 * a floor 2.3 m over the rails, where a head is at 2.6. What was laid by that stays.)
 */
export const CABIN_CLEAR = { over: 5.9, under: 4, /** And over a ridge, or a low house of a heart's. */ spare: 0.5 } as const
const crossedKept = new WeakMap<FbPark, Map<number, Crossed>>()
export function crossedBy(park: FbPark, own: number): Crossed {
  let of = crossedKept.get(park)
  if (!of) crossedKept.set(park, (of = new Map()))
  let out = of.get(own)
  if (!out) {
    const all = new Map<number, { low: number; high: number; glass?: true; cable?: true; roofM?: number; by?: number }[]>()
    // A track that stands among them already may be changed as it stands.
    const mine = own < 0 ? undefined : park.coasters?.find((c) => c.id === own), met = mine ? crossesOf(runFor(mine)?.points ?? []) : []
    const meets = (o: Over): boolean => met.some((p) => p.cell === o.cell && p.low < o.high + COASTER_CLEAR.track - TRACK_SLACK && p.high > o.low - COASTER_CLEAR.track + TRACK_SLACK)
    for (const l of linesHere(park)) for (const f of cabinsOver(park, l)) if (!met.some((o) => o.cell === f.cell && o.low < f.high + CABIN_CLEAR.over && o.high > f.low - CABIN_CLEAR.under)) all.set(f.cell, [...(all.get(f.cell) ?? []), { low: f.low - CABIN_CLEAR.under - TRACK_SLACK + COASTER_CLEAR.track, high: f.high + CABIN_CLEAR.over - COASTER_CLEAR.track, cable: true, by: l.id }])
    // Its glass as well, which is taller than its cabins and climbs with them.
    for (const l of park.lines ?? []) for (const f of glassUp(park, l)) if (!met.some((o) => o.cell === f.cell && o.low < f.high + OVER_GLASS && o.high > f.low - CABIN_CLEAR.under)) all.set(f.cell, [...(all.get(f.cell) ?? []), { low: f.low - CABIN_CLEAR.under - TRACK_SLACK + COASTER_CLEAR.track, high: f.high + OVER_GLASS - COASTER_CLEAR.track, cable: true, by: l.id }])
    for (const c of park.coasters ?? []) {
      if (c.id === own) continue
      for (const o of crossesOf(runFor(c)!.points)) if (!meets(o)) all.set(o.cell, [...(all.get(o.cell) ?? []), { ...o, by: c.id }])
      // A station has a roof.
      for (const cell of stationCells(c.station)) if (!meets({ cell, low: 0, high: STATION_OVER, from: 0, to: 0 })) all.set(cell, [{ low: 0, high: STATION_OVER, roofM: STATION_ROOF, by: c.id }])
    }
    of.set(own, (out = all))
  }
  return out
}
/** Metres to the top of a coaster station's roof as it is drawn; and that as the track it is to one that goes over it, with what lies under those rails (it was 15 until R405, and trains went through its three hills). */
const STATION_ROOF = 23
export const STATION_OVER = STATION_ROOF + 2 - COASTER_CLEAR.track

/** In glass a track goes over nothing: it goes through (tunnel.ts says where it may). */
const THROUGH = { m: 0 } as const
/** What is wrong with the squares a stretch of track goes over, or null. `slack`: metres it may be short by, for what the pieces after it have bent. */
export function overFault(park: FbPark, over: readonly Over[], own: number, crossed: Crossed, slack = 0): Refusal | null {
  const hung = cableOver(park, over.flatMap((o) => (o.glass ? [o.cell] : [])))
  if (hung) return hung
  for (const o of over) {
    const need = o.cell < 0 || (o.glass && placeAt(park, o.cell)) ? THROUGH : needsAt(park, o.cell, own)
    if ('code' in need) return need
    if (o.low < need.m - slack - 1e-6) return { code: 'low', cell: o.cell, needM: need.m }
    for (const c of crossed.get(o.cell) ?? []) if (o.low < c.high + COASTER_CLEAR.track - slack && o.high > c.low - COASTER_CLEAR.track + slack) return { code: 'low', cell: o.cell < 0 ? besideCorner(o.cell) : o.cell, needM: c.high + COASTER_CLEAR.track, ...(c.by === undefined ? {} : { by: c.by }) }
  }
  return null
}

/** Squares from the middle of a track to the far side of its train. */
const HALF_TRAIN = 0.07
/** Metres a train has to be over a square it only leans out over, for what stands on that up to its very edge: a house, a station, a heart's own; Infinity over none of them. */
export function besideM(park: FbPark, c: number, own: number): number {
  if (c < 0 || (own >= 0 && park.owner[c] === own)) return 0
  if (park.about?.tall.has(c)) return Infinity
  const high = park.about?.high.get(c), up = high === undefined ? 0 : high + 0.5
  if (park.kind[c] !== KIND.building) return up
  const house = buildingById(park, park.owner[c]!), post = house ? undefined : linesHere(park).find((l) => l.id === park.owner[c])?.posts.find((p) => p.what === 'station' && !p.at && squareCells(p.corner, LINE.side)?.includes(c))
  return Math.max(up, house ? ROOF_M[house.kind] + 1 : post ? LINE_STANDS.station : 0)
}
/** The squares a train leans out over within a stretch of track, its middle on another or on the very edge: how low it is there, and where along it. */
export function besidesOf(points: readonly Pick<TrackPoint, 'x' | 'y' | 's' | 'h' | 'glass'>[]): Over[] {
  const out = new Map<number, { cell: number; low: number; high: number; from: number; to: number }>()
  for (const p of points) if (!p.glass) for (const dx of [-HALF_TRAIN, HALF_TRAIN]) for (const dy of [-HALF_TRAIN, HALF_TRAIN]) {
    const cell = cellOf(Math.floor(p.x + dx), Math.floor(p.y + dy)), o = out.get(cell)
    if (cell < 0) continue
    if (o) { o.low = Math.min(o.low, p.h); o.high = Math.max(o.high, p.h); o.to = p.s } else out.set(cell, { cell, low: p.h, high: p.h, from: p.s, to: p.s })
  }
  return [...out.values()]
}
/** What a train would brush in passing, or null; a coaster that stands may go on as it does. */
export function sidesFault(park: FbPark, points: readonly Pick<TrackPoint, 'x' | 'y' | 's' | 'h' | 'glass'>[], own: number): Refusal | null {
  let was: ReadonlySet<number> | null = null
  for (const o of besidesOf(points)) {
    const m = besideM(park, o.cell, own)
    if (o.low >= m) continue
    if (!was) { const mine = own < 0 ? undefined : coasterById(park, own); was = new Set(besidesOf((mine && runFor(mine)?.points) ?? []).filter((q) => q.low < besideM(park, q.cell, own)).map((q) => q.cell)) }
    if (!was.has(o.cell)) return m === Infinity ? { code: 'tall', cell: o.cell } : { code: 'low', cell: o.cell, needM: m }
  }
  return null
}

/** The most steps a piece may rise, and fall. */
export const stepsOf = (long: number): { readonly rise: number; readonly fall: number } => ({ rise: Math.max(1, Math.floor(long * COASTER.rise + 1e-6)), fall: Math.max(1, Math.floor(long * COASTER.fall + 1e-6)) })
const steep = (a: TrackNode, b: TrackNode, p: PieceShape): boolean => { const s = stepsOf(longOf(a.way, p)); return b.up - a.up > s.rise || a.up - b.up > s.fall }

/** The ground a track takes: its posts, one at most every so many squares, and every free square it passes too low to walk or build under. */
export interface TrackGround { readonly posts: readonly number[]; readonly cells: readonly number[]; readonly fault: Refusal | null }
export function groundOf(park: FbPark, run: Pick<TrackRun, 'points' | 'whole' | 'long'>, own: number, station: Pick<CoasterStation, 'corner'>): TrackGround {
  const mine = new Set(stationCells(station)), cells = new Set<number>(), posts: number[] = []
  const free = (c: number): boolean => !mine.has(c) && (park.kind[c] === KIND.free || (own >= 0 && park.owner[c] === own))
  let last = 0.5, spare: Over | null = null, fault: Refusal | null = null
  for (const o of overOf(run.points)) {
    // Glass stands on the ground it goes through.
    if (o.glass) { if (free(o.cell)) cells.add(o.cell); last = o.to; spare = null; continue }
    if (!free(o.cell)) { if (!mine.has(o.cell) && o.from - last > COASTER.post && !spare) fault ??= { code: 'post', cell: o.cell }; else if (spare && o.from - last > COASTER.post) { posts.push(spare.cell); last = (spare.from + spare.to) / 2; spare = null } continue }
    if (o.low < COASTER_CLEAR.path || (park.terrain[o.cell] === 'forest' && o.low < COASTER_CLEAR.woods)) cells.add(o.cell)
    const s = (o.from + o.to) / 2
    // Not every square, where there is room; but the last one before a pen or a house that is longer than a span.
    if (s - last >= COASTER.postWanted - 0.2 && !park.about?.kept.has(o.cell)) { posts.push(o.cell); last = s; spare = null } else spare = o
  }
  if (run.whole && run.long - last > COASTER.post + 0.5 && !spare) fault ??= { code: 'post', cell: mine.values().next().value! }
  for (const c of posts) cells.add(c)
  return { posts: [...new Set(posts)], cells: [...cells], fault }
}

/** The posts of a coaster that stands. */
export function postsOf(park: FbPark, c: FbCoaster): readonly number[] {
  return groundOf(park, runFor(c)!, c.id, c.station).posts
}

/** A park with a new coaster's station on it and the path to its door, before any track: what the hand draws over, so that the way people come by is never built shut. */
export interface Stood { readonly park: FbPark; readonly id: number; readonly path: readonly number[]; readonly pathM: number }
const stoodKept = new WeakMap<FbPark, Map<string, Stood | Refusal>>()
export function stood(park: FbPark, station: CoasterStation): Stood | Refusal {
  let of = stoodKept.get(park)
  if (!of) stoodKept.set(park, (of = new Map()))
  const key = `${station.corner}${station.turn}${station.door}`
  let out = of.get(key)
  if (!out) {
    const fault = postFault(park, stationPost(station)), draft = draftOf(park), id = park.nextId, cells = stationCells(station)
    if (fault) out = fault
    else {
      occupy(draft, cells, id)
      const way = isPath(draft.kind[station.door]!) ? { cells: [], priceM: 0 } : lay(draft, park, 'path', station.door, cells)
      // People come by it under a track that stands there: high enough, or not at all.
      // Nor does it stand under the cabins of a gondola that go lower than its roof.
      const roof = linesHere(park).flatMap((l) => cabinsOver(park, l)).find((f) => cells.includes(f.cell) && f.low < STATION_ROOF + CABIN_CLEAR.spare)
      const low = roof ? { code: 'under-line' as const, cell: roof.cell } : way && (way.cells.reduce<Refusal | null>((no, c) => no ?? trackOver(park, c, COASTER_CLEAR.path), null) ?? wayDownOver(park, way.cells))
      out = low ? low : way ? { park: draft, id, path: way.cells, pathM: way.priceM } : { code: 'no-path', cell: station.door }
    }
    of.set(key, out)
  }
  return out
}

/** The first thing wrong with a whole track, or null; and what it takes of the ground. `park` has its station already, `own` its id. */
export function trackFault(park: FbPark, station: CoasterStation, track: readonly TrackNode[], own: number): { readonly fault: Refusal | null; readonly run: TrackRun | null; readonly cells: readonly number[] } {
  const no = (fault: Refusal, run: TrackRun | null = null): ReturnType<typeof trackFault> => ({ fault, run, cells: [] })
  if (!track.length || !sameEnd(track.at(-1)!, endsOfStation(station).home)) return no({ code: 'half-track' })
  const run = runFor({ station, track })
  if (!run?.whole) return no({ code: 'half-track' }, run)
  for (const q of run.pieces) if ((q.to.up < COASTER.up.least && q.to.up !== 0) || q.to.up > COASTER.up.most || steep(q.from, q.to, q.shape)) return no({ code: 'steep', cell: q.to.cell }, run)
  if (run.long < COASTER.least) return no({ code: 'half-track' }, run)
  const glass = trackTunnels(park, track, run.points, own)
  if ('code' in glass) return no(glass, run)
  const crossed = crossedBy(park, own), ends = new Set(stationCells(station))
  // Its own station: only the piece that leaves it and the one that comes home are on its ground.
  const over = crossesOf(run.points), roofed = over.find((o) => ends.has(o.cell) && o.from > 1.6 && o.to < run.long - 1.6 && o.low < STATION_ROOF + 2)
  if (roofed) return no({ code: 'low', cell: roofed.cell, needM: STATION_ROOF + 2 }, run)
  const bad = overFault(park, over.filter((o) => !ends.has(o.cell)), own, crossed, TRACK_SLACK) ?? sidesFault(park, run.points, own) ?? selfFault(over)
  if (bad) return no(bad, run)
  const ground = groundOf(park, run, own, station)
  return { fault: ground.fault, run, cells: ground.cells }
}
/** The track strikes itself: two times over one square, too near each other in height. */
function selfFault(over: readonly Over[]): Refusal | null {
  const was = new Map<number, Over[]>()
  for (const o of over) {
    const before = was.get(o.cell) ?? []
    for (const b of before) if (o.from - b.to > 1 && o.low < b.high + COASTER_CLEAR.track - 1.2 && o.high > b.low - COASTER_CLEAR.track + 1.2) return { code: 'low', cell: o.cell < 0 ? besideCorner(o.cell) : o.cell, needM: b.high + COASTER_CLEAR.track }
    was.set(o.cell, [...before, o])
  }
  return null
}

/** Whether every standing coaster still clears what stands under it: asked after anything is built. */
export function coastersClear(park: FbPark, was?: FbPark): Refusal | null {
  const struck = (on: FbPark, c: FbCoaster): Refusal | null => { const ends = new Set(stationCells(c.station)); return overFault(on, crossesOf(runFor(c)!.points).filter((o) => !ends.has(o.cell)), c.id, crossedBy(on, c.id), TRACK_SLACK) }
  for (const c of park.coasters ?? []) {
    const bad = struck(park, c)
    // What was wrong with a track before is not the fault of what is built now.
    if (!bad || (was?.coasters?.some((x) => x.id === c.id && x.track === c.track) && JSON.stringify(struck(was, c)) === JSON.stringify(bad))) continue
    return { code: 'under-track', cell: 'cell' in bad ? bad.cell : -1 }
  }
  return null
}

// ------------------------------------------------------------------ what it costs

/** One piece's price, its chain aside: by its length, and the height it stands at. */
export function pieceM(from: TrackNode, to: TrackNode): number {
  const p = shapeOf(from, to), P = COASTER.priceM
  if (!p) return 0
  const long = longOf(from.way, p)
  // Glass by the square, its mouths with the first piece of it.
  if (to.glass) return cents(long * (P.square + TUNNEL.priceM.square) + (from.glass ? 0 : glassM(0)))
  return cents(long * (P.square + P.step * Math.max(0, (from.up + to.up) / 2 - COASTER.up.least)))
}
const chainSquares = (run: TrackRun): number => run.pieces.reduce((n, q) => n + (q.chain ? q.long : 0), 0)
export const chainM = (run: TrackRun): number => cents(chainSquares(run) * COASTER.priceM.chain)
const keyOf = (a: TrackNode, b: TrackNode): string => `${a.cell},${a.way},${a.up}>${b.cell},${b.way},${b.up}${b.glass ? 'g' : ''}`
const piecesOf = (station: CoasterStation, track: readonly TrackNode[]): { key: string; m: number }[] => {
  const nodes = [endsOfStation(station).out, ...track]
  return track.map((to, i) => ({ key: keyOf(nodes[i]!, to), m: pieceM(nodes[i]!, to) }))
}

export interface CoasterPrice { readonly priceM: number; /** What went into it as it will stand. */ readonly costM: number }
/**
 * What a track costs to build or to change into. What is as it was on the drawing it was set down from costs half. In one
 * that is open a new piece costs a little over its price, and one taken out gives half back; before that every change is at cost.
 */
export function coasterPrice(park: FbPark, station: CoasterStation, track: readonly TrackNode[], run: TrackRun, was: FbCoaster | null, paper?: Drawing, trains = was?.trains ?? 1): CoasterPrice {
  const P = COASTER.priceM, pieces = piecesOf(station, track), half = paper ? new Set(piecesOf(station, placed(paper, station)).map((p) => p.key)) : null, share = paper?.shipped ? 0 : COASTER.drawingShare
  const of = (p: { key: string; m: number }): number => (half?.has(p.key) ? p.m * share : p.m)
  // Its chain is of the drawing as well. One sent along whole had paid for all its chain again, under "stands again for nothing" (day-4, D139).
  const own = paper ? chainM(runFor({ station, track: placed(paper, station) }) ?? run) : 0, all = chainM(run), chain_ = Math.min(all, own) * share + Math.max(0, all - own)
  const whole = cents((half ? P.station * share : P.station) + (trains - 1) * P.train + pieces.reduce((n, p) => n + of(p), 0) + chain_)
  if (!was) return { priceM: whole, costM: whole }
  const old = piecesOf(was.station, was.track), had = new Set(old.map((p) => p.key)), has = new Set(pieces.map((p) => p.key))
  const come = pieces.filter((p) => !had.has(p.key)), gone = old.filter((p) => !has.has(p.key)), chain = chainM(run) - chainM(runFor(was)!)
  const new_ = come.reduce((n, p) => n + p.m, 0), out = gone.reduce((n, p) => n + p.m, 0)
  const costM = cents(was.costM + new_ - out + chain)
  if (was.open === undefined) return { priceM: cents(costM - was.costM), costM }
  return { priceM: cents(new_ + come.length * COASTER.changeM - out * COASTER.sellShare + (chain > 0 ? chain : chain * COASTER.sellShare)), costM: Math.max(0, costM) }
}

/** Of a coaster that was sent along: the pieces that were not in it, how many of them have glass, and what they cost. Null for any other, and where there are none. */
export function newIn(station: CoasterStation, track: readonly TrackNode[], paper: Drawing | undefined): { readonly n: number; readonly glass: number; readonly m: number } | null {
  if (!paper?.shipped) return null
  const had = new Set(piecesOf(station, placed(paper, station)).map((p) => p.key)), fresh = piecesOf(station, track).filter((p) => !had.has(p.key))
  return fresh.length ? { n: fresh.length, glass: fresh.filter((p) => p.key.endsWith('g')).length, m: cents(fresh.reduce((n, p) => n + p.m, 0)) } : null
}

// ------------------------------------------------------------------ on paper

const EAST: Readonly<Record<Turn, number>> = { south: 0, west: 1, north: 2, east: 3 }
/** A point of a drawing, whose station's two by two squares have their corner at nought, turned by quarters about that station. */
function quarter(x: number, y: number, n: number): [number, number] {
  let a = x, b = y
  for (let k = 0; k < n; k++) [a, b] = [1 - b, a]
  return [a, b]
}
/** What a piece has besides its place, on paper as on the ground: its glass, its brake. */
const worn = ({ glass, brake }: Pick<TrackNode, 'glass' | 'brake'>): Pick<TrackNode, 'glass' | 'brake'> => ({ ...(glass ? { glass } : {}), ...(brake ? { brake } : {}) })
/** A drawing's track where its station stands. A square off the site is -1. */
export function placed(d: Pick<Drawing, 'track'>, st: Pick<CoasterStation, 'corner' | 'turn'>): TrackNode[] {
  const n = EAST[st.turn], x0 = xOf(st.corner), y0 = yOf(st.corner)
  return d.track.map((t) => { const [x, y] = quarter(t.x, t.y, n); return { cell: cellOf(x0 + x, y0 + y), way: ((t.way + 2 * n) % 8) as Way8, up: t.up, ...worn(t) } })
}
/** On the island: what came along from the zoo, on paper or in pieces, is known there still. */
export const fromZoo = (park: Pick<FbPark, 'about'>, d: Drawing | undefined): boolean => park.about !== undefined && (d?.zoo === true || d?.shipped === true)
/** A coaster as it goes on paper. */
export function drawingOf(c: Omit<FbCoaster, 'id' | 'costM' | 'best' | 'news'>, id: number, thrill: number): Drawing {
  const n = (4 - EAST[c.station.turn]) % 4, x0 = xOf(c.station.corner), y0 = yOf(c.station.corner)
  return {
    id, name: c.name, flip: c.station.flip, look: c.look, ink: c.ink, tune: c.tune, ...(c.head ? { head: c.head } : {}), thrill,
    track: c.track.map((t) => { const [x, y] = quarter(xOf(t.cell) - x0, yOf(t.cell) - y0, n); return { x, y, way: ((t.way + 2 * n) % 8) as Way8, up: t.up, ...worn(t) } }),
  }
}
/**
 * A drawing set down: the track as far as it fits from the station on, and the rest of it from the other end, with the squares
 * of what does not; nothing between them when all of it does.
 */
export interface SetDown {
  readonly before: readonly TrackNode[]
  readonly after: readonly TrackNode[]
  /** The whole of it as it would lie, and which of its pieces do not fit. */
  readonly track: readonly TrackNode[]
  readonly wrong: readonly number[]
  /** What is in the way of each of those (D294: day-6 tried nine times to set its own ride down over his pen, told "17 pieces do not fit" and never why). */
  readonly why: ReadonlyMap<number, Refusal>
}
export function setDown(park: FbPark, d: Drawing, station: CoasterStation): SetDown {
  const track = placed(d, station), { home, out } = endsOfStation(station), on = stood(park, station)
  if ('code' in on) return { before: [], after: [], track, wrong: track.map((_, i) => i), why: new Map(track.map((_, i) => [i, on])) }
  const crossed = crossedBy(on.park, on.id), ends = new Set(stationCells(station))
  const why = new Map<number, Refusal>()
  track.forEach((to, i) => {
    const from = i ? track[i - 1]! : out, run = to.cell < 0 || from.cell < 0 || !shapeOf(from, to) ? null : runFor({ station, track: track.slice(0, i + 1) })
    // Every piece of a drawing joins the one before it: one that does not has an end beyond the edge of the ground.
    const fault = run ? overFault(on.park, crossesOf(run.points.slice(run.pieces[i]!.a, run.pieces[i]!.b + 1)).filter((o) => !ends.has(o.cell)), on.id, crossed, 0.6) : ({ code: 'off-site' } as const)
    if (fault) why.set(i, fault)
  })
  // A tunnel stands whole or not at all, with the way down to it and up: where nobody lives under it, all of that is his to lay.
  for (const { a, b, fault } of trackFaults(on.park, track, track.every((t) => t.cell >= 0) ? runFor({ station, track })?.points ?? null : null, on.id)) {
    const because = fault ?? why.get(a) ?? why.get(b)
    if (because) { const [from, to] = together(track, a); for (let i = from; i <= to; i++) if (!why.has(i)) why.set(i, because) }
  }
  const wrong = [...why.keys()].sort((a, b) => a - b)
  if (!wrong.length) {
    const { fault, run } = trackFault(on.park, station, track, on.id)
    if (!fault) return { before: track, after: [], track, wrong, why }
    // Each piece fits by itself and the whole does not: it is the one over the square where it fails, as a rule too long a span between two posts.
    const cell = 'cell' in fault ? fault.cell : -1, at = run ? run.pieces.findIndex((q) => overOf(run.points.slice(q.a, q.b + 1)).some((o) => o.cell === cell)) : -1
    const [a, b] = together(track, at < 0 ? track.length - 1 : at)
    for (let i = a; i <= b; i++) { wrong.push(i); why.set(i, fault) }
  }
  const first = wrong[0]!, last = wrong.at(-1)!
  // What comes after the last that does not fit begins where that one was to end.
  const after = soundAfter(track, last).filter((t) => t.cell >= 0)
  return { before: sound(track, first), after: last < track.length - 1 && after.length && after.every((t, i) => i === 0 || shapeOf(after[i - 1]!, t)) ? after : [home], track, wrong, why }
}

// ------------------------------------------------------------------ the act

const refuse = (refusal: Refusal): Outcome => ({ ok: false, refusal })
const NONE: Laid = { path: [], lane: [], pathM: 0, laneM: 0 }
const NAMES = ['The Big One', 'The Runaway', 'The Long Drop', 'Old Thunder', 'The Mouse', 'The Whistler']
const freeName = ({ coasters = [] }: Where): string => NAMES.find((n) => !coasters.some((c) => c.name === n)) ?? `Coaster ${coasters.length + 1}`

function lift(draft: Draft, id: number): void {
  for (let c = 0; c < draft.owner.length; c++) if (draft.owner[c] === id) { draft.kind[c] = KIND.free; draft.owner[c] = -1 }
}
const occupy = (draft: Draft, cells: readonly number[], id: number): void => { for (const c of cells) { draft.kind[c] = KIND.building; draft.owner[c] = id } }

type Finish = (draft: Draft, priceM: number, laid: Laid) => Outcome
/** Who answers it, and what it gives: another of either is news. */
const saidOf = (park: FbPark, c: FbCoaster): string => { const r = readCoaster(park, c)!; return `${r.answers.map((a) => a.pen).sort().join()}:${Math.round(r.thrill * 2)}` }

export function coasterAct(park: FbPark, action: CoasterAction, finish: Finish): Outcome {
  if (park.round < COASTER.round) return refuse({ code: 'not-yet', round: COASTER.round })
  switch (action.do) {
    case 'lay': {
      const was = action.id === null ? null : coasterById(park, action.id) ?? null, { station, track } = action
      if (action.id !== null && !was) return refuse({ code: 'unknown', id: action.id })
      const on: Stood | Refusal = was ? { park, id: was.id, path: [], pathM: 0 } : stood(park, station)
      if ('code' in on) return refuse(on)
      const { id, pathM } = on, { fault, run, cells } = trackFault(on.park, station, track, id)
      if (fault || !run) return refuse(fault ?? { code: 'half-track' })
      if (was && JSON.stringify(was.track) === JSON.stringify(track)) return refuse({ code: 'same' })
      const paper = action.paper === undefined ? undefined : park.drawings?.find((d) => d.id === action.paper)
      const trains = Math.min(action.set?.trains ?? was?.trains ?? 1, trainsMost(run)), { priceM, costM } = coasterPrice(park, station, track, run, was, paper, was ? was.trains : trains)
      const draft = draftOf(on.park)
      if (was) lift(draft, id)
      else draft.nextId++
      const plain: FbCoaster = was
        ? { ...was, station, track, costM, trains: Math.min(was.trains, trainsMost(run)) }
        : {
          id, station, track, name: paper && !(park.coasters ?? []).some((c) => c.name === paper.name) ? paper.name : freeName(park), look: paper?.look ?? 'timber',
          ink: paper?.ink ?? { train: 'red', rails: 'gold', posts: 'cream' }, tune: paper?.tune ?? 'march', trains: 1, ...(paper?.head ? { head: paper.head } : {}), costM, best: 0, news: park.day, ...(fromZoo(park, paper) ? { zoo: true as const } : {}),
        }
      const made = dressed(park, plain, was ? { ...action.set, trains: plain.trains } : { ...action.set, trains })
      if (!made) return refuse({ code: 'name' })
      const c = glazed(park, made, was, trackTunnels(on.park, track, run.points, id) as readonly Tunnel[])
      occupy(draft, [...stationCells(station), ...cells], id)
      draft.coasters = was ? park.coasters!.map((x) => (x.id === id ? c : x)) : [...(park.coasters ?? []), c]
      draft.chalk = undefined
      // What came along stands now: from paper it is built again at half, as any other.
      if (paper?.shipped && !was) draft.drawings = park.drawings!.map((d) => { if (d !== paper) return d; const { shipped: _, ...rest } = d; return rest })
      prune(draft)
      const now: FbPark = { ...draft }, thrill = readCoaster(now, c)!.thrill
      const news = !was || was.open === undefined || saidOf(now, c) !== saidOf(park, was) ? park.day : was.news
      draft.coasters = draft.coasters.map((x) => (x.id === id ? { ...c, news, best: c.open === undefined ? 0 : Math.max(was?.best ?? 0, thrill) } : x))
      const allM = cents(priceM + pathM)
      return finish(Object.assign(draft, { coasterBack: { id, was, priceM: allM, ...earlier(park, id) } }), allM, { path: on.path, lane: [], pathM, laneM: 0 })
    }
    case 'set': {
      const was = coasterById(park, action.id)
      if (!was) return refuse({ code: 'unknown', id: action.id })
      const run = runFor(was)!, { set } = action
      if (set.trains !== undefined && (set.trains < 1 || set.trains > trainsMost(run))) return refuse({ code: 'same' })
      const made = dressed(park, was, set)
      if (!made) return refuse({ code: 'name' })
      const c = set.trains === undefined && set.blinds === undefined ? made : glazed(park, made, was, tunnelsBy(park, was.id), set.blinds)
      const more = (c.trains - was.trains) * COASTER.priceM.train, priceM = cents(more > 0 || was.open === undefined ? more : more * COASTER.sellShare)
      const draft = draftOf(park), opens = c.open !== undefined && was.open === undefined
      draft.coasters = park.coasters!.map((x) => (x.id === c.id ? { ...c, costM: cents(was.costM + more), ...(opens ? { news: park.day, best: readCoaster(park, c)!.thrill } : {}) } : x))
      if (priceM !== 0) draft.coasterBack = { id: c.id, was, priceM, ...earlier(park, c.id) }
      else if (park.coasterBack?.id === c.id) draft.coasterBack = alsoSet(park, park.coasterBack, set)
      return finish(draft, priceM, NONE)
    }
    case 'back': {
      const { coasterBack: back } = park
      if (!back) return refuse({ code: 'same' })
      const draft = draftOf(park), { was } = back
      lift(draft, back.id)
      draft.coasters = was ? park.coasters!.map((c) => (c.id === back.id ? was : c)) : park.coasters!.filter((c) => c.id !== back.id)
      if (was) occupy(draft, [...stationCells(was.station), ...groundOf({ ...park, kind: draft.kind, owner: draft.owner }, runFor(was)!, back.id, was.station).cells], back.id)
      prune(draft)
      if (back.decor) setOut(draft, back.decor)
      const before = back.before?.slice(0, -1), last = back.before?.at(-1)
      draft.coasterBack = last && { ...last, ...(before?.length ? { before } : {}) }
      return finish(draft, -back.priceM, NONE)
    }
    case 'chalk': return { ok: true, park: { ...park, chalk: action.chalk ?? undefined }, priceM: 0, laid: NONE }
    case 'draw': {
      const c = coasterById(park, action.id)
      if (!c) return refuse({ code: 'unknown', id: action.id })
      const d = drawingOf(c, Math.max(0, ...(park.drawings ?? []).map((x) => x.id)) + 1, readCoaster(park, c)!.thrill)
      // The same one drawn again takes the place of the last.
      const same = (x: Drawing): boolean => JSON.stringify(x.track) === JSON.stringify(d.track) && x.name === d.name
      return { ok: true, park: { ...park, drawings: [...(park.drawings ?? []).filter((x) => !same(x)), d] }, priceM: 0, laid: NONE }
    }
    case 'ship': {
      const c = coasterById(park, action.id)
      if (!c) return refuse({ code: 'unknown', id: action.id })
      if (isShipped(park, c)) return refuse({ code: 'same' })
      const priceM = shipM(c)
      if (park.cashM < priceM - 1e-9) return refuse({ code: 'cash', priceM, cashM: park.cashM })
      const d = drawingOf(c, Math.max(0, ...(park.drawings ?? []).map((x) => x.id)) + 1, readCoaster(park, c)!.thrill)
      return { ok: true, park: { ...park, cashM: park.cashM - priceM, drawings: [...(park.drawings ?? []).filter((x) => JSON.stringify(x.track) !== JSON.stringify(d.track)), { ...d, shipped: true }] }, priceM, laid: NONE }
    }
    case 'tear': return { ok: true, park: { ...park, drawings: (park.drawings ?? []).filter((d) => d.id !== action.drawing) }, priceM: 0, laid: NONE }
  }
}

/** A coaster with what its glass is to those behind it, as of today; none in one that has no tunnel. */
function glazed(park: FbPark, c: FbCoaster, was: FbCoaster | null, tunnels: readonly Tunnel[], blinds?: boolean): FbCoaster {
  const { glass: _, ...bare } = c, glass = wornNow(park, was, tunnels.map((t) => t.place), was ? roundsAMonth(runFor(was)!, was.trains) : 0, blinds === undefined ? was?.glass?.blinds : blinds ? park.day : undefined)
  return glass ? { ...bare, glass } : bare
}

/** As a gondola's (lineAct.ts): what was done to it before this, to be taken back after it; and what costs nothing, done to it as it was before too. */
const BACKS = 12
function earlier(park: FbPark, id: number): Pick<CoasterBack, 'before'> {
  if (park.coasterBack?.id !== id) return {}
  const { before = [], ...last } = park.coasterBack
  return { before: [...before, last].slice(-BACKS) }
}
function alsoSet(park: FbPark, back: CoasterBack, set: CoasterSet): CoasterBack {
  const on = <T extends Omit<CoasterBack, 'before'>>(b: T): T => ({ ...b, was: b.was && (dressed(park, b.was, set) ?? b.was) })
  return { ...on(back), ...(back.before ? { before: back.before.map(on) } : {}) }
}

function dressed(park: FbPark, c: FbCoaster, set: CoasterSet): FbCoaster | null {
  const name = set.name?.trim()
  if (name !== undefined && (!name || name.length > LINE_NAME_MAX)) return null
  const ink = { ...c.ink, ...set.ink }
  if (!Object.values(ink).every((x) => (LINE_INKS as readonly LineInk[]).includes(x))) return null
  if ((set.tune !== undefined && !LINE_TUNES.includes(set.tune)) || (set.look !== undefined && !COASTER_LOOKS.includes(set.look))) return null
  const out: { -readonly [K in keyof FbCoaster]: FbCoaster[K] } = { ...c, ink }
  if (name !== undefined) { out.name = name; out.named = true }
  if (set.look !== undefined) out.look = set.look
  if (set.tune !== undefined) out.tune = set.tune
  if (set.trains !== undefined) out.trains = set.trains
  if (set.fareM !== undefined) out.fareM = Math.max(0, Math.round(set.fareM / LINE_DRAW.fareStepM)) * LINE_DRAW.fareStepM
  if (set.camera !== undefined) out.camera = set.camera
  if (set.head !== undefined) {
    const p = penById(park, set.head)
    if (!p) delete (out as { head?: unknown }).head
    else out.head = { pen: p.id, species: p.species, name: p.name, ...(p.coat ? { coat: p.coat } : {}), ...(p.genes ? { genes: p.genes } : {}) }
  }
  if (set.open && out.open === undefined) out.open = park.day
  return out
}

/** $M it costs to send along what a coaster is built of; and whether it was paid for as it stands now. */
export const shipM = (c: FbCoaster): number => cents(c.costM * COASTER.shipShare)
export const isShipped = (park: Pick<FbPark, 'drawings'>, c: FbCoaster): boolean => { const track = JSON.stringify(drawingOf(c, 0, 0).track); return park.drawings?.some((d) => d.shipped && JSON.stringify(d.track) === track) === true }

/** What of a zoo's coasters goes along when it is left: every drawing he kept, and one of each that stands open and has none (R325). */
export function drawingsLeft(park: FbPark): readonly Drawing[] {
  const out = [...(park.drawings ?? [])]
  for (const c of park.coasters ?? []) {
    if (c.open === undefined) continue
    const d = drawingOf(c, Math.max(0, ...out.map((x) => x.id)) + 1, readCoaster(park, c)!.thrill)
    if (!out.some((x) => JSON.stringify(x.track) === JSON.stringify(d.track))) out.push(d)
  }
  return out
}

/** $M a coaster brings when it is sold: half of what went into it, and all of it before it has opened. */
/** And one that is packed for the island what that cost: it does not go along then. Packed for $8.9M and sold for $17.8M it had gone all the same, to be set down there for nothing, and stood in no list of what does (2027-01-02). */
export const coasterSoldM = (park: Pick<FbPark, 'drawings'>, c: FbCoaster): number => cents(c.costM * (c.open === undefined ? 1 : COASTER.sellShare) + (isShipped(park, c) ? shipM(c) : 0))
export function sellCoaster(park: FbPark, id: number, finish: Finish): Outcome {
  const c = coasterById(park, id)!, draft = draftOf(park)
  lift(draft, id)
  draft.coasters = park.coasters!.filter((x) => x.id !== id)
  if (isShipped(park, c)) { const track = JSON.stringify(drawingOf(c, 0, 0).track); draft.drawings = park.drawings!.map((d) => { const { shipped, ...paper } = d; return shipped && JSON.stringify(d.track) === track ? paper : d }) }
  prune(draft)
  return finish(draft, -coasterSoldM(park, c), NONE)
}
/** What a drawing costs set down anew, $M: what its pieces, its station and its chain come to, at a drawing's share. It hangs on its ways and heights and not on the ground. */
export function drawingM(d: Drawing): number {
  const station = whereItLies(d), track = placed(d, station), run = runFor({ station, track })
  return cents(COASTER.drawingShare * (COASTER.priceM.station + piecesOf(station, track).reduce((n, p) => n + p.m, 0) + (run ? chainM(run) : 0)))
}
/** A place on the plan where the whole of a drawing lies: a piece off its edge is on no square and had no price ("$9.8M" on the tile, and $16.6M to pay, 2026-12-31). */
function whereItLies(d: Drawing): CoasterStation {
  const on = TURNS.flatMap((turn): CoasterStation[] => {
    const all = [[0, 0], [LINE.side - 1, LINE.side - 1], ...d.track.map((t) => quarter(t.x, t.y, EAST[turn]))] as const, [x, y] = [0, 1].map((k) => -Math.min(...all.map((p) => p[k]!))) as [number, number]
    return all.every((p) => cellOf(x + p[0]!, y + p[1]!) >= 0) ? [{ corner: cellOf(x, y), turn, door: 0, flip: d.flip }] : []
  })
  return on[0] ?? { corner: cellOf(W >> 1, H >> 1), turn: 'south', door: 0, flip: d.flip }
}
