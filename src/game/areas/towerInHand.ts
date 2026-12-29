/** The viewing tower in the hand on the island (core/view/towerHand.ts), with the island's own price and guests. */
import { tryAct, type AreaAct, type Tried } from '../../core/areas/acts.ts'
import { LENT_M, lent } from '../../core/areas/site.ts'
import type { Area, Isle } from '../../core/areas/state.ts'
import { TOWER } from '../../core/data/frontBack.ts'
import type { FbPark } from '../../core/frontback/park.ts'
import { towerAt, towerMarks, towerSays } from '../../core/view/towerHand.ts'
import { esc, money } from '../builder/panels.ts'
import { handNo } from './isleNo.ts'
import type { Wash } from './groundMarks.ts'

export interface TowerHand { readonly act: AreaAct | null; readonly tried: Tried | null; readonly lines: readonly string[]; readonly bad: boolean; readonly washes: readonly Wash[]; readonly ground: readonly [number, number, number] | null }
/** A zone's site as the zoo's rules read it, one value while the island is the same: its towers are worked out once. */
const parks = new WeakMap<Isle, Map<Area, FbPark>>()
const parkOf = (isle: Isle, area: Area): FbPark => {
  let of = parks.get(isle)
  if (!of) parks.set(isle, (of = new Map()))
  let park = of.get(area)
  if (!park) of.set(area, (park = lent(area, isle.day, isle.cashM)))
  return park
}
/** `worth`: the game's words for the guests and the money something brings. */
export function towerInHand(isle: Isle, area: Area, hover: number | null, worth: (t: Extract<Tried, { ok: true }>) => readonly string[]): TowerHand {
  const park = parkOf(isle, area), at = towerAt(park, hover), says = towerSays(park, at), washes = towerMarks(park, at).map(({ cell, ...ink }): Wash => ({ cells: [cell], ...ink }))
  if (!at || at.priceM === null) return { act: null, tried: null, lines: hover === null ? [] : [`<span class="${says.bad ? 'bad' : 'dim'}">${esc(says.text)}</span>`], bad: says.bad, washes, ground: at && [at.cell, 1, 18] }
  const act: AreaAct = { do: 'site', area: area.id, action: { type: 'tower', id: at.pen } }, asked = tryAct(isle, act), t = asked.ok ? asked : tryAct({ ...isle, cashM: LENT_M }, act)
  return {
    act, tried: asked, bad: !asked.ok, washes, ground: [at.cell, 1, 18],
    lines: [asked.ok ? `<span class="n">${money(TOWER.priceM[area.site.pens.find((p) => p.id === at.pen)!.tower ? 1 : 0])}</span>` : `<span class="bad">${esc(handNo(isle, act, asked.refusal))}</span>`, ...(t.ok ? worth(t) : []), `<span class="good">${esc(says.text)}</span>`],
  }
}
