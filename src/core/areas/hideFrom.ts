/**
 * What is still open between a hunter and those it keeps from laying, and what would shut it (breeds-1: "Pippin can see
 * Juniper", and one square was missing from the row; breeds-2: five rows of hedge, and never which gap she looks through).
 * The looks are sight.ts's own; the row is the fewest spots of a hedge, a wall or trees that stop them all, as the zoo finds
 * one for its works (frontback/screen.ts).
 */
import { HATCHERY } from '../data/hatchery.ts'
import { LOOKS, SCENERY, SPOT, type SceneryKind } from '../data/scenery.ts'
import { meets, type Body } from '../frontback/hides.ts'
import { H, W, cheb, sideOf, squareCells, xOf, yOf, type FbPark } from '../frontback/park.ts'
import { act, type Action } from '../frontback/actions.ts'
import { SW, refusedAt, spotAt, sxOf, syOf } from '../frontback/pieces.ts'
import { huntersOf, yardCells } from './hatchery.ts'
import type { AreaReading } from './reading.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { clearLine, screens, sees } from './sight.ts'
import { lent } from './site.ts'
import type { Area } from './state.ts'

/** A hunter that keeps somebody here from laying, or the young in the hut; `of`: the pen it looks at, or null for the yard. */
export interface Watched { readonly hunter: number; readonly of: number | null; readonly from: readonly number[]; readonly to: readonly number[] }
export function watchedNow(a: AreaReading): Watched[] {
  const { brood, area } = a
  if (!brood) return []
  // Every one that looks on, and not the first alone: with that one shut out the next would still be seen looking (played on 2026-12-23).
  const hunters = huntersOf(area), by = screens(area)
  const watch = (of: number | null, to: readonly number[], own: (species: SpeciesId) => boolean): Watched[] => hunters.filter((h) => !own(h.species) && sees(by, h.cells, to)).map((h) => ({ hunter: h.id, of, from: h.cells, to }))
  const seen = brood.pairs.filter((p) => p.why === 'hunter').flatMap((p) => p.pens.flatMap((id) => {
    const pen = area.site.pens.find((q) => q.id === id)
    return pen ? watch(id, squareCells(pen.corner, sideOf(pen)) ?? [], (s) => s === p.species) : []
  }))
  return [...seen, ...(brood.young.some((y) => y.hides !== null) ? watch(null, yardCells(area), (s) => brood.young.every((y) => y.young.species === s)) : [])]
}

/** Two that would lay and are seen, or the young in the yard (`of` with null), and what a row of one kind does for them. */
export interface Freed {
  readonly of: readonly (number | null)[]
  /** All who look on at them. */
  readonly who: readonly Watched[]
  /** The fewest spots that shut all of those out and leave the two in sight of each other; empty where no row does. */
  readonly row: readonly number[]
  /** Then whom none of this kind shuts out. */
  readonly sees: Watched | null
}
type Hides = Extract<SceneryKind, 'hedge' | 'wall' | 'trees'>
export const HIDES: readonly Hides[] = ['hedge', 'wall', 'trees']
const freed = new WeakMap<FbPark, Map<string, readonly Freed[]>>()
/**
 * Pair by pair, for a pair lays only once nobody looks on at either: the squares against one of two hunters are worth nothing to it while nothing stops the other. All of them were marked alike, one spent $6.5M on the squares of pairs that no
 * wall could free, and stopped four short of the one that he could have had (2027-01-02). Kept for as long as nothing is built.
 */
export function freedBy(a: AreaReading, kind: Hides): readonly Freed[] {
  const { area } = a, who = watchedNow(a), of = a.brood?.pairs.filter((p) => p.why === 'hunter').map((p): readonly (number | null)[] => p.pens) ?? [], all = who.some((w) => w.of === null) ? [...of, [null]] : of
  if (!all.length) return []
  const known = freed.get(area.site) ?? new Map<string, readonly Freed[]>(), key = `${kind}:${all.join('|')}:${who.map((w) => `${w.hunter}>${w.of}`).join()}`
  freed.set(area.site, known)
  let out = known.get(key)
  if (!out) known.set(key, (out = all.map((its): Freed => {
    const seen = who.filter((w) => its.includes(w.of)), rows = rowsAgainst(area, seen, kind), row = [...new Set(rows.flat())], after = row.length ? laid(area, row, kind) : null
    const sees = seen.find((w, i) => !rows[i]!.length || !after || openLooks(after, w).length > 0) ?? null
    return { of: its, who: seen, row: sees ? [] : row, sees }
  })))
  return out
}
/** For those whom none of the three frees: whom it is that looks on whatever is laid, as the first of the three has it; null where one of them does. */
export function alwaysSeen(a: AreaReading, of: readonly (number | null)[]): Watched | null {
  const by = HIDES.map((kind) => freedBy(a, kind).find((f) => f.of.join() === of.join())), [first] = by
  return first && by.every((f) => f!.sees) ? first.sees : null
}

/** One look nothing stops: from a square of the hunter's ground to one of theirs. */
export interface Look { readonly from: number; readonly to: number }
export function openLooks(area: Area, w: Pick<Watched, 'from' | 'to'>): Look[] {
  const by = screens(area)
  return w.from.flatMap((from) => w.to.flatMap((to) => (cheb(from, to) <= HATCHERY.sight && clearLine(by, from, to) ? [{ from, to }] : [])))
}

const middle = (c: number) => ({ x: (xOf(c) + 0.5) * SPOT.aCell * SPOT.metres, y: LOOKS.eyeM, z: (yOf(c) + 0.5) * SPOT.aCell * SPOT.metres })
/** Spots a row may take: a pen's width and round a corner of it. */
const MOST = 28

/** The act that lays pieces of one kind on these spots, each along its neighbours. */
export const rowLaid = (spots: readonly number[], kind: SceneryKind): Extract<Action, { readonly type: 'decor' }> =>
  ({ type: 'decor', put: spots.map((spot) => ({ kind, spot, turn: spots.includes(spot - SW) || spots.includes(spot + SW) ? 'east' as const : 'south' as const, look: 0, ink: 0 })), take: [] })
/** The area with them there; null where they may not stand. */
function laid(area: Area, spots: readonly number[], kind: SceneryKind): Area | null {
  const out = act({ ...lent(area), cashM: 1e6 }, rowLaid(spots, kind))
  return out.ok ? { ...area, site: { ...area.site, decor: out.park.decor! } } : null
}

/** The looks every two of a kind here have at each other, the shortest first: a row that hides them from a hunter must not part them. */
const twosOf = (area: Area): Look[][] => area.site.pens.flatMap((p) => area.site.pens.filter((q) => q.id > p.id && q.species === p.species).flatMap((q) => {
  const looks = openLooks(area, { from: squareCells(p.corner, sideOf(p)) ?? [], to: squareCells(q.corner, sideOf(q)) ?? [] })
  return looks.length ? [looks.sort((a, b) => cheb(a.from, a.to) - cheb(b.from, b.to) || a.from - b.from || a.to - b.to)] : []
}))
/** The spots where a piece of this kind would shut a hunter out, tried as the row would stand: at its ends and corners a hedge is narrower than its spot. Every two of a kind that see each other keep a look. Empty where no row does. */
export function rowAgainst(area: Area, w: Watched, kind: Extract<SceneryKind, 'hedge' | 'wall' | 'trees'>): readonly number[] {
  const twos = twosOf(area)
  // Which look each two keep: the shortest, and where no row leaves that, others of theirs.
  for (const share of [0, 1 / 3, 2 / 3, 1]) {
    const row = rowKeeping(area, w, kind, twos.map((looks) => looks[Math.floor(share * (looks.length - 1))]!))
    if (row.length) return row
  }
  return []
}
/** A row for each who looks on, tried all together: where two rows meet a hedge turns another way, and a look may slip between them. */
export function rowsAgainst(area: Area, who: readonly Watched[], kind: Extract<SceneryKind, 'hedge' | 'wall' | 'trees'>): readonly (readonly number[])[] {
  const rows = who.map((w) => [...rowAgainst(area, w, kind)]), union = (): number[] => [...new Set(rows.flat())], twos = twosOf(area)
  for (let i = 0; i < 4; i++) {
    const all = union(), now = all.length ? laid(area, all, kind) : null
    if (!now) break
    let whole = true
    who.forEach((w, k) => {
      const slips = rows[k]!.length ? openLooks(now, w) : []
      if (!slips.length) return
      whole = false
      rows[k]!.push(...rowFor(area, slips, kind, union(), twos.flatMap((looks) => looks.filter((l) => clearLine(screens(now), l.from, l.to)).slice(0, 1))))
    })
    if (whole) break
  }
  return rows
}
function rowKeeping(area: Area, w: Watched, kind: Extract<SceneryKind, 'hedge' | 'wall' | 'trees'>, keep: readonly Look[]): readonly number[] {
  let row: readonly number[] = [], looks = openLooks(area, w)
  for (let i = 0; i < 6; i++) {
    if (!looks.length) return row
    const more = rowFor(area, looks, kind, row, keep), next = more.length ? laid(area, [...row, ...more], kind) : null
    if (!next) return []
    row = [...row, ...more]
    looks = openLooks(next, w)
  }
  return []
}
function rowFor(area: Area, looks: readonly Look[], kind: Extract<SceneryKind, 'hedge' | 'wall' | 'trees'>, stands: readonly number[], keep: readonly Look[]): readonly number[] {
  const kept = keep.map((l) => [middle(l.from), middle(l.to)] as const)
  const park: FbPark = lent(area), body = SCENERY[kind].body!, half = SPOT.metres / 2, lines = looks.map((l) => [middle(l.from), middle(l.to)] as const)
  const at = looks.flatMap((l) => [l.from, l.to]), x0 = Math.max(0, Math.min(...at.map(xOf))), x1 = Math.min(W - 1, Math.max(...at.map(xOf))), y0 = Math.max(0, Math.min(...at.map(yOf))), y1 = Math.min(H - 1, Math.max(...at.map(yOf)))
  const spots: { readonly spot: number; readonly stops: readonly number[] }[] = []
  for (let y = y0 * SPOT.aCell; y < (y1 + 1) * SPOT.aCell; y++) for (let x = x0 * SPOT.aCell; x < (x1 + 1) * SPOT.aCell; x++) {
    const spot = spotAt(x, y)
    if (stands.includes(spot) || refusedAt(park, { kind, spot, turn: 'south' })) continue
    const mx = x * SPOT.metres + half, mz = y * SPOT.metres + half, d = body.d / 2
    const boxes: Omit<Body, 'is'>[] = [{ x0: mx - half, x1: mx + half, z0: mz - d, z1: mz + d, from: 0, to: body.to }, { x0: mx - d, x1: mx + d, z0: mz - half, z1: mz + half, from: 0, to: body.to }]
    if (kept.some(([p, q]) => boxes.some((b) => meets(b, p, q) >= 0))) continue
    const stops = boxes.map((b) => lines.flatMap(([p, q], i) => (meets(b, p, q) >= 0 ? [i] : []))).reduce((a, b) => (b.length > a.length ? b : a))
    if (stops.length) spots.push({ spot, stops })
  }
  const left = new Set(lines.map((_, i) => i)), chosen: number[] = []
  while (left.size && chosen.length < MOST) {
    let best: (typeof spots)[number] | null = null, most = 0
    for (const s of spots) {
      if (chosen.includes(s.spot)) continue
      let n = 0
      for (const i of s.stops) if (left.has(i)) n++
      // Beside those chosen where it is all one: a row, and no scatter.
      if (n && [...stands, ...chosen].some((c) => Math.abs(sxOf(c) - sxOf(s.spot)) + Math.abs(syOf(c) - syOf(s.spot)) === 1)) n += 0.5
      if (n > most) { most = n; best = s }
    }
    if (!best) return []
    chosen.push(best.spot)
    for (const i of best.stops) left.delete(i)
  }
  return left.size ? [] : chosen
}
