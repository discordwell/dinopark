/**
 * What is said of the ranges of a morning, one word at the most and only where nobody else has asked for him (day-7, D396: "I ask myself what I do when it is full"; "the naming may become a round I do each morning"):
 * some days before a herd is as many as its ground feeds, what comes then, by whoever looks after the first of those with a name on it; else whose young one has no name yet, the first of each pair (D373).
 * It is asked for once: on the range's card its row waits, and nobody says any more of it. Functions of the island alone.
 */
import { unnamedIn } from '../../core/areas/calves.ts'
import { fillsIn } from '../../core/areas/range.ts'
import { readIsle } from '../../core/areas/reading.ts'
import type { Happened, Isle } from '../../core/areas/state.ts'
import type { HeartId } from '../../core/data/areas.ts'
import { ROSTER } from '../../core/data/risk.ts'
import { HERD_FULL, HERD_FULL_GUIDE, SAY } from './areasWords.ts'
import { hostAsk } from './hostUi.ts'
import { partyOffer, stoneOffer } from './partyView.ts'
import { asksHim } from './underWay.ts'

/** Whether somebody has asked something of him this morning: the letter of the day, one that has been asking for him, a card with buttons that waits, or whoever has just written. `fresh`: what the dawn brought. */
export const askedAlready = (isle: Isle, fresh: readonly Happened[]): boolean =>
  isle.letter.from === isle.day || isle.back !== undefined || stoneOffer(isle) !== null || partyOffer(isle) !== null || hostAsk(isle) !== null || fresh.some((h) => h.kind === 'order' || (h.kind === 'party' && h.how === 'comes') || asksHim(isle, h))

/** Nights before a herd is as good as full in which it is said what comes then: some days before, and not each time the game is opened till then. */
const SOON = { from: 6, to: 4 } as const
/** `who`: the head of that area says it, or `as` one of the six. */
export interface RangeWord { readonly key: string; readonly text: string; readonly who: HeartId | null; readonly as?: string; readonly area: HeartId; readonly range: number }
/** `said`: whether something with this key has been said. */
export function wordOfRanges(isle: Isle, said: (key: string) => boolean): RangeWord | null {
  for (const a of readIsle(isle).areas) for (const { range, land } of a.ranges) {
    const f = fillsIn(range, land), carer = range.named?.find((w) => w.carer !== undefined)?.carer, key = `full:${a.area.id}:${range.id}`
    if (!f || f.nights < SOON.to || f.nights > SOON.from || said(key)) continue
    return { key, area: a.area.id, range: range.id, ...(carer === undefined ? { who: a.area.id, text: HERD_FULL_GUIDE(f.heads) } : { who: null, as: ROSTER[carer]!, text: HERD_FULL[carer]!(f.heads) }) }
  }
  for (const { area, range, of } of unnamedIn(isle)) {
    const text = SAY.calf([...new Set(of.map((w) => w.name))]), key = `calf:${text}`
    if (!said(key)) return { key, text, who: null, as: ROSTER[of[0]!.carer ?? -1] ?? 'A keeper', area: area.id, range: range.id }
  }
  return null
}
