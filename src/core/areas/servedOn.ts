/** On the island: how a scripted player has his animals served, by what an act does to the month's money there (frontback/serves.ts). */
import type { Action } from '../frontback/actions.ts'
import { WAYS, betterServed, paysBest } from '../frontback/serves.ts'
import { LENT_M } from './site.ts'
import { tryAct, type AreaAct } from './acts.ts'
import { areaOf, type Isle } from './state.ts'

const triedOn = (isle: Isle, a: AreaAct): { readonly priceM: number; readonly netM: number; readonly after: Isle } | null => { const t = tryAct(isle, a); return t.ok ? { priceM: t.priceM, netM: t.netM, after: t.isle } : null }

/** The same click, served as pays best. */
export function servedOn(isle: Isle, a: AreaAct): AreaAct {
  if (a.do === 'uncrate' || a.do === 'rehouse') return a.way ? a : paysBest(WAYS.map((w): AreaAct => ({ ...a, ...w })), (x) => triedOn(isle, x)) ?? a
  if (a.do !== 'site' || (a.action.type !== 'pen' && a.action.type !== 'building' && a.action.type !== 'move') || a.action.way) return a
  const { action, area } = a, pens = action.type === 'pen' || (action.type === 'move' && areaOf(isle, area)?.site.pens.some((p) => p.id === action.id) === true)
  return paysBest((pens ? WAYS : WAYS.slice(1)).map((w): AreaAct => ({ ...a, action: { ...action, ...w } })), (x) => triedOn(isle, x)) ?? a
}

/** What he does for a pen that stands, over all his zones: he spends no more on it at once than a third of what he has. */
export function betterIsle(isle: Isle): AreaAct | null {
  const rich: Isle = { ...isle, cashM: LENT_M }
  for (const { id, site } of isle.areas) {
    const action = betterServed(site.pens, rich, (at: Isle, a: Action) => triedOn(at, { do: 'site', area: id, action: a }), isle.cashM / 3)
    if (action) return { do: 'site', area: id, action }
  }
  return null
}
