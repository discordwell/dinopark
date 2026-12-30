/**
 * D299: what lies across the way of the lane to a pen in hand that would not be fed, though a yard is near enough: "Not fed: keepers 31 squares off", with a keepers' yard next
 * door, and twelve tries until day-6 saw that another pen lay between them (2026-12-27). It is the one thing without which the lane, laid as lanes are (ways.ts), would be short
 * enough.
 */
import { FB_SPECIES } from '../data/frontBack.ts'
import { KIND, N, isSolid, penEnds, sideOf, squareCells, type FbPark, type FbPen } from '../frontback/park.ts'
import { keeperSteps } from '../frontback/rules.ts'
import { BESIDE, enterCosts, wayTo } from '../frontback/ways.ts'
import { thingAt } from './lineView.ts'

/** `pen` as it would stand on the ground of `park`, where it does not yet, or stands elsewhere; null: nothing does by itself, or no yard is so near. */
export function acrossLane(park: FbPark, pen: FbPen): string | null {
  const from = penEnds(pen).back, { reach } = FB_SPECIES[pen.species]
  // Nothing lies across the way of a tunnel.
  if (from < 0 || pen.tunnel) return null
  // The ground with the pen in hand where it is held, and not where it was.
  const own = new Set(squareCells(pen.corner, sideOf(pen))), kind = Uint8Array.from(park.kind, (k, c) => (own.has(c) ? KIND.pen : park.owner[c] === pen.id && isSolid(k) ? KIND.free : k))
  const goes = enterCosts({ ...park, kind }, 'lane'), steps = keeperSteps(park)
  /** What stands so near its back gate that a lane as long as they go could meet it, and a square of each. */
  const met = new Map<number, number>(), seen = new Uint8Array(N)
  seen[from] = 1
  for (let edge = [from], far = 0; far < reach && edge.length > 0; far++) {
    const next: number[] = []
    for (const c of edge) for (let s = 4 * c; s < 4 * c + 4; s++) {
      const to = BESIDE[s]!
      if (to < 0 || seen[to]) continue
      seen[to] = 1
      if (goes[to]! < Infinity) next.push(to)
      else if (isSolid(kind[to]!) && !own.has(to) && !met.has(park.owner[to]!)) met.set(park.owner[to]!, to)
    }
    edge = next
  }
  let best: { readonly far: number; readonly cell: number } | null = null
  for (const [by, cell] of met) {
    const without = { ...park, kind: kind.map((k, c) => (park.owner[c] === by && isSolid(k) ? KIND.free : k)) }, way = wayTo(without, 'lane', from)
    if (!way || way.root < 0 || steps[way.root]! < 0) continue
    const far = steps[way.root]! + way.cells.length
    if (far <= reach && far < (best?.far ?? Infinity)) best = { far, cell }
  }
  return best && thingAt(park, best.cell)
}
