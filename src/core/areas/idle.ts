/**
 * Something of his own to do that costs little, for while he saves (isle-4b, days 3 to 5: "a bit empty", with nothing to spend on
 * for forty seconds; day-1 looked forward to his waits, for he had something of his own drawn, planted or dressed in each). Never a
 * letter and never a wish of somebody's: a thing he has made already, or an animal he has named, that could be more his own.
 */
import { SCENERY } from '../data/scenery.ts'
import { isDressed } from '../frontback/packing.ts'
import { bareOfPlate } from '../frontback/scenery.ts'
import type { HeartId } from '../data/areas.ts'
import { nextLandM } from './landActs.ts'
import type { Isle } from './state.ts'

export type Small =
  /** A ride of his whose card is worth opening again. */
  | { readonly kind: 'ride'; readonly area: HeartId; readonly ride: number; readonly name: string }
  /** A pen as pens come, or an animal in the coat it came in. */
  | { readonly kind: 'pen' | 'coat'; readonly area: HeartId; readonly pen: number; readonly name: string }
  /** An area with animals in it and nothing planted. */
  | { readonly kind: 'garden'; readonly area: HeartId; readonly name: string }
  /** Something he set there, and no plate of his on anything (R362). */
  | { readonly kind: 'plate'; readonly area: HeartId; readonly piece: number; readonly name: string }

/** The cheapest zone there is costs more than he has, and nobody waits in a crate: he saves. */
export function savesNow(isle: Isle): boolean {
  const nextM = nextLandM(isle)
  return isle.cashM >= 0 && isle.crates.length === 0 && nextM !== null && isle.cashM < nextM
}

/** The small things there are to do now, those nearest his heart first; `active`: the area he is in comes before the others. */
export function smallThings(isle: Isle, active: HeartId): Small[] {
  const areas = [...isle.areas].sort((a, b) => Number(b.id === active) - Number(a.id === active))
  const cares = (a: (typeof areas)[number], id: number): number => Object.values(a.site.attention[id] ?? {}).reduce<number>((n, v) => n + Number(v), 0)
  return [
    ...areas.flatMap((a) => (a.site.coasters ?? []).filter((c) => c.open !== undefined).map((c): Small => ({ kind: 'ride', area: a.id, ride: c.id, name: c.name }))),
    ...(areas.some((a) => a.site.decor?.some((p) => p.plate)) ? [] : areas.flatMap((a): Small[] => { const p = bareOfPlate(a.site); return p ? [{ kind: 'plate', area: a.id, piece: p.id, name: p.name }] : [] }).slice(0, 1)),
    ...areas.flatMap((a) => a.site.pens.filter((p) => !isDressed(p)).sort((p, q) => cares(a, q.id) - cares(a, p.id)).slice(0, 2).map((p): Small => ({ kind: 'pen', area: a.id, pen: p.id, name: p.name }))),
    ...areas.filter((a) => a.site.pens.length > 1 && !a.site.decor?.length && isle.cashM > SCENERY.flowers.priceM * 4).map((a): Small => ({ kind: 'garden', area: a.id, name: a.site.pens[0]!.name })),
    ...areas.flatMap((a) => a.site.pens.filter((p) => !p.coat).slice(0, 1).map((p): Small => ({ kind: 'coat', area: a.id, pen: p.id, name: p.name }))),
  ]
}
