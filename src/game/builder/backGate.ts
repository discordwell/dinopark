/**
 * Where the day draws a pen's striped back gate. The rules have it in the middle of the pen's back. Where that is the very square a yard's stone arch stands on, the gate
 * goes one square along the pen's back, and its road with it; where there is no room for either beside the arch, the road begins at the arch's own ground and no gate
 * stands. The arch never moves: it is the first thing one looks for (the coordinating session's, 2026-12-29). Drawn only: the rules, and the night, have the gate where they had it.
 */
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { growthOf } from '../../core/frontback/growth.ts'
import { KIND, W, penEnds, sideOf, xOf, yOf, type FbPark, type FbPen } from '../../core/frontback/park.ts'
import { laidOn, spotAt } from '../../core/frontback/pieces.ts'
import { fromBelow, staffwayOf } from './staffway.ts'

export interface BackGate {
  /** The square outside the pen's back that it opens on. */
  readonly cell: number
  /** Squares from the middle of the back: 1 to the east or the south, -1 to the west or the north. */
  readonly by: -1 | 0 | 1
  /** The square is a road's only for its sake, and the rules know nothing of it. */
  readonly laid: boolean
}
const kept = new WeakMap<FbPark, ReadonlyMap<number, BackGate | null>>()
/** The gate of a pen that has a back area; null: none stands. */
export function backGate(park: FbPark, pen: FbPen): BackGate | null {
  const moved = movedGates(park).get(pen.id)
  return moved === undefined ? { cell: penEnds(pen).back, by: 0, laid: false } : moved
}
/** The square whoever feeds a pen from outside stands on: before its gate, or where that would be. */
export const gateCell = (park: FbPark, pen: FbPen): number => backGate(park, pen)?.cell ?? penEnds(pen).back

/** Of the pens alone whose gate and an arch would stand on one square. */
export function movedGates(park: FbPark): ReadonlyMap<number, BackGate | null> {
  let out = kept.get(park)
  if (!out) kept.set(park, (out = move(park)))
  return out
}
function move(park: FbPark): ReadonlyMap<number, BackGate | null> {
  const out = new Map<number, BackGate | null>(), laid = staffwayOf(park)
  if (!laid) return out
  const cellAt = (at: { readonly x: number; readonly z: number }): number => Math.floor(at.z / M) * W + Math.floor(at.x / M), of = (asset: string): Set<number> => new Set(laid.pieces.filter((e) => e.asset === asset).map((e) => cellAt(e.at)))
  const arches = of('staff.mouth'), below = of('staff.tunnel'), taken = new Set<number>()
  if (!arches.size) return out
  const garden = laidOn(park.decor), clumps = new Set(growthOf(park).map((g) => g.cell))
  const bare = (c: number): boolean => park.kind[c] === KIND.free && park.terrain[c] === 'open' && !below.has(c) && !clumps.has(c) && !Array.from({ length: 16 }, (_, i) => spotAt(xOf(c) * 4 + (i % 4), yOf(c) * 4 + (i >> 2))).some((s) => garden.has(s))
  for (const pen of park.pens) {
    const { back } = penEnds(pen)
    if (fromBelow(pen) || back < 0 || !arches.has(back)) continue
    const along = pen.turn === 'north' || pen.turn === 'south' ? 1 : W, middle = sideOf(pen) >> 1
    const beside = ([1, -1] as const).map((by) => ({ by, cell: back + by * along })).filter(({ by, cell }) => middle + by >= 0 && middle + by < sideOf(pen) && cell >= 0 && cell < park.kind.length && !arches.has(cell) && !taken.has(cell))
    // Where its road goes on anyway, rather than on ground of its own.
    const road = beside.find(({ cell }) => park.kind[cell] === KIND.lane && laid.road.has(cell)), room = road ?? beside.find(({ cell }) => bare(cell))
    if (room) taken.add(room.cell)
    out.set(pen.id, room ? { ...room, laid: !road } : null)
  }
  return out
}
