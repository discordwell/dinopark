/** On a hotel's card: what would give it more to look out on, each a key with its price and what it brings, that puts the thing in his hand and shows its place (core/areas/viewHelps.ts). */
import { viewHelps, wantsView, type ViewHelp } from '../../core/areas/viewHelps.ts'
import type { ResortReading } from '../../core/areas/reading.ts'
import type { Isle } from '../../core/areas/state.ts'
import type { HeartId } from '../../core/data/areas.ts'
import { animalName } from '../../core/view/fbWords.ts'
import { esc, money, moneyDelta } from '../builder/panels.ts'

export const VIEW_HELPS = {
  move: 'Move to a better view',
  animal: (kind: string): string => `${kind} in front`,
  brings: (m: number): string => `${moneyDelta(m)} a month`,
} as const

/** The keys, under the others: they come when they have been found, and nothing over them moves for it. */
export const viewHelpsHtml = (all: readonly ViewHelp[]): string => all.map((h, i) => `<div class="r"><button data-a="viewHelp" data-v="${i}">${esc(h.species ? VIEW_HELPS.animal(animalName(h.species)) : VIEW_HELPS.move)} ${money(h.priceM)}<small class="good n" style="display:block;font-weight:600">${esc(VIEW_HELPS.brings(h.bringsM))}</small></button></div>`).join('')

/** Milliseconds of a frame the search may take. */
const MS = 4
export interface ViewSeek { look(isle: Isle, area: HeartId, r: ResortReading): readonly ViewHelp[] }
/** Looks while the page draws, for the house whose card is open; anew once anything has changed on the island, or the purse holds a million more or less. */
export function createViewSeek(now: () => number = () => performance.now()): ViewSeek {
  let of: Isle['areas'] | null = null, key = '', steps: ReturnType<typeof viewHelps> | null = null, found: readonly ViewHelp[] = []
  return {
    look(isle, area, r) {
      const k = `${area}|${r.resort.id}|${Math.floor(isle.cashM)}`
      if (of !== isle.areas || k !== key) {
        // Those of the same house stay while they are looked for again, or the keys would come and go with the money.
        if (of !== isle.areas || !key.startsWith(`${area}|${r.resort.id}|`)) found = []
        of = isle.areas
        key = k
        steps = wantsView(r.views.length) && r.joined ? viewHelps(isle, area, r.resort.id) : null
      }
      for (const end = now() + MS; steps; ) {
        const s = steps.next()
        if (s.done) { steps = null; found = s.value } else if (now() >= end) break
      }
      return found
    },
  }
}
