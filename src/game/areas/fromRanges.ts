/**
 * Whose young one out on a range has no name yet: said of the first of each pair (D373), one at a time, and only where nobody else has asked for him (day-7, D396: "the naming may become a round I do each morning").
 * It is asked for once: on the range's card its row waits, and nobody says any more of it. Functions of the island alone.
 */
import { unnamedIn } from '../../core/areas/calves.ts'
import type { Happened, Isle } from '../../core/areas/state.ts'
import type { HeartId } from '../../core/data/areas.ts'
import { ROSTER } from '../../core/data/risk.ts'
import { SAY } from './areasWords.ts'
import { hostAsk } from './hostUi.ts'
import { partyOffer, stoneOffer } from './partyView.ts'
import { asksHim } from './underWay.ts'

/** Whether somebody has asked something of him this morning: the letter of the day, one that has been asking for him, a card with buttons that waits, or whoever has just written. `fresh`: what the dawn brought. */
export const askedAlready = (isle: Isle, fresh: readonly Happened[]): boolean =>
  isle.letter.from === isle.day || isle.back !== undefined || stoneOffer(isle) !== null || partyOffer(isle) !== null || hostAsk(isle) !== null || fresh.some((h) => h.kind === 'order' || (h.kind === 'party' && h.how === 'comes') || asksHim(isle, h))

/** `as`: whichever of the six says it. */
export interface RangeWord { readonly key: string; readonly text: string; readonly as: string; readonly area: HeartId; readonly range: number }
/** `said`: whether something with this key has been said. */
export function wordOfRanges(isle: Isle, said: (key: string) => boolean): RangeWord | null {
  for (const { area, range, of } of unnamedIn(isle)) {
    const text = SAY.calf([...new Set(of.map((w) => w.name))]), key = `calf:${text}`
    if (!said(key)) return { key, text, as: ROSTER[of[0]!.carer ?? -1] ?? 'A keeper', area: area.id, range: range.id }
  }
  return null
}
