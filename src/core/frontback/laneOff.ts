/**
 * A lane that lays itself keeps off the fronts of the pens: it goes round the squares where guests at a platform would see it, as far
 * as that costs little more and leaves nobody hungry who would have been fed. A stranger found three of his views spoiled by lanes that
 * others had laid, under the advice to keep lanes off a pen's front: "felt unfair" (day-2, 2026-12-24).
 *
 * And round what the player has planted, where there is a way round: every place in which a new animal would be fed lay on the fields of one who had
 * made them for herself, "third time that the good place lies on my garden" (day-5, 2026-12-26).
 */
import { FB_SPECIES, STARS } from '../data/frontBack.ts'
import { KIND, N, TURNS, cheb, isPath, penEnds, type Draft, type FbBuilding, type FbPark, type FbPen } from './park.ts'
import { cellsRound, lookoutOf, lookoutWith, worksInView, type Lookout } from './inView.ts'
import { keeperSteps } from './rules.ts'
import { plantedOn } from './pieces.ts'
import { wayTo, type Way } from './ways.ts'

/** How dear a lane may be to keep out of a view: half as much again, or a few squares more where it is short, $M. */
const DEARER = { share: 1.5, m: 0.5 } as const
/** What a square in sight counts for beside its price, $M: far round it, and where that is too far, a little. */
const SHY_M = [2, 0.4] as const
/** What a square of his planting counts for beside its price, and how much dearer the way round it may be, $M: as far round as there is a way that still feeds everybody. */
const HIS = { shyM: 4, dearerM: 4 } as const


/** What stands once the click is done: what is in hand among it. `was`: the ground before it as it was looked over, and the squares on which something was laid since. */
export interface Standing { readonly pens: readonly FbPen[]; readonly buildings: readonly FbBuilding[]; readonly was?: { readonly from: Lookout; readonly laid: readonly number[] } }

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
    const from = lookoutOf(park)
    seen.set(park, (out = new Map(park.pens.map((p) => [p.id, worksInView(from, penEnds(p).front, p.turn)]))))
  }
  return out
}
/** The pens, by id, whose guests see no works in `was` and see some in `now`; those that stand in both, where they stood. */
export const viewsLost = (was: FbPark, now: FbPark): number[] =>
  now.pens.filter((p) => { const q = was.pens.find((x) => x.id === p.id); return q?.corner === p.corner && q.turn === p.turn && worksBy(now).get(p.id)!.length > 0 && !worksBy(was).get(p.id)!.length }).map((p) => p.id)

/** The way a lane goes to `target` in place of the straight one: that one where it takes up nothing of his and is in nobody's view, or nothing better is to be had. */
export function laneOff(draft: Draft, standing: Standing, target: number, straight: Way): Way {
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
  const round = (): Way => {
    if (!cuts(straight.cells)) return straight
    const route = wayTo(draft, 'lane', target, { cells: maskOf(his), m: HIS.shyM })
    return route && cuts(route.cells) < cuts(straight.cells) && route.priceM <= straight.priceM + HIS.dearerM && fed(route.cells) >= fed(straight.cells) ? route : straight
  }
  const plain = round()
  if (!by(plain.cells, STARS.unspoiltCells)) return plain
  const from = standing.was ? lookoutWith(standing.was.from, park, standing.was.laid) : lookoutOf(park), sees = new Map<number, boolean>()
  /** Whether no works are seen from a front as it is. */
  const clear = ({ front, turn }: (typeof fronts)[number]): boolean => {
    const key = front * TURNS.length + TURNS.indexOf(turn)
    let out = sees.get(key)
    if (out === undefined) sees.set(key, (out = worksInView(from, front, turn).length > 0))
    return !out
  }
  /** How many of those see some once a lane lies on these squares. Further off than a square past what is looked at from a front it changes nothing there. */
  const lost = (cells: readonly number[]): number => {
    const near = fronts.filter((f) => cells.some((c) => cheb(c, f.front) <= STARS.unspoiltCells + 1) && clear(f))
    if (!near.length) return 0
    const then = lookoutWith(from, { ...park, kind: withLane(park.kind, cells) }, cells)
    return near.filter((f) => worksInView(then, f.front, f.turn).length).length
  }
  const plainLost = lost(plain.cells)
  if (!plainLost) return plain
  // Whoever sees the lane where it ends sees it whichever way it comes: a square more of it hides nothing. Only under a walk it is seen by where it goes on.
  const must = park.kind[target] === KIND.free ? lost([target]) : 0
  if (must >= plainLost) return plain
  const near = fronts.filter(clear).map((f) => ({ ...f, cells: cellsRound(f.front).filter((c) => park.kind[c] === KIND.free || park.kind[c] === KIND.path) }))
  const lanes = near.flatMap((f) => f.cells), all = lookoutWith(from, { ...park, kind: withLane(park.kind, lanes) }, lanes), shy = new Uint8Array(N)
  for (const f of near) { const mask = new Uint8Array(N); for (const c of f.cells) mask[c] = 1; for (const c of worksInView(all, f.front, f.turn, mask)) shy[c] = 1 }
  const plainFed = fed(plain.cells), most = Math.max(plain.priceM * DEARER.share, plain.priceM + DEARER.m)
  let best = plain, least = plainLost
  for (const m of SHY_M) {
    if (least <= must) break
    const route = wayTo(draft, 'lane', target, { cells: shy, m })
    if (!route || route.priceM > most + 1e-9) continue
    const n = lost(route.cells)
    if (n < least && cuts(route.cells) <= cuts(plain.cells) && fed(route.cells) >= plainFed) { best = route; least = n }
  }
  return best
}
