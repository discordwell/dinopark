/**
 * Where the next piece of a coaster can go, and the way it would find by itself (11 section 2b, R324). The hand proposes: a
 * piece goes as near to the height the player wishes as what stands there and the train allow; pointed farther than one piece
 * reaches it lays several, as a path lays itself; and *Bring it home* is the same search with the station for its end. It
 * finds the plainest way, so that there is something to better.
 */
import { COASTER, COASTER_CLEAR } from '../data/coaster.ts'
import type { Refusal } from './actions.ts'
import { SHAPES, endOf, endsOfStation, lineOf, longOf, metresOf, runFor, sameEnd, sameStation, shapeOf, type PieceShape, turned } from './coaster.ts'
import { besideM, besidesOf, cornerAt, crossedBy, crossesOf, groundOf, needsAt, overFault, overOf, sidesFault, stationCells, STATION_OVER, stepsOf, stood, trackFault, type Crossed } from './coasterAct.ts'
import { sound, soundAfter } from './tunnel.ts'
import { H, KIND, W, xOf, yOf, cellOf, type Chalk, type CoasterStation, type FbPark, type TrackNode, type Way8 } from './park.ts'

/** What is laid from the station on, what it is to come to, and the standing coaster it is a change of. */
export type Half = Pick<Chalk, 'station' | 'before' | 'after' | 'of'>
export const headOf = (h: Pick<Half, 'station' | 'before'>): TrackNode => h.before.at(-1) ?? endsOfStation(h.station).out
/** The end the track is to come to: the station's mouth, or where the rest of it begins. */
export const goalOf = (h: Pick<Half, 'station' | 'after'>): TrackNode => h.after[0] ?? endsOfStation(h.station).home
/** The whole track, once the last piece laid comes to the rest of it; null before. */
export const wholeOf = (h: Half, add: readonly TrackNode[] = []): readonly TrackNode[] | null => {
  const all = [...h.before, ...add], goal = goalOf(h)
  return all.length && sameEnd(all.at(-1)!, goal) ? [...all, ...h.after.slice(1)] : null
}

/**
 * Whether the click that builds it takes the whole track, asked of the rule that builds it: each piece may stand and the whole not, for it
 * is too short, or too low where the new pieces meet the old. (day-2, 2026-12-24: a way home was offered that the island then refused, and
 * the refusal was read as "+0 guests".)
 */
export const builds = (park: FbPark, h: Half, add: readonly TrackNode[]): boolean => {
  const all = wholeOf(h, add)
  return all !== null && !trackFault(park, h.station, all, h.of ?? -1).fault
}

/** The squares a coaster in chalk stands on and goes over: nothing is proposed there (R360). */
export function chalkGround(c: Pick<Half, 'station' | 'before' | 'after'>): ReadonlySet<number> {
  const out = new Set(stationCells(c.station)), run = c.before.length ? runFor({ station: c.station, track: c.before }) : null
  for (const o of overOf(run?.points ?? [])) out.add(o.cell)
  for (let i = 1; i < c.after.length; i++) { const a = c.after[i - 1]!, p = shapeOf(a, c.after[i]!); if (p) for (const o of overOf(lineOf(a, p, c.after[i]!.up))) out.add(o.cell) }
  return out
}

const crossedKept = new WeakMap<readonly TrackNode[], { readonly park: FbPark; readonly station: CoasterStation; readonly after: readonly TrackNode[]; readonly crossed: Crossed }>()
/** The track that stands already, the other coasters' and this one's own two halves. */
function crossedIn(park: FbPark, h: Half): Crossed {
  const kept = crossedKept.get(h.before)
  if (kept && kept.park === park && kept.after === h.after && sameStation(kept.station, h.station)) return kept.crossed
  const all = new Map(crossedBy(park, h.of ?? -1)), ahead = headOf(h).cell, goal = goalOf(h).cell
  const add = (cell: number, low: number, high: number): void => { if (cell !== ahead && cell !== goal) all.set(cell, [...(all.get(cell) ?? []), { low, high }]) }
  const ends = new Set(stationCells(h.station))
  for (const o of crossesOf(runFor({ station: h.station, track: h.before })?.points ?? [])) if (!ends.has(o.cell)) add(o.cell, o.low, o.high)
  for (let i = 1; i < h.after.length; i++) {
    const a = h.after[i - 1]!, p = shapeOf(a, h.after[i]!)
    if (p) for (const o of crossesOf(lineOf(a, p, h.after[i]!.up))) if (!ends.has(o.cell)) add(o.cell, o.low, o.high)
  }
  for (const c of ends) add(c, 0, STATION_OVER)
  crossedKept.set(h.before, { park, station: h.station, after: h.after, crossed: all })
  return all
}

export interface Fit { readonly to: TrackNode; readonly fault: Refusal | null }
/**
 * The piece `shape` laid on, as near to the height `wish` as it may be: within what a train climbs and falls, over what stands
 * there. With a fault where it cannot go at any height.
 */
export function fitted(park: FbPark, h: Half, shape: PieceShape, wish: number, exact = false): Fit | null {
  const from = headOf(h), flat = endOf(from, shape)
  if (!flat) return null
  const { rise, fall } = stepsOf(longOf(from.way, shape)), least = Math.max(COASTER.up.least, from.up - fall), most = Math.min(COASTER.up.most, from.up + rise)
  const ends = new Set(stationCells(h.station)), crossed = crossedIn(park, h), own = h.of ?? -1
  const ups = Array.from({ length: most - least + 1 }, (_, i) => least + i).sort((a, b) => Math.abs(a - wish) - Math.abs(b - wish) || b - a)
  let why: Refusal | null = null
  for (const up of exact ? ups.filter((u) => u === wish) : ups) {
    const to = { ...flat, up }, run = runFor({ station: h.station, track: [...h.before, to] })!, q = run.pieces.at(-1)!
    const fault = overFault(park, crossesOf(run.points.slice(q.a, q.b + 1)).filter((o) => !(ends.has(o.cell) && (o.cell === from.cell || o.cell === flat.cell))), own, crossed, 0.3) ?? sidesFault(park, run.points.slice(q.a, q.b + 1), own)
    if (!fault) { const ground = groundOf(park, { ...run, whole: false }, own, h.station); return { to, fault: ground.fault } }
    why ??= fault
  }
  return { to: { ...flat, up: ups[0] ?? from.up }, fault: exact && !why ? { code: 'steep', cell: flat.cell } : why }
}

export interface Next { readonly shape: PieceShape; readonly to: TrackNode; /** It brings the track to its goal. */ readonly closes: boolean }
/** Every piece that can be laid on now, at about the height wished. The one that comes to the goal is laid at the goal's own height. */
export function nextPieces(park: FbPark, h: Half, wish: number): readonly Next[] {
  const from = headOf(h), goal = goalOf(h), out: Next[] = []
  for (const shape of SHAPES[from.way]!) {
    const flat = endOf(from, shape)
    if (!flat) continue
    if (flat.cell === goal.cell) {
      if (flat.way !== goal.way) continue
      const f = fitted(park, h, shape, goal.up, true)
      if (f && !f.fault && builds(park, h, [f.to])) out.push({ shape, to: f.to, closes: true })
      continue
    }
    const f = fitted(park, h, shape, wish)
    if (f && !f.fault) out.push({ shape, to: f.to, closes: false })
  }
  return out
}

/** Whether so many pieces can be laid after the last one, at any height; what comes home needs nothing after it. */
export function goesOn(park: FbPark, h: Half, pieces = 2): boolean {
  const from = headOf(h), goal = goalOf(h)
  return SHAPES[from.way]!.some((shape) => {
    const flat = endOf(from, shape), closes = flat?.cell === goal.cell
    if (!flat || (closes && flat.way !== goal.way)) return false
    const f = fitted(park, h, shape, closes ? goal.up : from.up, closes)
    return f !== null && !f.fault && (closes ? builds(park, h, [f.to]) : pieces < 2 || goesOn(park, { ...h, before: [...h.before, f.to] }, pieces - 1))
  })
}
/** Why they cannot: what most of the pieces from there, or from where one of them leads, run into, and of two alike what stands straight ahead. */
export function blockedBy(park: FbPark, h: Half, pieces = 2): Refusal {
  const from = headOf(h), found = new Map<string, { n: number; why: Refusal }>()
  for (const shape of [...SHAPES[from.way]!].sort((a, b) => Math.abs(a.by) - Math.abs(b.by))) {
    const fit = endOf(from, shape) && fitted(park, h, shape, from.up)
    if (fit && !fit.fault && pieces < 2) continue
    const why: Refusal = !fit ? { code: 'off-site' } : fit.fault ?? blockedBy(park, { ...h, before: [...h.before, fit.to] }, pieces - 1)
    // One thing is in the way however many of its squares are.
    const key = why.code === 'low' || why.code === 'tall' ? `${why.code}${park.owner[why.cell]}` : why.code, was = found.get(key)
    if (was) was.n++
    else found.set(key, { n: 1, why })
  }
  return [...found.values()].reduce((a, b) => (b.n > a.n ? b : a), { n: 0, why: { code: 'off-site' } as Refusal }).why
}

/** Squares a piece passes over from where it begins. */
const feet = new Map<string, readonly { readonly dx: number; readonly dy: number; readonly from: number; readonly to: number }[]>()
export function footOf(way: Way8, p: PieceShape): readonly { readonly dx: number; readonly dy: number; readonly from: number; readonly to: number }[] {
  const key = `${way}:${p.dx},${p.dy},${p.by}`
  let out = feet.get(key)
  if (!out) {
    const x = W >> 1, y = H >> 1, long = longOf(way, p)
    feet.set(key, (out = overOf(lineOf({ cell: cellOf(x, y), way, up: 1 }, p, 1)).map((o) => ({ dx: xOf(o.cell) - x, dy: yOf(o.cell) - y, from: o.from / long, to: o.to / long }))))
  }
  return out
}

/** And the corners between squares it goes across, from the corner before the square it begins in. */
const turns = new Map<string, readonly { readonly dx: number; readonly dy: number; readonly from: number; readonly to: number }[]>()
function cornersUnder(way: Way8, p: PieceShape): readonly { readonly dx: number; readonly dy: number; readonly from: number; readonly to: number }[] {
  const key = `${way}:${p.dx},${p.dy},${p.by}`
  let out = turns.get(key)
  if (!out) {
    const x = W >> 1, y = H >> 1, long = longOf(way, p)
    turns.set(key, (out = crossesOf(lineOf({ cell: cellOf(x, y), way, up: 1 }, p, 1)).filter((o) => o.cell < 0).map((o) => ({ dx: ((-2 - o.cell) % (W + 1)) - x, dy: Math.floor((-2 - o.cell) / (W + 1)) - y, from: o.from / long, to: o.to / long }))))
  }
  return out
}

/** And the squares its trains lean out over. */
const sides = new Map<string, ReturnType<typeof footOf>>()
function besidesUnder(way: Way8, p: PieceShape): ReturnType<typeof footOf> {
  const key = `${way}:${p.dx},${p.dy},${p.by}`
  let out = sides.get(key)
  if (!out) {
    const x = W >> 1, y = H >> 1, long = longOf(way, p)
    sides.set(key, (out = besidesOf(lineOf({ cell: cellOf(x, y), way, up: 1 }, p, 1)).map((o) => ({ dx: xOf(o.cell) - x, dy: yOf(o.cell) - y, from: o.from / long, to: o.to / long }))))
  }
  return out
}

/** What a piece, and a curve taken tight, weigh beside a square of track. */
const WEIGHS = { piece: 0.35, tight: 0.7, curve: 0.25, high: 0.05 }
interface Step { readonly at: TrackNode; readonly cost: number; readonly bare: number; readonly was: Step | null; done: boolean }
/** Many ends at once: those of each square, how far about `cell` they lie, and what to do with the way to one: true to stop there. */
interface Any { readonly ends: ReadonlyMap<number, readonly TrackNode[]>; readonly wide: number; readonly found: (at: TrackNode, way: readonly TrackNode[]) => boolean }
/**
 * The plainest way from where the track ends to `to`: a square, or an end with its way and height. `cruise`: the height it
 * goes at between. Null where there is none.
 */
function searched(...of: Parameters<typeof searching>): TrackNode[] | null {
  for (const steps = searching(...of); ; ) { const s = steps.next(); if (s.done) return s.value }
}
/** A piece from one of the eight ways, with all that is the same of it wherever it lies: asked of a table of words at every place, it was a quarter of a search (2026-12-31). */
interface Piece { readonly dx: number; readonly dy: number; readonly to: Way8; readonly by: number; readonly long: number; readonly rise: number; readonly fall: number; readonly foot: ReturnType<typeof footOf>; readonly sides: ReturnType<typeof footOf>; readonly corners: ReturnType<typeof footOf> }
const pieces: (readonly Piece[] | undefined)[] = []
const piecesFrom = (way: Way8): readonly Piece[] => (pieces[way] ??= SHAPES[way]!.map((p): Piece => { const long = longOf(way, p); return { dx: p.dx, dy: p.dy, to: turned(way, p.by), by: p.by, long, ...stepsOf(long), foot: footOf(way, p), sides: besidesUnder(way, p), corners: cornersUnder(way, p) } }))
/** Places looked at in one go of a search that is made a piece at a time: about a millisecond. */
const GO = 200
/** Heights there are, for the place each way and height of a square has among those found. */
const UPS = 12
function* searching(park: FbPark, h: Half, to: { readonly cell: number; readonly end?: TrackNode; readonly any?: Any }, cruise: number, wish: number, most = 9000): Generator<void, TrackNode[] | null> {
  const own = h.of ?? -1, crossed = crossedIn(park, h), crosses = crossed.size > 0, start = headOf(h), goal = goalOf(h), ends = new Set(stationCells(h.station)), { kind, owner } = park, { end } = to
  const best: (Step | undefined)[] = [], heap: Step[] = []
  const push = (s: Step): void => {
    let i = heap.length
    heap.push(s)
    for (; i > 0;) { const p = (i - 1) >> 1, q = heap[p]!; if (q.cost <= s.cost) break; heap[i] = q; i = p }
    heap[i] = s
  }
  const pop = (): Step | undefined => {
    const top = heap[0], last = heap.pop(), n = heap.length
    if (n && last) {
      let i = 0
      for (;;) { const l = 2 * i + 1, r = l + 1; let m = i, c = last.cost; if (l < n && heap[l]!.cost < c) { m = l; c = heap[l]!.cost } if (r < n && heap[r]!.cost < c) m = r; if (m === i) break; heap[i] = heap[m]!; i = m }
      heap[i] = last
    }
    return top
  }
  // What a square wants of what goes over it, and of what leans out over it: the same for the whole of a search.
  const needs: number[] = [], leans: number[] = []
  const need = (c: number): number => { let m = needs[c]; if (m === undefined) { const n = needsAt(park, c, own); needs[c] = m = 'code' in n ? Infinity : n.m } return m }
  const lean = (c: number): number => (c < 0 ? besideM(park, c, own) : (leans[c] ??= besideM(park, c, own)))
  const toX = xOf(to.cell), toY = yOf(to.cell), wide = to.any ? to.any.wide : 0
  const heur = (x: number, y: number): number => { const dx = Math.abs(x - toX), dy = Math.abs(y - toY), far = dx > dy ? dx : dy; return to.any ? Math.max(0, far - wide) : far }
  push({ at: start, cost: heur(xOf(start.cell), yOf(start.cell)), bare: 0, was: null, done: false })
  for (let guard = 0; guard < most; guard++) {
    if (guard % GO === GO - 1) yield
    const s = pop()
    if (!s) return null
    if (s.done) continue
    s.done = true
    const { at } = s
    if (to.any && s.was && to.any.ends.get(at.cell)?.some((e) => e.way === at.way && e.up === at.up)) {
      const way: TrackNode[] = []
      for (let k: Step = s; k.was; k = k.was) way.unshift(k.at)
      if (to.any.found(at, way)) return null
      // On the ground outside a mouth there is no going on but in.
      if (at.up === 0) continue
    }
    if (!to.any && s.was && at.cell === to.cell && (!end || (at.way === end.way && at.up === end.up))) {
      const out: TrackNode[] = []
      for (let k: Step = s; k.was; k = k.was) out.unshift(k.at)
      return out
    }
    const x = xOf(at.cell), y = yOf(at.cell), low0 = metresOf(at.up), here = heur(x, y), inStation = at.cell === start.cell || at.cell === goal.cell
    for (const p of piecesFrom(at.way)) {
      const px = x + p.dx, py = y + p.dy, cell = cellOf(px, py)
      if (cell < 0 || (cell === goal.cell && !(end && p.to === end.way))) continue
      const last = !to.any && cell === to.cell, { long, rise, fall, foot } = p
      const any = to.any?.ends.get(cell)?.filter((e) => e.way === p.to).map((e) => e.up) ?? []
      const aims = end && last ? [end.up] : any.length ? [cruise, ...any] : [last ? wish : cruise], leadsIn = inStation || cell === start.cell || cell === goal.cell
      for (let j = 0; j < aims.length; j++) {
        const aim = aims[j]!, exact = (end !== undefined && last) || j > 0
        let up = Math.min(at.up + rise, Math.max(at.up - fall, aim, aim === 0 ? 0 : COASTER.up.least))
        let bare = s.bare, ok = true
        // As high as what it goes over wants, if it can be.
        for (let tries = 0; tries < 3; tries++) {
          ok = true
          const by = metresOf(up) - low0, more = up !== at.up ? 0.9 : 0
          for (const f of foot) {
            const c = cellOf(x + f.dx, y + f.dy)
            if (c < 0) { ok = false; break }
            // Within the station's own ends it clears whatever there is.
            if (leadsIn && (c === start.cell || c === goal.cell) && (c === at.cell || c === cell) && ends.has(c)) continue
            const a = low0 + by * f.from, b = low0 + by * f.to, low = Math.min(a, b)
            let m = need(c) + more
            if (crosses) { const high = Math.max(a, b); for (const o of crossed.get(c) ?? []) if (low < o.high + COASTER_CLEAR.track && high > o.low - COASTER_CLEAR.track) m = Math.max(m, o.high + COASTER_CLEAR.track) }
            if (low < m - 0.2) { ok = false; break }
          }
          if (ok) for (const f of p.sides) if (Math.min(low0 + by * f.from, low0 + by * f.to) < lean(cellOf(x + f.dx, y + f.dy))) { ok = false; break }
          if (ok && crosses) for (const f of p.corners) {
            const a = low0 + by * f.from, b = low0 + by * f.to, low = Math.min(a, b), high = Math.max(a, b)
            if ((crossed.get(cornerAt(x + f.dx, y + f.dy)) ?? []).some((o) => low < o.high + COASTER_CLEAR.track && high > o.low - COASTER_CLEAR.track)) { ok = false; break }
          }
          if (ok || up >= at.up + rise || exact) break
          up++
        }
        if (!ok || (exact && up !== aim)) continue
        for (const f of foot) { const c = cellOf(x + f.dx, y + f.dy); bare = kind[c] === KIND.free || (own >= 0 && owner[c] === own) ? 0 : bare + (f.to - f.from) * long }
        if (bare > COASTER.post - 0.3) continue
        const cost = s.cost - here + long + WEIGHS.piece + (p.by === 2 || p.by === -2 ? (long < 2 ? WEIGHS.tight : WEIGHS.curve) : 0) + WEIGHS.high * up * long + heur(px, py)
        const key = (cell * 8 + p.to) * UPS + up, known = best[key]
        if (known && known.cost <= cost + 1e-9) continue
        if (known) known.done = true
        const next: Step = { at: { cell, way: p.to, up }, cost, bare, was: s, done: false }
        best[key] = next
        push(next)
      }
    }
  }
  return null
}

/** Whether pieces laid on one after another stand as they are. */
export function stands(park: FbPark, h: Half, add: readonly TrackNode[]): boolean {
  const run = runFor({ station: h.station, track: [...h.before, ...add] })
  if (!run) return false
  const from = run.pieces[h.before.length]?.a ?? 0, ends = new Set(stationCells(h.station)), over = crossesOf(run.points.slice(from)).filter((o) => !ends.has(o.cell))
  if (overFault(park, over, h.of ?? -1, crossedIn(park, h), 0.9) || sidesFault(park, run.points.slice(from), h.of ?? -1)) return false
  // Its own new pieces over each other.
  for (let i = 0; i < over.length; i++) for (let j = i + 1; j < over.length; j++) { const a = over[i]!, b = over[j]!; if (a.cell === b.cell && b.from - a.to > 1 && b.low < a.high + COASTER_CLEAR.track - 1 && b.high > a.low - COASTER_CLEAR.track + 1) return false }
  return !groundOf(park, { ...run, whole: false }, h.of ?? -1, h.station).fault
}

/** The pieces that take the track to a square farther off, or null. */
export function wayTo(park: FbPark, h: Half, cell: number, wish: number): readonly TrackNode[] | null {
  for (const cruise of [wish, 3, 5, 7]) {
    const way = searched(park, h, { cell }, cruise, wish)
    if (way && stands(park, h, way)) return way
  }
  return null
}
/** The pieces that take it to every one of so many ends, by cell, way and height, as far as a search of some size finds them (R351: the ways into a glass tunnel). */
export function waysToAny(park: FbPark, h: Half, ends: ReadonlyMap<number, readonly TrackNode[]>, cruise: number): ReadonlyMap<number, readonly TrackNode[]> {
  const out = new Map<number, readonly TrackNode[]>(), cells = [...ends.keys()]
  if (!cells.length) return out
  const mid = (of: (c: number) => number): number => Math.round((Math.min(...cells.map(of)) + Math.max(...cells.map(of))) / 2), cell = cellOf(mid(xOf), mid(yOf))
  const wide = cells.reduce((w, c) => Math.max(w, Math.abs(xOf(c) - xOf(cell)), Math.abs(yOf(c) - yOf(cell))), 0)
  searched(park, h, { cell, any: { ends, wide, found: (at, way) => { out.set((at.cell * 8 + at.way) * 12 + at.up, way); return out.size >= ANY.most } } }, cruise, cruise, ANY.steps)
  return out
}
/** Ends found, and squares looked at, after which it is enough. */
const ANY = { most: 60, steps: 1500 }
/** *Bring it home*: the pieces that take it to the station, or to the rest of a standing one; the lowest that clears everything and can be built. */
/** `round`: where the plainest is too short a ride, one that goes further out is looked for. */
export function wayHome(park: FbPark, h: Half, cruises?: readonly number[], most?: number, round?: boolean): readonly TrackNode[] | null {
  for (const steps = seekHome(park, h, cruises, most, round); ; ) { const s = steps.next(); if (s.done) return s.value }
}
/**
 * The same a millisecond or so at a time: so the hand can ask it of every piece he could lay while the page draws. `costs`: of all the heights the way that costs least, by this; without it the lowest
 * that does, by which the scripted players build. The hand's had a second chain lift where a way below had none: $25.6M became $32.3M with the pointer on the station (player d, 2026-12-30).
 */
export function* seekHome(park: FbPark, h: Half, cruises: readonly number[] = [2, 1, 3, 4, 5, 6, 8], most?: number, round = true, costs?: (way: readonly TrackNode[]) => number): Generator<void, readonly TrackNode[] | null> {
  const end = goalOf(h)
  let short = false, best: { readonly way: readonly TrackNode[]; readonly m: number } | null = null
  for (const cruise of cruises) {
    const way = yield* searching(park, h, { cell: end.cell, end }, cruise, end.up, most)
    yield
    if (!way || !stands(park, h, way)) continue
    if (builds(park, h, way)) {
      if (!costs) return way
      const m = costs(way)
      if (!best || m < best.m - 1e-9) best = { way, m }
      continue
    }
    short ||= (runFor({ station: h.station, track: wholeOf(h, way)! })?.long ?? 0) < COASTER.least
  }
  return best ? best.way : short && round ? yield* further(park, h, most ?? 2500) : null
}
/** The plainest way home makes too short a ride: out by a piece or two more, and home from there. */
function* further(park: FbPark, h: Half, most?: number, pieces = 2): Generator<void, readonly TrackNode[] | null> {
  const from = headOf(h), on = nextPieces(park, h, Math.max(2, from.up)).filter((n) => !n.closes).sort((a, b) => longOf(from.way, b.shape) - longOf(from.way, a.shape)).slice(0, 5)
  for (const { to } of on) {
    const next = { ...h, before: [...h.before, to] }
    for (const cruise of [2, 5]) {
      const end = goalOf(h), way = yield* searching(park, next, { cell: end.cell, end }, cruise, end.up, most)
      yield
      if (way && stands(park, next, way) && builds(park, next, way)) return [to, ...way]
    }
  }
  if (pieces > 1) for (const { to } of on.slice(0, 3)) { const way = yield* further(park, { ...h, before: [...h.before, to] }, most, pieces - 1); if (way) return [to, ...way] }
  return null
}
/** Steps up at which the hand lays its first piece. */
export const FIRST_UP = 6
const homes = new WeakMap<FbPark, Map<string, boolean>>()
/** A station by its place and the way round it stands. */
export const homeKey = (station: CoasterStation): string => `${station.corner},${station.turn},${station.door},${station.flip}`
/** The same where it has been asked already; undefined: nobody has yet. */
export const knownHome = (park: FbPark, station: CoasterStation): boolean | undefined => homes.get(park)?.get(homeKey(station))
/**
 * Whether a train that leaves a station could come home to it at all: a fence too high to come down over shuts some places in, a quarter of
 * them. Asked before it is set, as the pointer moves: a short search, which says no to two in a hundred where a longer one finds a way. And whether a piece can be laid from it that something can follow:
 * of 5,098 stations the hand offered two had none, and "Dead end" was all it said once one was set (tools/areas/coasterStarts.ts, 2026-12-30).
 */
export function comesHome(park: FbPark, station: CoasterStation): boolean {
  let of = homes.get(park)
  if (!of) homes.set(park, (of = new Map()))
  const key = homeKey(station)
  let out = of.get(key)
  if (out === undefined) {
    const on = stood(park, station)
    const h = !('code' in on) && { station, before: [], after: [], of: on.id }, end = h && goalOf(h)
    of.set(key, (out = h && end && !('code' in on) ? [2, 5].some((cruise) => { const way = searched(on.park, h, { cell: end.cell, end }, cruise, end.up, 700); return way !== null && stands(on.park, h, way) }) && nextPieces(on.park, h, FIRST_UP).some((n) => n.closes || goesOn(on.park, { ...h, before: [n.to] })) : false))
  }
  return out
}
/**
 * What *Bring it home* starts from: the track as it lies; or, where nothing leads home from its last piece, with up to three pieces given
 * up on either side of the gap; or without the far half, and as few of the near one gone as that takes. So it hardly ever says no to
 * somebody who cannot see why. Null where even that leads nowhere.
 */
export function homeward(park: FbPark, h: Half): { readonly before: readonly TrackNode[]; readonly after: readonly TrackNode[]; readonly lost: number } | null {
  if (wayHome(park, h)) return { before: h.before, after: h.after, lost: 0 }
  const farMost = Math.max(0, h.after.length - 1), tried = (near: number, far: number, most: number, round = false): ReturnType<typeof homeward> => {
    if (near > h.before.length || far > farMost) return null
    const less = { before: h.before.slice(0, h.before.length - near), after: h.after.slice(far) }
    // Never half a tunnel: one goes whole.
    if (sound(h.before, less.before.length).length !== less.before.length || soundAfter(h.after, far).length !== less.after.length) return null
    return wayHome(park, { ...h, ...less }, [2, 5], most, round) ? { ...less, lost: near + far } : null
  }
  for (let lost = 1; lost <= 3; lost++) for (let near = 0; near <= lost; near++) { const found = tried(near, lost - near, 1200); if (found) return found }
  for (let near = 0; near <= h.before.length; near++) { const found = tried(near, farMost, 3000); if (found) return found }
  for (let near = 0; near <= Math.min(2, h.before.length); near++) { const found = tried(near, farMost, 1200, true); if (found) return found }
  return null
}
