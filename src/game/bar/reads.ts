/** What the bar says, from what the page's hud is given each frame (running/hud.ts HudView): short, and nothing decided. */
import type { HudView } from '../running/hud.ts'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] as const
/** The game opens in March of its first year. */
const OPENS_IN = 2
/** The month it is, `n` counted from 1. The one place the bar has it from: home/months' `dateOf` (core/running/clock.ts) takes its place, with the same words. */
export function dateNow(n: number): { readonly long: string; readonly short: string } {
  const at = OPENS_IN + Math.max(0, n - 1), name = MONTHS[at % 12]!, year = Math.floor(at / 12) + 1
  return { long: `${name}, year ${year}`, short: `${name.slice(0, 3)}, yr ${year}` }
}

/** $44.9M, -$1.2M, $253M: three figures say it. */
export const moneyShort = (m: number): string => { const n = Math.abs(m); return `${m < 0 ? '-' : ''}$${n.toFixed(n < 99.95 ? 1 : 0)}M` }
export const count = (n: number): string => Math.round(n).toLocaleString('en-US')

export type Way = 'up' | 'down' | null
const way = (n: number): Way => (n > 0 ? 'up' : n < 0 ? 'down' : null)
/** How it stands with the fences: 1 calm, 2 restless, 3 somebody goes for its fence. */
export type Danger = 1 | 2 | 3
/** Of the needle's whole way (hud.ts `threat`), from where on it is restless. */
export const RESTLESS = 0.5
export interface Reads {
  readonly money: string
  readonly moneyWay: Way
  readonly low: boolean
  readonly guests: string
  readonly guestsWay: Way
  /** How many are asked for, by when, and how much of it is there, 0 to 1. */
  readonly goal: { readonly of: string; readonly by: string; readonly share: number } | null
  /** The dead weigh on whoever would come (home/contain, core/running/weight.ts): how much of that is left, 0 to 1, and its words. */
  readonly weight: { readonly left: number; readonly says: string } | null
  readonly rating: number | null
  readonly danger: Danger | null
  readonly date: ReturnType<typeof dateNow>
}
export function readsOf(v: HudView): Reads {
  const ask = v.ask
  return {
    money: moneyShort(v.cashM), moneyWay: way(v.inM - v.outM), low: v.cashM < 0,
    guests: count(v.counted), guestsWay: way(v.why.ahead ?? 0),
    goal: ask ? { of: count(ask.ask), by: dateNow(ask.byDay).long.split(',')[0]!, share: Math.max(0, Math.min(1, v.counted / Math.max(1, ask.ask))) } : null,
    weight: v.why.left === undefined ? null : { left: Math.max(0, Math.min(1, v.why.left)), says: v.why.text },
    rating: v.rating ?? null,
    danger: v.alarm ? 3 : v.threat === null ? null : v.threat >= RESTLESS ? 2 : 1,
    date: dateNow(v.day),
  }
}
