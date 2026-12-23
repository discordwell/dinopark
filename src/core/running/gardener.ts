/**
 * How the scripted builders furnish their zoo (R300), so that what it brings can be measured: a hedge where guests see
 * the works, and one garden where most of them come past. The scattering one lays as much of the same things anywhere, and
 * should have nothing for it (tools/play/scenery.ts).
 */
import { SCENERY, SCENERY_DOES, type SceneryKind } from '../data/scenery.ts'
import type { Rng } from '../rng.ts'
import { act, type Action, type Put } from '../frontback/actions.ts'
import { reading } from '../frontback/hand.ts'
import { N, isPath, penEnds, type FbPark } from '../frontback/park.ts'
import { SH, SW, cellOfSpot, middleOf, refusedAt, sxOf, syOf, spotAt, walkRuns, cornerSpot } from '../frontback/pieces.ts'
import { STAR_ROUND, seenCells } from '../frontback/rules.ts'
import { alongOf, cellsTo, reaches, seenFrom } from '../frontback/scenery.ts'
import { screenFor } from '../frontback/screen.ts'

/** 'placed' is both halves of it: 'hedges' alone, 'garden' alone. */
export type Gardens = 'none' | 'placed' | 'hedges' | 'garden' | 'scattered'
type Decor = Extract<Action, { readonly type: 'decor' }>

const priceOf = (a: Decor): number => a.put.reduce((n, p) => n + SCENERY[p.kind].priceM, 0)
/** What he spends on it at once, as a share of his cash. */
const SPENDS = 0.12

/** Guests a day who come past each stretch of walk. */
export function traffic(park: FbPark): Float64Array {
  const out = new Float64Array(N), home = seenCells(park)
  for (const p of reading(park).pens) for (const c of cellsTo(home, penEnds(p.pen).front)) out[c]! += p.guests
  return out
}

/** The cheapest thing worth laying now, or null: a hedge that gives a pen its star back; then the garden, a piece at a time. */
export function gardenNow(park: FbPark, half: 'placed' | 'hedges' | 'garden' = 'placed'): Decor | null {
  const can = (a: Decor | null): Decor | null => (a && priceOf(a) <= park.cashM * SPENDS && act(park, a).ok ? a : null)
  if (park.round >= STAR_ROUND.unspoilt && half !== 'garden') {
    for (const p of reading(park).pens) {
      const a = p.lack === 'eye' ? can(screenFor(park, p.pen.id)) : null
      if (a) return a
    }
  }
  if (!park.pens.length || half === 'hedges') return null
  const busy = traffic(park), cells = Array.from({ length: N }, (_, c) => c).filter((c) => isPath(park.kind[c]!) && busy[c]! > 0).sort((a, b) => busy[b]! - busy[a]! || a - b)
  const along = alongOf(park), has = (w: SceneryKind | 'garden'): boolean => cells.some((c) => along.by.get(c)?.worth.some((x) => x.what === w))
  // The beds, all by one stretch of the busiest walk that has room for them.
  if (!has('garden')) {
    for (const c of cells.slice(0, 12)) {
      const put = around(park, c, 'flowers').filter((s) => reaches(park, middleOf({ kind: 'flowers', spot: s, turn: 'south' })).includes(c)).slice(0, SCENERY_DOES.gardenBeds)
      if (put.length === SCENERY_DOES.gardenBeds) return can({ type: 'decor', take: [], put: put.map((spot) => piece('flowers', spot)) })
    }
  }
  for (const kind of ['topiary', 'arch', 'fountain', 'statue'] as const) {
    if (SCENERY[kind].round > park.round || has(kind)) continue
    for (const c of cells.slice(0, 20)) {
      const of = kind === 'statue' ? { of: park.pens[0]!.id } : {}
      const at = kind === 'arch' ? over(park, c) : around(park, c, kind).map((spot) => piece(kind, spot)).find((p) => seenFrom(park, p).includes(c)) ?? null
      const a = at ? can({ type: 'decor', take: [], put: [{ ...at, ...of }] }) : null
      if (a) return a
    }
  }
  // Something to sit on, where a walk is long enough to tire anybody.
  const home = seenCells(park)
  const far = cells.filter((c) => home[c]! >= SCENERY_DOES.restEvery && home[c]! % SCENERY_DOES.restEvery === 0 && !along.rest[c])[0]
  const seat = far === undefined ? undefined : around(park, far, 'bench')[0]
  return seat === undefined ? null : can({ type: 'decor', take: [], put: [piece('bench', seat)] })
}

const piece = (kind: SceneryKind, spot: number, turn: Put['turn'] = 'south'): Put => ({ kind, spot, turn, look: 0, ink: 0 })
/** The spots round a stretch of walk that take a piece, the nearest first. */
function around(park: FbPark, cell: number, kind: SceneryKind): number[] {
  const c = cornerSpot(cell), x = sxOf(c) + 1.5, y = syOf(c) + 1.5, out: { spot: number; far: number }[] = []
  for (let j = -3; j <= 6; j++) for (let i = -3; i <= 6; i++) {
    const spot = spotAt(sxOf(c) + i, syOf(c) + j)
    if (spot >= 0 && !refusedAt(park, { kind, spot, turn: 'south' })) out.push({ spot, far: Math.abs(sxOf(spot) - x) + Math.abs(syOf(spot) - y) })
  }
  return out.sort((a, b) => a.far - b.far || a.spot - b.spot).map((p) => p.spot)
}
function over(park: FbPark, cell: number): Put | null {
  const runs = walkRuns(park, cell), c = cornerSpot(cell)
  const p = runs === 'north' ? piece('arch', c + 1 + SW, 'south') : runs === 'east' ? piece('arch', c + 1 + SW, 'east') : null
  return p && !refusedAt(park, p) ? p : null
}

/** As many of the same things, anywhere they stand. */
export function scatteredLike(park: FbPark, a: Decor, rng: Rng): Decor | null {
  const put: Put[] = []
  for (const p of a.put) {
    for (let tries = 0; tries < 60; tries++) {
      const q = { ...p, spot: rng.int(SW * SH) }
      if (cellOfSpot(q.spot) < 0 || refusedAt(park, q) || put.some((x) => x.spot === q.spot)) continue
      put.push(q)
      break
    }
  }
  const out: Decor = { type: 'decor', take: [], put }
  return put.length && act(park, out).ok ? out : null
}
