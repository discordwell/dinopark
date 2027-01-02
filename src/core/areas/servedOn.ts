/** On the island: how a thing is served, by what an act does to the month's money there (frontback/serves.ts); for the hand on the page and for the scripted players. */
import { reading } from '../frontback/hand.ts'
import { betterServed, choiceOf, laneDug, penCosts, servedBy, taken, type Choice, type Costs } from '../frontback/serves.ts'
import type { Served } from '../frontback/actions.ts'
import { LENT_M, lent } from './site.ts'
import { keepTry, tryAct, type AreaAct, type Tried } from './acts.ts'
import { areaOf, type Isle } from './state.ts'
import type { HeartId } from '../data/areas.ts'
import { TUNNELS } from '../data/frontBack.ts'
import type { InHand } from './places.ts'

export type IsleCosts = Costs & { readonly tried: Extract<Tried, { readonly ok: true }> }
/** What an act does to the island, whatever its purse holds; `pen`: the one in that zone it is about. */
export function costsOn(isle: Isle, area: HeartId, a: AreaAct, pen: number): IsleCosts | null {
  const t = tryAct({ ...isle, cashM: LENT_M }, a), site = t.ok ? areaOf(t.isle, area)?.site : undefined, its = site && reading(site).pens.find((p) => p.pen.id === pen)
  return t.ok && site ? { priceM: t.priceM, guests: t.wanted, netM: t.netM, ...penCosts(site, its), tried: t } : null
}
/** An act that stands something, served so; null for one that stands nothing keepers go to. */
export function servedSo(a: AreaAct, s: Served): AreaAct | null {
  if (a.do === 'uncrate' || a.do === 'rehouse') return { ...a, ...s }
  if (a.do !== 'site') return null
  const { action } = a
  return action.type === 'pen' || action.type === 'move' ? { ...a, action: { ...action, ...s } } : action.type === 'building' ? { ...a, action: { ...action, ...(s.way ? { way: s.way } : {}) } } : null
}
/** The choice there is for it; null for what has none. `plain`: as the hand on the page has it (serves.ts). */
export function choiceOn(isle: Isle, a: AreaAct, plain = false): Choice<IsleCosts> | null {
  if (!servedSo(a, {}) || !('area' in a)) return null
  const area = a.area as HeartId, site = areaOf(isle, area)?.site, id = a.do === 'site' && a.action.type === 'move' ? a.action.id : site?.nextId ?? -1
  const isPen = a.do !== 'site' || a.action.type === 'pen' || (a.action.type === 'move' && site?.pens.some((p) => p.id === id) === true)
  return choiceOf(isPen, (s) => costsOn(isle, area, servedSo(a, s)!, id), plain)
}

/** The same click of a scripted player, served as is usual there, where he has the money for it; or of the hand on the page (`plain`), as he has chosen himself (`said`). */
export function servedOn(isle: Isle, a: AreaAct, plain = false, said?: 'first' | 'back'): AreaAct {
  const c = choiceOn(isle, a, plain)
  const way = c && taken(c, said, isle.cashM)
  if (!way) return a
  const act = servedSo(a, servedBy(way))!
  keepTry({ ...isle, cashM: LENT_M }, act, way.costs.tried)
  return act
}
/** What is in the hand while tunnels are offered, looked for a place as it goes down there from this purse: all round, from below, or over a staff path. So its price is that of the click. */
export const handServed = (isle: Isle, hand: InHand, said?: 'first' | 'back'): InHand => {
  if (!TUNNELS.offered || !('pen' in hand.part || hand.kind)) return hand
  return { ...hand, ...('pen' in hand.part ? { way: 'tunnel' as const } : {}), act: (area, corner, turn) => servedOn(isle, hand.act(area, corner, turn), true, said), then: (next, spentM) => handServed({ ...next, cashM: isle.cashM - spentM }, hand, said) }
}
/** All of the staff path on a square put underground: the acts for it, what they cost together and what they bring; null where that cannot be (serves.ts laneDug). */
export function laneDugOn(isle: Isle, area: HeartId, cell: number): { readonly acts: readonly AreaAct[]; readonly priceM: number; readonly guests: number } | null {
  const at = areaOf(isle, area), dug = at && laneDug(lent(at), cell)
  if (!dug) return null
  let now: Isle = { ...isle, cashM: LENT_M }, priceM = 0, guests = 0
  const acts = dug.ids.map((id): AreaAct => ({ do: 'site', area, action: { type: 'tunnel', id } }))
  for (const a of acts) { const t = tryAct(now, a); if (!t.ok) return null; now = t.isle; priceM += t.priceM; guests += t.wanted }
  return { acts, priceM, guests }
}
/** What he does for a pen that stands, over all his zones: he spends no more on it at once than a third of what he has. */
export function betterIsle(isle: Isle): AreaAct | null {
  for (const { id, site } of isle.areas) {
    const action = betterServed(site.pens, (a) => costsOn(isle, id, { do: 'site', area: id, action: a }, a.id), isle.cashM / 3)
    if (action) return { do: 'site', area: id, action }
  }
  return null
}
