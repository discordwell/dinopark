/** R438: what stands in the way of whoever sits in the front car of one of his coasters by night (src/core/breach/seatWay.ts), with the cabins of his gondolas as they hang when the night begins and their cables, for the tools to tell. */
import type { BreachLevel } from '../../src/contract/level.ts'
import type { Tick } from '../../src/contract/ids.ts'
import { cabinNow } from '../../src/core/breach/cableways.ts'
import { linesOf, startCables } from '../../src/core/breach/ride.ts'
import { cabinInHisWay, cableInHisWay, solidsInHisWay } from '../../src/core/breach/seatWay.ts'
import { coastersOf } from '../../src/core/breach/train.ts'

export interface Told { readonly coaster: string; readonly what: string; readonly told: string }
/** A thing's name without its numbers. */
const kindOf = (id: string): string => id.replace(/-?\d+(?:\.\d+)?/g, '#').replace(/#(?:[.:#-]*#)+/g, '#')

export function inHisWay(level: BreachLevel): Told[] {
  const cables = startCables(level, 0 as Tick) ?? []
  return coastersOf(level).flatMap((c): Told[] => [
    ...solidsInHisWay(level, c).map((w) => ({ coaster: c.of.name, what: kindOf(w.what), told: `${w.what} at ${w.m} m of ${c.long.toFixed(0)}, the rails ${w.up.toFixed(1)} m up, ${(-w.off).toFixed(2)} m into his room` })),
    ...linesOf(level).flatMap((l, i): Told[] => [
      ...(Array.from({ length: l.line.cabins }, (_, k) => cabinNow(l, cables[i]!, k)).some((at) => cabinInHisWay(c, at)) ? [{ coaster: c.of.name, what: 'cabin', told: `a cabin of ${l.line.name}` }] : []),
      ...(cableInHisWay(c, l) ? [{ coaster: c.of.name, what: 'cable', told: `the cable of ${l.line.name}` }] : []),
    ]),
  ])
}
