/**
 * A lane that lays itself keeps off the fronts of the pens: it goes round the squares where guests at a platform would see it, as far
 * as that costs little more and leaves nobody hungry who would have been fed. A stranger found three of his views spoiled by lanes that
 * others had laid, under the advice to keep lanes off a pen's front: "felt unfair" (day-2, 2026-12-24).
 *
 * And round what the player has planted, where there is a way round: every place in which a new animal would be fed lay on the fields of one who had
 * made them for herself, "third time that the good place lies on my garden" (day-5, 2026-12-26).
 */
import { FB_SPECIES, STARS } from '../data/frontBack.ts'
import { KIND, N, TURNS, isLane, isPath, penEnds, xOf, yOf, type Draft, type FbBuilding, type FbPark, type FbPen, type Turn } from './park.ts'
import { cellsRound, lookoutOf, lookoutWith, wouldSee, worksInView, type Lookout } from './inView.ts'
import { keeperSteps } from './rules.ts'
import { plantedOn } from './pieces.ts'
import { BESIDE, enterCosts, wayTo, type Way } from './ways.ts'

/** How dear a lane may be to keep out of a view: half as much again, or a few squares more where it is short, $M. */
const DEARER = { share: 1.5, m: 0.5 } as const
/** What a square in sight counts for beside its price, $M: far round it, and where that is too far, a little. */
const SHY_M = [2, 0.4] as const
/** What a square of his planting counts for beside its price, and how much dearer the way round it may be, $M: as far round as there is a way that still feeds everybody. */
const HIS = { shyM: 4, dearerM: 4 } as const


/** What stands once the click is done: what is in hand among it. `was`: the ground before it as it was looked over, and the squares on which something was laid since. */
export interface Standing { readonly pens: readonly FbPen[]; readonly buildings: readonly FbBuilding[]; readonly was?: Before; /** The pen in hand, and where to put down how many steps from food each lane would have it: its kind matters to the lane only by these. */ readonly inHand?: { readonly pen: FbPen; readonly steps: number[] } }
/** `sees`: whether works are seen from a front on that ground, by the front and the way it faces, as far as anybody has asked. */
export interface Before { readonly from: Lookout; readonly sees: Map<number, boolean>; readonly laid: readonly number[]; /** The least a lane to each square cost there. */ readonly leastM: Float64Array }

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

interface Front { readonly front: number; readonly turn: Turn; readonly x: number; readonly y: number }
/** Whether a front has one of these cells within so many squares. */
const isBy = ({ x, y }: Front, cells: readonly number[], far: number): boolean => { for (const c of cells) if (Math.abs(xOf(c) - x) <= far && Math.abs(yOf(c) - y) <= far) return true; return false }

/** Labels tried before it is left to the search itself whether there is a better way. */
const LABELS = 240
/** A label: a way that has come from the lane's end to a square, its price, who sees it so far, a bit each, how much of his planting it took, and the label before it on the same square. */
const at = { cell: new Int16Array(LABELS + 8), m: new Float64Array(LABELS + 8), by: new Int32Array(LABELS + 8), cut: new Uint8Array(LABELS + 8), before: new Int16Array(LABELS + 8) }
const lastAt = new Int16Array(N), seers = new Int32Array(N), open = new Int16Array(LABELS + 8)
/**
 * Whether any way at all is better than the plain one: no dearer than `mostM`, through no more of his planting, and seen from fewer of these fronts, which see nothing now.
 * It goes from the lane's end towards the lanes there are, as far as the price lets it with the least it still has to pay (`leastM`), and counts only who sees a square of
 * lane that lies there alone, for more of it hides none. For three places in four there is none, and to look for the one that would be best took most of the time (D217).
 * True where it is not known.
 */
function betterWay(from: Lookout, fronts: readonly Front[], draft: Draft, target: number, than: { readonly mostM: number; readonly cuts: number; readonly lost: number }, his: Uint8Array, leastM: Float64Array, costs: Float64Array): boolean {
  if (fronts.length > 30) return true
  const { kind } = draft
  lastAt.fill(-1)
  seers.fill(-1)
  const seenBy = (c: number): number => {
    let out = 0
    if (kind[c] === KIND.free) for (let i = 0, x = xOf(c), y = yOf(c); i < fronts.length; i++) {
      const f = fronts[i]!
      if (Math.abs(f.x - x) <= STARS.unspoiltCells && Math.abs(f.y - y) <= STARS.unspoiltCells && wouldSee(from, f.front, f.turn, c)) out |= 1 << i
    }
    return (seers[c] = out)
  }
  let labels = 0, waiting = 0
  const go = (c: number, m0: number, by0: number, cut0: number): void => {
    // What it costs to come to a square has the square itself in it.
    if (m0 + leastM[c]! > than.mostM + 1e-5) return
    const cut = cut0 + (his[c] && kind[c] === KIND.free ? 1 : 0)
    if (cut > than.cuts) return
    const m = m0 + costs[c]!, by = by0 | (seers[c] === -1 ? seenBy(c) : seers[c]!)
    let n = 0
    for (let x = by; x; x &= x - 1) n++
    if (n >= than.lost) return
    for (let l = lastAt[c]!; l >= 0; l = at.before[l]!) if (at.m[l]! <= m && at.cut[l]! <= cut && (at.by[l]! & ~by) === 0) return
    at.cell[labels] = c; at.m[labels] = m; at.by[labels] = by; at.cut[labels] = cut; at.before[labels] = lastAt[c]!
    lastAt[c] = labels
    open[waiting++] = labels++
  }
  go(target, 0, 0, 0)
  while (waiting > 0) {
    if (labels > LABELS) return true
    const q = open[--waiting]!, c = 4 * at.cell[q]!, m = at.m[q]!, by = at.by[q]!, cut = at.cut[q]!
    for (let s = c; s < c + 4; s++) { const n = BESIDE[s]!; if (n >= 0 && isLane(kind[n]!)) return true }
    // The nearest to a lane last, to go on from there.
    let near = -1
    for (let s = c; s < c + 4; s++) { const n = BESIDE[s]!; if (n >= 0 && costs[n] !== Infinity && (near < 0 || leastM[n]! < leastM[near]!)) near = n }
    for (let s = c; s < c + 4; s++) { const n = BESIDE[s]!; if (n >= 0 && n !== near && costs[n] !== Infinity) go(n, m, by, cut) }
    if (near >= 0) go(near, m, by, cut)
  }
  return false
}
const isSame = (a: readonly number[], b: readonly number[]): boolean => a.length === b.length && a.every((c, i) => c === b[i])
const FREE = new Float64Array(N), mask = new Uint8Array(N)

/** The way a lane goes to `target` in place of the straight one: that one where it takes up nothing of his and is in nobody's view, or nothing better is to be had. */
export function laneOff(draft: Draft, standing: Standing, target: number, straight: Way): Way {
  if (!draft.sightlines || !straight.cells.length) return straight
  const his = maskOf(plantedOn(draft))
  const cuts = (cells: readonly number[]): number => { let n = 0; for (const c of cells) if (his[c] && draft.kind[c] === KIND.free) n++; return n }
  const fronts = standing.pens.flatMap((p): Front[] => { const { front } = penEnds(p); return front < 0 ? [] : [{ front, turn: p.turn, x: xOf(front), y: yOf(front) }] })
  const by = (cells: readonly number[], far: number): boolean => fronts.some((f) => isBy(f, cells, far))
  // Most lanes take up nothing of his and come by nobody's front.
  if (!cuts(straight.cells) && !by(straight.cells, STARS.unspoiltCells)) return straight
  const costs = enterCosts(draft, 'lane'), { kind } = draft
  /** The ground as it is looked over with such a lane on it. */
  const over = (as: Uint8Array): Lookout['park'] => ({ mapSeed: draft.mapSeed, terrain: draft.terrain, kind: as, owner: draft.owner, buildings: standing.buildings, decor: draft.decor, lines: draft.lines, coasters: draft.coasters, sightlines: true })
  const fed = (cells: readonly number[]): number => {
    const steps = keeperSteps({ buildings: standing.buildings, kind: withLane(kind, cells) })
    return standing.pens.filter((p) => { const { back } = penEnds(p), n = back >= 0 ? steps[back]! : -1; if (n >= 0 && standing.inHand?.pen === p) standing.inHand.steps.push(n); return n >= 0 && n <= FB_SPECIES[p.species].reach }).length
  }
  const round = (): Way => {
    if (!cuts(straight.cells)) return straight
    const route = wayTo(draft, 'lane', target, { cells: his, m: HIS.shyM }, costs)
    return route && cuts(route.cells) < cuts(straight.cells) && route.priceM <= straight.priceM + HIS.dearerM && fed(route.cells) >= fed(straight.cells) ? route : straight
  }
  const plain = round()
  if (!by(plain.cells, STARS.unspoiltCells)) return plain
  const { was } = standing, from = was ? lookoutWith(was.from, over(kind), was.laid) : lookoutOf(over(kind)), sees = new Map<number, boolean>()
  /** Whether no works are seen from a front as it is: what it was before, where nothing was laid near it since. */
  const clear = (f: Front): boolean => {
    const { front, turn } = f, key = front * TURNS.length + TURNS.indexOf(turn), before = was && !isBy(f, was.laid, STARS.unspoiltCells + 1) ? was : null, known = before ? before.sees : sees
    let out = known.get(key)
    if (out === undefined) known.set(key, (out = worksInView(before ? before.from : from, front, turn).length > 0))
    return !out
  }
  /** How many of those see some once a lane lies on these squares. Further off than a square past what is looked at from a front it changes nothing there. */
  const lost = (cells: readonly number[]): number => {
    const near = fronts.filter((f) => isBy(f, cells, STARS.unspoiltCells + 1) && clear(f))
    if (!near.length) return 0
    const then = lookoutWith(from, over(withLane(kind, cells)), cells)
    return near.filter((f) => worksInView(then, f.front, f.turn).length).length
  }
  const plainLost = lost(plain.cells), most = Math.max(plain.priceM * DEARER.share, plain.priceM + DEARER.m)
  if (!plainLost) return plain
  const open = fronts.filter(clear)
  if (!betterWay(from, open, draft, target, { mostM: most, cuts: cuts(plain.cells), lost: plainLost }, his, was?.leastM ?? FREE, costs)) return plain
  // Whoever sees the lane where it ends sees it whichever way it comes: a square more of it hides nothing. Only under a walk it is seen by where it goes on.
  const must = kind[target] === KIND.free ? lost([target]) : 0
  if (must >= plainLost) return plain
  // Every square round them where a lane may come, as if one lay on all of them at once: what is seen of it is what the lane is shy of.
  const lanes: number[] = [], shy = new Uint8Array(N)
  mask.fill(0)
  for (const f of open) for (const c of cellsRound(f.front)) if (!mask[c] && (kind[c] === KIND.free || kind[c] === KIND.path)) { mask[c] = 1; lanes.push(c) }
  const all = lookoutWith(from, over(withLane(kind, lanes)), lanes)
  for (const f of open) for (const c of worksInView(all, f.front, f.turn, mask)) shy[c] = 1
  const plainFed = fed(plain.cells)
  let best = plain, least = plainLost, last = plain
  for (const m of SHY_M) {
    if (least <= must) break
    const route = wayTo(draft, 'lane', target, { cells: shy, m }, costs)
    // The same way again is no better.
    if (!route || route.priceM > most + 1e-9 || isSame(route.cells, plain.cells) || isSame(route.cells, last.cells)) continue
    last = route
    const n = lost(route.cells)
    if (n < least && cuts(route.cells) <= cuts(plain.cells) && fed(route.cells) >= plainFed) { best = route; least = n }
  }
  return best
}
