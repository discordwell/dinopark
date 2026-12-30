/** What a thing costs him at the least in a zone, its ways with it (frontback/least.ts), for what the island's lists say first. */
import { FB_BUILDING, FB_SPECIES, MOVE } from '../data/frontBack.ts'
import { MOVE_IN, NET, NURSERY, type HeartId } from '../data/areas.ts'
import type { LeastOf } from '../frontback/least.ts'
import { type Turn } from '../frontback/park.ts'
import { animalPriceM, areaAct, resortPriceM, type AreaAct } from './acts.ts'
import { fitCorners, partSide, type Part } from './fits.ts'
import { choiceOn } from './servedOn.ts'
import { LENT_M, lent } from './site.ts'
import { areaOf, type Isle } from './state.ts'

/** What it is, the number of what is only moved (-1: it is new), and the click that stands it. */
export interface Sought { readonly part: Part; readonly ignore: number; readonly act: (corner: number, turn: Turn) => AreaAct }

/** Its price before any way is laid to it. */
export function ownM(isle: Isle, { part, ignore, act }: Sought): number {
  const a = act(0, 'south'), { do: does } = a
  if (does === 'uncrate') return MOVE_IN.crateM
  if (ignore >= 0 || does === 'rehouse') return MOVE.priceM
  return 'pen' in part ? animalPriceM(isle, part.pen) : 'resort' in part ? resortPriceM(isle) : 'nursery' in part ? NURSERY.priceM : 'lookout' in part ? NET.lookoutM : a.do === 'site' && a.action.type === 'building' ? FB_BUILDING[a.action.kind].priceM : 0
}
export function leastOf(isle: Isle, id: HeartId, sought: Sought, own = ownM(isle, sought)): LeastOf | null {
  const area = areaOf(isle, id), { part, ignore, act } = sought, rich: Isle = { ...isle, cashM: LENT_M }
  if (!area) return null
  return {
    park: lent(area, isle.day), side: partSide(part), ownM: own, corners: (turn) => fitCorners(area, part, turn, ignore),
    is: 'pen' in part ? { reach: FB_SPECIES[part.pen].reach } : 'building' in part ? 'house' : 'open',
    tries(corner, turn) {
      const a = act(corner, turn), choice = 'pen' in part || 'building' in part ? choiceOn(rich, a, true) : null
      if (choice) return [choice.first, choice.back].flatMap((w) => (w ? [{ priceM: w.costs.priceM, fed: w.costs.fed }] : []))
      const out = areaAct(rich, a)
      return out.ok ? [{ priceM: out.priceM, fed: true }] : []
    },
  }
}
