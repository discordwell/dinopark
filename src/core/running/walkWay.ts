/**
 * The way his animals go round on the town's last day (lastDay.ts, R382): over his own paths, past as many of his rails as one walk can take in
 * without going over a square twice, and no longer than can be watched. It ends nearer the gate than it began, where the town stands. A pen's
 * platform is across the middle of the square before it, so a square with one is passed on its far side (game/running/walkLine.ts).
 */
import { KIND, N, W, cellOf, isPath, penEnds, xOf, yOf, inParcel, type FbPark } from '../frontback/park.ts'
import { gateOf, stepsTo } from './sights.ts'

export interface WalkWay {
  /** The squares it goes over, from where they set out to where the last of them stops. */
  readonly cells: readonly number[]
  /** The pens whose rail it goes past, in that order. */
  readonly past: readonly number[]
}
/** Squares it is long at the most, and at the least where his paths are longer. */
const MOST = 22, LEAST = 9
/** What a rail is worth against a square more of walking. */
const RAIL = 12

const beside = (c: number): number[] => [cellOf(xOf(c), yOf(c) - 1), cellOf(xOf(c) + 1, yOf(c)), cellOf(xOf(c), yOf(c) + 1), cellOf(xOf(c) - 1, yOf(c))].filter((n) => n >= 0)

const kept = new WeakMap<FbPark['kind'], { readonly pens: FbPark['pens']; readonly way: WalkWay | null }>()
/** The way there is now; null where his paths are too short for one. Remembered while the ground and the pens stay as they are. */
export function walkWay(park: FbPark): WalkWay | null {
  const had = kept.get(park.kind)
  if (had?.pens === park.pens) return had.way
  const way = findWay(park)
  kept.set(park.kind, { pens: park.pens, way })
  return way
}

function findWay(park: FbPark): WalkWay | null {
  const on = (c: number): boolean => isPath(park.kind[c]!), gate = gateOf(park), home = stepsTo(park, gate, true)
  const fronts = new Map<number, number>()
  for (const p of park.pens) { const { front } = penEnds(p); if (front >= 0 && on(front) && home[front]! >= 0) fronts.set(front, p.id) }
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

  let best: { readonly cells: readonly number[]; readonly worth: number } | null = null
  /** The best stretch of a walk that is no longer than it may be: the most rails, then the longest, then the one that turns least. */
  const weigh = (cells: readonly number[]): void => {
    for (let i = 0, last = Math.max(0, cells.length - MOST); i <= last; i++) {
      const part = cells.slice(i, i + MOST)
      let rails = 0, bends = 0
      part.forEach((c, k) => { if (fronts.has(c)) rails++; if (k > 1 && part[k - 2]! - part[k - 1]! !== part[k - 1]! - c) bends++ })
      // Best of all to end where they came in.
      const worth = rails * RAIL + part.length - bends * 0.7 + (part[0] === gate || part.at(-1) === gate ? 4 : 0)
      if (!best || worth > best.worth + 1e-9) best = { cells: part, worth }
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
  // It ends where the town is.
  if (home[cells[0]!]! < home[cells.at(-1)!]!) cells.reverse()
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
  if (cells.length < Math.min(LEAST, 3)) return null
  return { cells, past: cells.flatMap((c) => fronts.get(c) ?? []) }
}

/** Squares from one to the next of it that are not side by side: none, or it is no way (a check of the tests). */
export const broken = (cells: readonly number[]): number => cells.filter((c, i) => i > 0 && Math.abs(xOf(c) - xOf(cells[i - 1]!)) + Math.abs(((c / W) | 0) - ((cells[i - 1]! / W) | 0)) !== 1).length
