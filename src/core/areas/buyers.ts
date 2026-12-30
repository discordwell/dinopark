/** Who of those that have written pays most for one of his animals, for its own card: the board of all of them lay behind the inbox, and one who wanted to sell found "Sell +$5.0M" on the card and no buyer (2026-12-29). Pure. */
import type { HeartId } from '../data/areas.ts'
import { sendsM } from './acts.ts'
import type { Owned } from './bred.ts'
import { mayGo } from './orders.ts'
import type { Isle, Order } from './state.ts'

export interface Buyer { readonly order: Order; readonly who: Owned; readonly paysM: number }
/** `pen`: its number, in its pen or on a field of the zone. Null where nobody asks for one like it, or where it is his own and is offered to nobody (orders.ts mayGo). */
export function bestBuyer(isle: Isle, area: HeartId, pen: number): Buyer | null {
  let best: Buyer | null = null
  for (const order of isle.bred.orders) {
    const its = mayGo(isle, order).find(({ who: { at } }) => (at.kind === 'pen' || at.kind === 'range') && at.area === area && at.pen === pen)
    const paysM = its ? sendsM(isle, order, its.who, its.share) : 0
    if (its && (!best || paysM > best.paysM)) best = { order, who: its.who, paysM }
  }
  return best
}
