/**
 * A lane that lays itself keeps off the fronts of the pens: it goes round the squares where guests at a platform would see it, as far
 * as that costs little more and leaves nobody hungry who would have been fed. A stranger found three of his views spoiled by lanes that
 * others had laid, under the advice to keep lanes off a pen's front: "felt unfair" (day-2, 2026-12-24).
 */
import { FB_SPECIES, STARS } from '../data/frontBack.ts'
import { KIND, N, cheb, isLane, isPath, penEnds, type Draft, type FbBuilding, type FbPark, type FbPen } from './park.ts'
import { keeperSteps, spoilersOf, worksInView, worksMask } from './rules.ts'
import { fieldOf, routeTo, type Field } from './ways.ts'

/** How dear a lane may be to keep out of a view: half as much again, or a few squares more where it is short, $M. */
const DEARER = { share: 1.5, m: 0.5 } as const
/** What a square in sight counts for beside its price, $M: far round it, and where that is too far, a little. */
const SHY_M = [2, 0.4] as const

export interface Route { readonly field: Field; readonly cells: number[]; readonly priceM: number }
/** What stands once the click is done: what is in hand among it. */
export interface Standing { readonly pens: readonly FbPen[]; readonly buildings: readonly FbBuilding[] }

const withLane = (kind: Uint8Array, cells: readonly number[]): Uint8Array => {
  const out = kind.slice()
  for (const c of cells) out[c] = out[c] === KIND.free ? KIND.lane : isPath(out[c]!) ? KIND.under : out[c]!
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

/** The way a lane goes to `target` in place of the plain one: that one where it is in nobody's view, or nothing better is to be had. */
export function laneOff(draft: Draft, standing: Standing, target: number, plain: Route): Route {
  if (!draft.sightlines || !plain.cells.length) return plain
  const park: FbPark = { ...draft, pens: [...standing.pens], buildings: [...standing.buildings] }
  const works = worksMask(park), fronts = park.pens.map((p) => ({ front: penEnds(p).front, turn: p.turn })).filter((f) => f.front >= 0)
  if (!fronts.some((f) => plain.cells.some((c) => cheb(c, f.front) <= STARS.unspoiltCells))) return plain
  const clear = fronts.filter((f) => !worksInView(park, works, f.front, f.turn).length)
  const lost = (cells: readonly number[]): number => {
    const now = { ...park, kind: withLane(park.kind, cells) }, mask = worksMask(now)
    return clear.filter((f) => worksInView(now, mask, f.front, f.turn).length).length
  }
  const fed = (cells: readonly number[]): number => {
    const steps = keeperSteps({ ...park, kind: withLane(park.kind, cells) })
    return park.pens.filter((p) => { const { back } = penEnds(p), n = back >= 0 ? steps[back]! : -1; return n >= 0 && n <= FB_SPECIES[p.species].reach }).length
  }
  const plainLost = lost(plain.cells)
  if (!plainLost) return plain
  const near = clear.map((f) => ({ ...f, cells: spoilersOf(ALL, f.front).filter((c) => !isLane(park.kind[c]!) && (park.kind[c] === KIND.free || isPath(park.kind[c]!))) }))
  const all = { ...park, kind: withLane(park.kind, near.flatMap((f) => f.cells)) }, shy = new Uint8Array(N)
  for (const f of near) { const mask = new Uint8Array(N); for (const c of f.cells) mask[c] = 1; for (const c of worksInView(all, mask, f.front, f.turn)) shy[c] = 1 }
  const plainFed = fed(plain.cells), most = Math.max(plain.priceM * DEARER.share, plain.priceM + DEARER.m)
  let best = plain, least = plainLost
  for (const m of SHY_M) {
    const field = fieldOf(draft, 'lane', { cells: shy, m }), route = routeTo(draft, 'lane', field, target)
    if (!route || route.priceM > most + 1e-9) continue
    const n = lost(route.cells)
    if (n < least && fed(route.cells) >= plainFed) { best = { field, ...route }; least = n }
  }
  return best
}
const ALL = new Uint8Array(N).fill(1)
