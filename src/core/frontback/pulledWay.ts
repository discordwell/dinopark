/**
 * How a path lies that is pulled over the land (view/layWay.ts): as he pulled it, but beside a staff path and not on it, and straight over it where it has to come to the other side; and round the edge of a lake, where that is hardly longer.
 *
 * Player c, 2026-12-30: one pull from walk to walk lay along the top of a staff path for a stretch, each square of it at a bridge's price, and then went through the edge of the lake.
 */
import { WIDEST, meetsOf, type Meets } from './bridge.ts'
import { KIND, N, inParcel, isPath, xOf, yOf, type FbPark } from './park.ts'
import { BESIDE, gardened } from './ways.ts'

/**
 * What a square is worth in steps over open land: a bridge nearly as its price is (LAY), and far more where none has room; water, by which a lake is gone round at its edge and crossed in its middle; what he planted. A square off the way he
 * pulled counts so much more, so that he comes over a road where he pulled over it and not by a walk of his farther on; and a bend decides between ways as long.
 */
const STEPS = { wet: 3.5, garden: 5, bridge: 4, noBridge: 25, off: 0.3, bend: 0.2 } as const
/** Squares off what he pulled that are looked at; and the good squares between two bad stretches that are mended as one. */
const ROOM = 6, NEAR = 3
const back = (side: number): number => side ^ 1

/**
 * `line`: the squares from the walk it begins at, each beside the one before. It ends on no staff path: beside it, or on the other side where he pulled over it or pointed at it alone. Where all of that is walk already, and he let go on a
 * staff path, it goes over that to its other side; and through the water he pulled over: one pull in eleven along a staff path had found nothing to lay, and not a word (2026-12-31).
 */
export function pulledWay(park: FbPark, line: readonly number[]): readonly number[] {
  const lies = liesAs(park, line), is = (c: number): boolean => isPath(park.kind[c]!), meets = meetsOf(park, 'path')
  if (lies.some((c) => !is(c))) return lies
  // From walk to walk along a staff path: there is a way already.
  const roads = line.filter(meets.over)
  if (!meets.over(line.at(-1)!)) return roads.length ? lies : line
  const free = (c: number): readonly number[] => [0, 1, 2, 3].map((s) => BESIDE[4 * c + s]!).filter((n) => n >= 0 && isOpen(park, n) && !is(n))
  // From where he let go back to where he came on to it.
  for (let i = roads.length - 1; i >= 0; i--) {
    const to = free(roads[i]!), over = to.length ? search(park, line, line[0]!, to, { ...meets, wet: (c) => park.terrain[c] === 'water' && !is(c) }) : null
    if (over) return [line[0]!, ...over.way]
  }
  return lies
}
function liesAs(park: FbPark, line: readonly number[]): readonly number[] {
  const meets = meetsOf(park, 'path'), { over, bridges } = meets, wet = (c: number): boolean => park.terrain[c] === 'water' && !isPath(park.kind[c]!)
  const straight = (from: number, to: number): boolean => {
    const side = sideTo(line[from - 1]!, line[from]!)
    for (let i = from; i <= to; i++) if (!over(line[i]!) || !bridges(line[i]!, side) || sideTo(line[i]!, line[i + 1]!) !== side) return false
    return to - from < WIDEST
  }
  // The stretches that lie on a staff path or in the water, but for a bridge that goes straight over.
  const bad: [number, number][] = []
  for (let i = 1; i < line.length; i++) {
    if (!over(line[i]!) && !wet(line[i]!)) continue
    let to = i
    while (to + 1 < line.length && (over(line[to + 1]!) || wet(line[to + 1]!))) to++
    if (to === line.length - 1 || !straight(i, to)) { const last = bad.at(-1); if (last && i - last[1] <= NEAR) last[1] = to; else bad.push([i, to]) }
    i = to
  }
  const out: number[] = []
  let at = 0
  for (const [from, to] of bad) {
    const lies = { ...meets, wet }, start = line[from - 1]!, ends = to + 1 < line.length ? [line[to + 1]!] : landings(line, over)
    const way = (to === line.length - 1 && !over(start) && over(line[to]!) && !over(line[to - 1]!) ? overAt(park, line, start, line[to]!, lies) : null) ?? (ends.length ? search(park, line, start, ends, lies)?.way ?? null : null)
    out.push(...line.slice(at, from))
    // With no room beside the staff path it ends before that; and what keeps him from the first square of all is said (view/layWay.ts).
    if (!way) return out.some((c) => !isPath(park.kind[c]!)) ? out : [...out, line[from]!, ...ends.slice(0, 1)]
    out.push(...way)
    at = to + 2
  }
  return [...out, ...line.slice(at)]
}
const sideTo = (a: number, b: number): number => [0, 1, 2, 3].find((s) => BESIDE[4 * a + s] === b) ?? -1

/** Where a way ends whose last square is a staff path: on the land beside that; and one that came straight at it, or was pointed there, on the far side. */
function landings(line: readonly number[], over: (c: number) => boolean): readonly number[] {
  const last = line.at(-1)!, before = line.at(-2)!
  if (!over(last)) return [last]
  if (!over(before)) { const far = BESIDE[4 * last + sideTo(before, last)]!; return far >= 0 ? [far] : [] }
  return [0, 1, 2, 3].map((s) => BESIDE[4 * last + s]!).filter((n) => n >= 0 && !over(n))
}

/** The way over the square of staff path he points at: to it, and straight on over it to the land beyond; null where no bridge goes over it so. */
function overAt(park: FbPark, line: readonly number[], from: number, at: number, lies: Lies): readonly number[] | null {
  const ways = [0, 1, 2, 3].flatMap((side) => {
    // Of a road that turns there or is two wide all that lies in a line with it.
    const deck = [at], next = (c: number, to: number): number => BESIDE[4 * c + to]!, goes = (c: number): boolean => c >= 0 && lies.over(c) && lies.bridges(c, side)
    if (!goes(at)) return []
    while (goes(next(deck[0]!, back(side))) && deck.length < WIDEST) deck.unshift(next(deck[0]!, back(side)))
    while (goes(next(deck.at(-1)!, side)) && deck.length < WIDEST) deck.push(next(deck.at(-1)!, side))
    const near = next(deck[0]!, back(side)), far = next(deck.at(-1)!, side)
    if (near < 0 || far < 0 || !isOpen(park, near) || !isOpen(park, far)) return []
    const to = near === from ? { way: [], steps: 0 } : search(park, line, from, [near], lies)
    return to === null || to.way.some((c) => deck.includes(c)) ? [] : [{ steps: to.steps + STEPS.bridge * deck.length, way: [...to.way, ...deck, far] }]
  })
  return ways.sort((a, b) => a.steps - b.steps)[0]?.way ?? null
}
/** Whether a path can lie on a square, or does. */
const isOpen = (park: FbPark, c: number): boolean => inParcel(park, c) && park.terrain[c] !== 'ridge' && (park.kind[c] === KIND.free || isPath(park.kind[c]!))

interface Lies extends Meets { readonly wet: (c: number) => boolean }
/** The squares after `from` to the nearest of `to`, by STEPS, over a staff path straight on alone; null where there is no way near what he pulled. */
function search(park: FbPark, line: readonly number[], from: number, to: readonly number[], { over, wet, bridges, along }: Lies): { readonly way: readonly number[]; readonly steps: number } | null {
  const xs = line.map(xOf), ys = line.map(yOf), [x0, x1, y0, y1] = [Math.min(...xs) - ROOM, Math.max(...xs) + ROOM, Math.min(...ys) - ROOM, Math.max(...ys) + ROOM]
  const near = (c: number): boolean => { const x = xOf(c), y = yOf(c); return x >= x0 && x <= x1 && y >= y0 && y <= y1 }, off = offOf(line), garden = gardened(park.decor)
  const free = (c: number): boolean => isOpen(park, c) || (over(c) && inParcel(park, c))
  // By square and the side it was come to from, for one goes on over a staff path as one came.
  const dist = new Float64Array(4 * N).fill(Infinity), prev = new Int32Array(4 * N).fill(-1), done = new Uint8Array(4 * N), open: number[] = [], ends = new Set(to)
  const step = (at: number, was: number, side: number, d: number): void => {
    const n = BESIDE[4 * at + side]!
    if (n < 0 || !near(n) || !free(n)) return
    const cost = isPath(park.kind[n]!) ? 1 : over(n) ? (bridges(n, side) ? STEPS.bridge : STEPS.noBridge) : (wet(n) ? STEPS.wet : 1) + (garden?.[n] ? STEPS.garden : 0)
    const next = d + cost + STEPS.off * off[n]! + (was >= 0 && (was & 3) !== side ? STEPS.bend : 0), k = 4 * n + side
    if (next < dist[k]! - 1e-9) { dist[k] = next; prev[k] = was; open.push(k) }
  }
  for (let side = 0; side < 4; side++) step(from, -1, side, 0)
  while (open.length) {
    let first = 0
    for (let i = 1; i < open.length; i++) if (dist[open[i]!]! < dist[open[first]!]!) first = i
    const k = open.splice(first, 1)[0]!, c = k >> 2
    if (done[k]) continue
    done[k] = 1
    if (ends.has(c) && !over(c)) { const way: number[] = []; for (let q = k; q >= 0; q = prev[q]!) way.unshift(q >> 2); return { way, steps: dist[k]! } }
    for (let side = 0; side < 4; side++) if (side !== back(k & 3) && (!over(c) || (side === (k & 3) && !(over(BESIDE[4 * c + side]!) && along(c, side))))) step(c, k, side, dist[k]!)
  }
  return null
}
/** How many squares each square is off the way he pulled. */
function offOf(line: readonly number[]): Int16Array {
  const out = new Int16Array(N).fill(-1), queue = [...new Set(line)]
  for (const c of queue) out[c] = 0
  for (const c of queue) for (let s = 0; s < 4; s++) { const n = BESIDE[4 * c + s]!; if (n >= 0 && out[n]! < 0) { out[n] = out[c]! + 1; queue.push(n) } }
  return out
}
