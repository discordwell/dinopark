/**
 * Whether other ground in its zone spares an animal the staff areas its guests see, the planes and guns they hear or the long walk to it, and does not lose him money: only then is he told to move the pen (the fifth jobs, 2026-12-30). Of 258 animals that saw some 20
 * were told so where every move loses money or has no place (tools/areas/views.ts). In small steps, for a page that draws meanwhile.
 */
import type { HeartId } from '../data/areas.ts'
import { ownedOf } from './bred.ts'
import { faultsOf, type Fault } from './faults.ts'
import { bestOf } from './places.ts'
import { handServed } from './servedOn.ts'
import { LENT_M } from './site.ts'
import { areaOf, type Isle } from './state.ts'
import { takenUp } from './newPairs.ts'

/** Places looked at whole. */
const LOOKS = 40
/** What a move can spare it. */
export type Spared = Extract<Fault, 'works' | 'loud' | 'walk'>
export function* moveHelps(poor: Isle, area: HeartId, pen: number, spares: Spared): Generator<void, boolean> {
  const isle: Isle = { ...poor, cashM: LENT_M }, p = areaOf(isle, area)?.site.pens.find((x) => x.id === pen), who = p && ownedOf(isle, 0).find((o) => o.at.kind === 'pen' && o.at.area === area && o.at.pen === pen)
  const up = who && takenUp(isle, who, area)
  if (!p || !up) return false
  const best = yield* bestOf(isle, area, handServed(isle, up.hand, 'plain'), LOOKS, p.corner)
  return best !== null && best.way.fed > 0 && !faultsOf(best.way.tried, area, pen).includes(spares) && best.way.tried.netM >= 0
}
