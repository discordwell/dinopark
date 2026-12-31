/**
 * What a small break does to who comes afterwards (R450, R451), the zoo's and the island's alike: the weight of the dead on the visitors, by
 * whose fault each death was; what people tell of one that went well; and those who come for nothing but a Maneater. "Like a hefty
 * moodlet that will tank your guest numbers until it slowly resolves" (the owner, 2026-12-27). Numbers: data/breaks.ts.
 */
import { MANEATER, MONTH_TICKS, TOLD, WEIGHT, type Fault } from '../data/breaks.ts'
import type { EscapeResult } from '../control/result.ts'
import type { FbPark } from '../frontback/park.ts'
import type { Talk } from './state.ts'
import { isManeater } from './unrest.ts'

/** How much of a talk is left at a tick: 1 as it begins, 0 once it is over. */
export const leftOf = (t: Talk, tick: number): number => Math.max(0, 1 - (tick - t.from) / t.ticks)
/** What people say, as the share of the visitors who come for it: 1 when nobody speaks of anything. */
export const talkShare = (t: Talk | null, tick: number): number => (t ? 1 + t.share * leftOf(t, tick) : 1)

const HARDEST: readonly Fault[] = ['hard', 'moderate', 'little']
/** What the dead of one break weigh: the hardest fault of them first, each further death by its own. */
export function weightOf(faults: readonly Fault[]): { readonly share: number; readonly months: number } {
  const all = [...faults].sort((a, b) => HARDEST.indexOf(a) - HARDEST.indexOf(b)), [first, ...more] = all
  return first ? { share: WEIGHT[first].first + more.reduce((n, f) => n + WEIGHT[f].more, 0), months: WEIGHT[first].months } : { share: 0, months: 0 }
}

/** What people tell once a break is over. A new weight is added to what is left of the old, and lasts as long as the longer of the two; a good end changes nothing while one lies on them. */
export function talkAfter(was: Talk | null, tick: number, r: EscapeResult): Talk | null {
  const left = was && leftOf(was, tick) > 0 ? was : null, worst = [...r.animals].sort((a, b) => (b.killed ?? 0) - (a.killed ?? 0))[0]!
  if (r.killed > 0) {
    // One written before 2026-12-27 does not say whose fault they were.
    const w = weightOf(r.deaths?.map((d) => d.fault) ?? Array.from({ length: r.killed }, () => 'moderate' as const)), old = left && left.share < 0 ? left : null
    const share = Math.min(WEIGHT.most, w.share + (old ? -old.share * leftOf(old, tick) : 0))
    return { share: -share, from: tick, ticks: Math.round(Math.max(w.months * MONTH_TICKS, old ? old.from + old.ticks - tick : 0)), pen: worst.pen, name: worst.name, hurt: r.killed }
  }
  if ((left && left.share < 0) || r.menHurt > 0 || r.animals.some((a) => a.fate === 'dead' || a.fate === 'gone')) return left
  const told = r.animals.every((a) => a.led) ? TOLD.led : TOLD.clean
  return { share: told.share, from: tick, ticks: Math.round(told.months * MONTH_TICKS), pen: r.pen, name: r.animals[0]!.name, ...(told === TOLD.led ? { led: true as const } : {}) }
}

/** What a good end brings of guests, and for how many months. */
export interface Told { readonly share: number; readonly months: number }
/** The same of this one; null where it brings none, the dead of an earlier one weighing on them yet. */
export const toldAfter = (was: Talk | null, tick: number, r: EscapeResult): Told | null => { const t = talkAfter(was, tick, r); return t && t !== was && t.share > 0 ? { share: t.share, months: Math.round(t.ticks / MONTH_TICKS) } : null }

/** Those of a park that have killed, in their pens. */
export const maneatersOf = (park: Pick<FbPark, 'pens' | 'broken'>): readonly number[] => park.pens.filter((p) => isManeater(p) && !park.broken.includes(p.id)).map((p) => p.id)
/** The share more that comes for `n` of them and for nothing else, whatever weighs on the rest: each further one brings half of the one before. */
export const thrillFor = (n: number): number => { let all = 0, one: number = MANEATER.thrill.more; for (let i = 0; i < n; i++) { all += one; one *= MANEATER.thrill.next } return all }
