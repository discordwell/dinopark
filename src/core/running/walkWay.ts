/**
 * The way his animals go round on the town's last day (lastDay.ts, R382): over his own paths, past as many of his rails as one walk can take in
 * without going over a square twice, and no longer than can be watched. The plan is looked at from the south-east (down the picture is east and
 * south), so it goes where no house and no station stands before it, and rather toward whoever looks than away. A pen's platform is across the
 * middle of the square before it, so a square with one is passed on its far side (game/running/walkLine.ts).
 */
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { KIND, N, cellOf, isPath, penEnds, xOf, yOf, inParcel, type FbPark } from '../frontback/park.ts'
import { middleOf } from '../frontback/pieces.ts'
import { rideById } from '../frontback/rides.ts'
import { gateOf, stepsTo } from './sights.ts'

export interface WalkWay {
  /** The squares it goes over, from where they set out to where the last of them stops. */
  readonly cells: readonly number[]
  /** The pens whose rail it goes past, in that order. */
  readonly past: readonly number[]
  /** Of what he has pointed at, by the numbers he did it with: what it does go by. */
  readonly met: readonly number[]
}
/** Squares it is long at the most, and at the least: a tent stands at each end, and they have to be seen between the two. */
const MOST = 21, LEAST = 7
/**
 * What a rail is worth against a square more of walking; what is lost with a square that is hidden behind a house; and what each square is worth
 * on which they come toward us, or lost where they go away. (Filmed 2026-12-26: a coaster's station stood before the best part of the way, and
 * each of them was gone behind its roof for ten seconds.)
 */
const RAIL = 12, HIDDEN = 5, TOWARD = 1.2
/** What it is worth to go by a statue of his or by anything with his own words on it (day-5, 2026-12-26: "past their own statues and plates ... everything I ever made, in one walk"). */
const OWN = 3
/** And by what he has pointed at himself: more than any two rails. */
const WISHED = 30

const ACROSS = [-7, 0, 7] as const
/** What stands before a place of the ground as it is looked at, across it: a square of the first house or ride's station, which hides the ground for some forty metres behind it, or -1. */
const before = (park: Pick<FbPark, 'kind'>, x: number, z: number): number[] => ACROSS.map((a) => {
  for (let d = 9; d <= 39; d += 6) { const c = cellOf(Math.floor((x + (d + a) * Math.SQRT1_2) / M), Math.floor((z + (d - a) * Math.SQRT1_2) / M)); if (c >= 0 && park.kind[c] === KIND.building) return c }
  return -1
})
/** How much of what goes by at a place of the ground stands behind a house or a ride's station, 0 to 1. */
export const hiddenAt = (park: Pick<FbPark, 'kind'>, x: number, z: number): number => before(park, x, z).filter((c) => c >= 0).length / ACROSS.length
/**
 * The houses and stations that stand before a way, the one that hides most of it first: whose each is, and the squares of the way that are gone behind it for the most part. day-6's procession
 * went behind its own resort for its first minute, "and the bar does not say it" (D320).
 */
export function hidesWay(park: Pick<FbPark, 'kind' | 'owner'>, cells: readonly number[]): readonly { readonly id: number; readonly cells: readonly number[] }[] {
  const by = new Map<number, number[]>()
  for (const c of cells) {
    const by_ = before(park, (xOf(c) + 0.5) * M, (yOf(c) + 0.5) * M).flatMap((h) => (h >= 0 ? [park.owner[h]!] : []))
    if (by_.length * 2 <= ACROSS.length) continue
    const id = by_.find((o, i) => by_.indexOf(o) !== i) ?? by_[0]!
    by.set(id, [...(by.get(id) ?? []), c])
  }
  return [...by].map(([id, of]) => ({ id, cells: of })).sort((a, b) => b.cells.length - a.cells.length || a.id - b.id)
}

const beside = (c: number): number[] => [cellOf(xOf(c), yOf(c) - 1), cellOf(xOf(c) + 1, yOf(c)), cellOf(xOf(c), yOf(c) + 1), cellOf(xOf(c) - 1, yOf(c))].filter((n) => n >= 0)

interface Kept { readonly pens: FbPark['pens']; readonly decor: FbPark['decor']; readonly wish: string; readonly way: WalkWay | null }
/** The last few asked for of one ground: a day of his own on the island is read with those who come over for it and without them, turn about, and each way takes a tenth of a second and more. */
const kept = new WeakMap<FbPark['kind'], readonly Kept[]>(), KEEPS = 4
/** The way there is now; null where his paths are too short for one. `past`: pens, rides and pieces he wants it to go by (on a day of his own, areas/ownDay.ts). Remembered while the ground, the pens and what he planted stay as they are. */
export function walkWay(park: FbPark, past: readonly number[] = []): WalkWay | null {
  const all = kept.get(park.kind) ?? [], wish = past.join(), had = all.find((k) => k.pens === park.pens && k.decor === park.decor && k.wish === wish)
  if (had) return had.way
  const way = findWay(park, new Set(past))
  kept.set(park.kind, [{ pens: park.pens, decor: park.decor, wish, way }, ...all].slice(0, KEEPS))
  return way
}

function findWay(park: FbPark, wish: ReadonlySet<number>): WalkWay | null {
  const on = (c: number): boolean => isPath(park.kind[c]!), gate = gateOf(park), home = stepsTo(park, gate, true)
  const fronts = new Map<number, number[]>()
  for (const p of park.pens) { const { front } = penEnds(p); if (front >= 0 && on(front) && home[front]! >= 0) fronts.set(front, [...(fronts.get(front) ?? []), p.id]) }
  // From and to: a rail, the gate, or where a path ends.
  const ends = [...new Set([gate, ...fronts.keys(), ...[...home.keys()].filter((c) => home[c]! >= 0 && beside(c).filter(on).length === 1)])]
  const from = new Int32Array(N), seen = new Uint8Array(N), queue = new Int32Array(N)
  /** Every square reached from `start` without the squares `not`, each with the one before it. */
  const flood = (start: number, not: ReadonlySet<number>): void => {
    seen.fill(0)
    let head = 0, tail = 0
    seen[start] = 1; from[start] = -1; queue[tail++] = start
    while (head < tail) { const c = queue[head++]!; for (const n of beside(c)) if (!seen[n] && on(n) && !not.has(n)) { seen[n] = 1; from[n] = c; queue[tail++] = n } }
  }
  const back = (to: number): number[] => { const out: number[] = []; for (let c = to; c >= 0; c = from[c]!) out.push(c); return out.reverse() }

  // His statues and plates, by the squares beside them and their own.
  const own = new Map<number, number[]>()
  for (const p of park.decor ?? []) if (p.kind === 'statue' || p.plate !== undefined) {
    const { x, z } = middleOf(p), i = Math.floor(x / M), j = Math.floor(z / M)
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const c = cellOf(i + di, j + dj); if (c >= 0) own.set(c, [...(own.get(c) ?? []), p.id]) }
  }
  // What he has asked for by name: each once, wherever the way comes to it first.
  const wished = new Map<number, number[]>()
  const wants = (c: number, id: number): void => { if (c >= 0) wished.set(c, [...(wished.get(c) ?? []), id]) }
  if (wish.size) {
    for (const [c, ids] of fronts) for (const id of ids) if (wish.has(id)) wants(c, id)
    for (const [c, ids] of own) for (const id of ids) if (wish.has(-id)) wants(c, -id)
    for (const id of wish) for (const s of rideById(park, id)?.stops ?? []) { wants(s.door, id); for (const c of beside(s.door)) wants(c, id) }
  }
  const hidden = new Map<number, number>()
  const hides = (c: number): number => { let h = hidden.get(c); if (h === undefined) hidden.set(c, (h = hiddenAt(park, (xOf(c) + 0.5) * M, (yOf(c) + 0.5) * M))); return h }
  let best: { readonly cells: readonly number[]; readonly worth: number } | null = null
  /** The best stretch of a walk that is no longer than it may be, gone over the one way or the other: the most rails, seen best, then the longest, then the one that turns least. */
  const weigh = (cells: readonly number[]): void => {
    for (let i = 0, last = Math.max(0, cells.length - MOST); i <= last; i++) {
      const part = cells.slice(i, i + MOST)
      let rails = 0, bends = 0, behind = 0, toward = 0
      part.forEach((c, k) => { if (fronts.has(c)) rails++; if (k > 1 && part[k - 2]! - part[k - 1]! !== part[k - 1]! - c) bends++; behind += hides(c); if (k) toward += c > part[k - 1]! ? 1 : -1 })
      const either = rails * RAIL + part.length - bends * 0.7 - behind * HIDDEN + (own.size ? new Set(part.flatMap((c) => own.get(c) ?? [])).size * OWN : 0) + (wished.size ? new Set(part.flatMap((c) => wished.get(c) ?? [])).size * WISHED : 0)
      // Rather to end where they came in, or nearer to it.
      const ends = (from: number, to: number): number => (to === gate ? 4 : home[to]! < home[from]! ? 1.5 : 0), there = either + toward * TOWARD + ends(part[0]!, part.at(-1)!), back_ = either - toward * TOWARD + ends(part.at(-1)!, part[0]!)
      if (!best || Math.max(there, back_) > best.worth + 1e-9) best = { cells: there >= back_ ? part : [...part].reverse(), worth: Math.max(there, back_) }
    }
  }
  const none: ReadonlySet<number> = new Set()
  for (const a of ends) {
    flood(a, none)
    const firsts = ends.filter((b) => b !== a && seen[b]).map(back)
    for (const first of firsts) {
      weigh(first)
      if (first.length >= MOST) continue
      // On from there to somewhere else, over nothing gone over already.
      flood(first.at(-1)!, new Set(first.slice(0, -1)))
      for (const c of ends) if (seen[c] && c !== first.at(-1)) weigh([...first, ...back(c).slice(1)])
    }
  }
  if (!best) return null
  let cells = [...(best as { readonly cells: readonly number[] }).cells]
  // The tents at its ends stand on no square with a platform: a step more over the path or the grass, or where there is no room the rail is where it begins.
  const grass = (c: number): boolean => c >= 0 && inParcel(park, c) && (on(c) || (park.kind[c] === KIND.free && park.terrain[c] === 'open')) && !cells.includes(c) && !fronts.has(c)
  for (const end of [0, 1] as const) {
    if (end) cells.reverse()
    if (fronts.has(cells[0]!)) {
      const straight = 2 * cells[0]! - (cells[1] ?? cells[0]!), more = [straight, ...beside(cells[0]!)].find((c) => beside(cells[0]!).includes(c) && grass(c))
      if (more !== undefined) cells = [more, ...cells]
    }
    if (end) cells.reverse()
  }
  if (cells.length < LEAST) return null
  return { cells, past: cells.flatMap((c) => fronts.get(c) ?? []), met: [...new Set(cells.flatMap((c) => wished.get(c) ?? []))] }
}
