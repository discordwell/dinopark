/** On a hotel's card: what would give it more to look out on, each a key with its price and what it brings, that puts the thing in his hand and shows its place (core/areas/viewHelps.ts). */
import { viewHelps, wantsView, type ViewHelp } from '../../core/areas/viewHelps.ts'
import type { ResortReading } from '../../core/areas/reading.ts'
import type { Isle } from '../../core/areas/state.ts'
import type { HeartId } from '../../core/data/areas.ts'
import { animalName } from '../../core/view/fbWords.ts'
import { unpaid } from '../builder/no.ts'
import { esc, money, moneyDelta } from '../builder/panels.ts'

export const VIEW_HELPS = {
  move: 'Move to a better view',
  animal: (kind: string): string => `${kind} in front`,
  brings: (m: number): string => `${moneyDelta(m)} a month`,
} as const

/** The keys, over Move and Sell, the one that brings most first (the coordinating session, 2026-12-29); one he has not the money for any more keeps its place. */
export const viewHelpsHtml = (all: readonly ViewHelp[], cashM: number): string => all.map((h, i) => `<div class="r"><button data-a="viewHelp" data-v="${i}" ${h.priceM > cashM ? unpaid(h.priceM) : ''}>${esc(h.species ? VIEW_HELPS.animal(animalName(h.species)) : VIEW_HELPS.move)} ${money(h.priceM)}<small class="good n" style="display:block;font-weight:600">${esc(VIEW_HELPS.brings(h.bringsM))}</small></button></div>`).join('')

export interface ViewsOf {
  /** For the house whose card is open; null: none is. */
  look(isle: Isle, area: HeartId, r: ResortReading | null): readonly ViewHelp[]
}
/** Worked out as the card opens and once anything is built, and not as the purse fills: a key that came by itself would move those under it. */
export function createViewsOf(): ViewsOf {
  let of: Isle['areas'] | null = null, key = '', found: readonly ViewHelp[] = []
  return {
    look(isle, area, r) {
      const k = r ? `${area}|${r.resort.id}` : ''
      if (of === isle.areas && k === key) return found
      of = isle.areas
      key = k
      return (found = r && r.joined && wantsView(r.views.length) ? viewHelps(isle, area, r.resort.id) : [])
    },
  }
}
