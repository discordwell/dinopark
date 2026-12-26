/**
 * A lane that lays itself keeps off the fronts of the pens: it goes round the squares where guests at a platform would see it, as far
 * as that costs little more and leaves nobody hungry who would have been fed. A stranger found three of his views spoiled by lanes that
 * others had laid, under the advice to keep lanes off a pen's front: "felt unfair" (day-2, 2026-12-24).
 *
 * And round what the player has planted, where there is a way round: every place in which a new animal would be fed lay on the fields of one who had
 * made them for herself, "third time that the good place lies on my garden" (day-5, 2026-12-26).
 */
import { FB_SPECIES, STARS } from '../data/frontBack.ts'
import { KIND, N, TURNS, cheb, isLane, isPath, penEnds, type Draft, type FbBuilding, type FbPark, type FbPen } from './park.ts'
import { spoilersOf, worksInView } from './inView.ts'
import { keeperSteps, worksMask } from './rules.ts'
import { plantedOn } from './pieces.ts'
import { fieldOf, routeTo, type Field } from './ways.ts'

/** How dear a lane may be to keep out of a view: half as much again, or a few squares more where it is short, $M. */
const DEARER = { share: 1.5, m: 0.5 } as const
/** What a square in sight counts for beside its price, $M: far round it, and where that is too far, a little. */
const SHY_M = [2, 0.4] as const
/** What a square of his planting counts for beside its price, and how much dearer the way round it may be, $M: as far round as there is a way that still feeds everybody. */
const HIS = { shyM: 4, dearerM: 4 } as const

export interface Route { readonly field: Field; readonly cells: number[]; readonly priceM: number }
/** What stands once the click is done: what is in hand among it. */
export interface Standing { readonly pens: readonly FbPen[]; readonly buildings: readonly FbBuilding[] }

const withLane = (kind: Uint8Array, cells: readonly number[]): Uint8Array => {
  const out = kind.slice()
  for (const c of cells) out[c] = out[c] === KIND.free ? KIND.lane : isPath(out[c]!) ? KIND.under : out[c]!
  return out
}

const masks = new WeakMap<ReadonlySet<number>, Uint8Array>()
const maskOf = (cells: ReadonlySet<number>): Uint8Array => {
  let out = masks.get(cells)
  if (!out) { masks.set(cells, (out = new Uint8Array(N))); for (const c of cells) out[c] = 1 }
  return out
}

const seen = new WeakMap<FbPark, ReadonlyMap<number, readonly number[]>>()
/** The works that guests at each pen's platform see, by the pen's id: from the first day on, though a reading has them only once a letter asks for clear views. */
export function worksBy(park: FbPark): ReadonlyMap<number, readonly number[]> {
  let out = seen.get(park)
  if (!out) {
    const works = worksMask(park)
    seen.set(park, (out = new Map(park.pens.map((p) => [p.id, worksInView(park, works, penEnds(p).front, p.turn)]))))
  }
  return out
}
/** The pens, by id, whose guests see no works in `was` and see some in `now`; those that stand in both, where they stood. */
export const viewsLost = (was: FbPark, now: FbPark): number[] =>
  now.pens.filter((p) => { const q = was.pens.find((x) => x.id === p.id); return q?.corner === p.corner && q.turn === p.turn && worksBy(now).get(p.id)!.length > 0 && !worksBy(was).get(p.id)!.length }).map((p) => p.id)

/** The way a lane goes to `target` in place of the straight one: that one where it takes up nothing of his and is in nobody's view, or nothing better is to be had. */
export function laneOff(draft: Draft, standing: Standing, target: number, straight: Route): Route {
  if (!draft.sightlines || !straight.cells.length) return straight
  const his = plantedOn(draft), cuts = (cells: readonly number[]): number => (his.size ? cells.filter((c) => his.has(c) && draft.kind[c] === KIND.free).length : 0)
  const fronts = standing.pens.map((p) => ({ front: penEnds(p).front, turn: p.turn })).filter((f) => f.front >= 0)
  const by = (cells: readonly number[], far: number): boolean => fronts.some((f) => cells.some((c) => cheb(c, f.front) <= far))
  // Most lanes take up nothing of his and come by nobody's front.
  if (!cuts(straight.cells) && !by(straight.cells, STARS.unspoiltCells)) return straight
  const park: FbPark = { ...draft, pens: [...standing.pens], buildings: [...standing.buildings] }
  const fed = (cells: readonly number[]): number => {
    const steps = keeperSteps({ ...park, kind: withLane(park.kind, cells) })
    return park.pens.filter((p) => { const { back } = penEnds(p), n = back >= 0 ? steps[back]! : -1; return n >= 0 && n <= FB_SPECIES[p.species].reach }).length
  }
  const round = (): Route => {
    if (!cuts(straight.cells)) return straight
    const field = fieldOf(draft, 'lane', { cells: maskOf(his), m: HIS.shyM }, target), route = routeTo(draft, 'lane', field, target)
    return route && cuts(route.cells) < cuts(straight.cells) && route.priceM <= straight.priceM + HIS.dearerM && fed(route.cells) >= fed(straight.cells) ? { field, ...route } : straight
  }
  const plain = round()
  if (!by(plain.cells, STARS.unspoiltCells)) return plain
  const works = worksMask(park), sees = new Map<number, boolean>()
  /** Whether no works are seen from a front as it is. */
  const clear = ({ front, turn }: (typeof fronts)[number]): boolean => {
    const key = front * TURNS.length + TURNS.indexOf(turn)
    let out = sees.get(key)
    if (out === undefined) sees.set(key, (out = worksInView(park, works, front, turn).length > 0))
    return !out
  }
  /** How many of those see some once a lane lies on these squares. Further off than a square past what is looked at from a front it changes nothing there. */
  const lost = (cells: readonly number[]): number => {
    const now = { ...park, kind: withLane(park.kind, cells) }, mask = works.slice()
    for (const c of cells) if (isLane(now.kind[c]!)) mask[c] = 1
    return fronts.filter((f) => cells.some((c) => cheb(c, f.front) <= STARS.unspoiltCells + 1) && clear(f) && worksInView(now, mask, f.front, f.turn).length).length
  }
  const plainLost = lost(plain.cells)
  if (!plainLost) return plain
  const near = fronts.filter(clear).map((f) => ({ ...f, cells: spoilersOf(ALL, f.front).filter((c) => !isLane(park.kind[c]!) && (park.kind[c] === KIND.free || isPath(park.kind[c]!))) }))
  const all = { ...park, kind: withLane(park.kind, near.flatMap((f) => f.cells)) }, shy = new Uint8Array(N)
  for (const f of near) { const mask = new Uint8Array(N); for (const c of f.cells) mask[c] = 1; for (const c of worksInView(all, mask, f.front, f.turn)) shy[c] = 1 }
  const plainFed = fed(plain.cells), most = Math.max(plain.priceM * DEARER.share, plain.priceM + DEARER.m)
  let best = plain, least = plainLost
  for (const m of SHY_M) {
    // None is lost by the way that was found.
    if (!least) break
    const field = fieldOf(draft, 'lane', { cells: shy, m }, target), route = routeTo(draft, 'lane', field, target)
    if (!route || route.priceM > most + 1e-9) continue
    const n = lost(route.cells)
    if (n < least && cuts(route.cells) <= cuts(plain.cells) && fed(route.cells) >= plainFed) { best = { field, ...route }; least = n }
  }
  return best
}
const ALL = new Uint8Array(N).fill(1)
