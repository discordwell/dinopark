/** What the bar says, from what the page's hud is given each frame (running/hud.ts HudView): short, and nothing decided. */
import { dateOf, monthNamed } from '../../core/running/clock.ts'
import { THREAT_NAME } from '../../core/view/fbWords.ts'
import type { HudView } from '../running/hud.ts'

/** The month it is, `n` counted from 1 from the first of the zoo, on the island as well; `short` where there is no room for all of it, and `least` where there is none for that. */
export function dateNow(n: number): { readonly long: string; readonly short: string; readonly least: string } {
  const long = dateOf(n - 1), [name, year] = long.split(', year ')
  const is = name!.slice(0, 3)
  return { long, short: `${is}, year ${year}`, least: `${is}, yr ${year}` }
}

/** $44.9M, -$1.2M, $253M: three figures say it. */
export const moneyShort = (m: number): string => { const n = Math.abs(m); return `${m < 0 ? '-' : ''}$${n.toFixed(n < 99.95 ? 1 : 0)}M` }
export const count = (n: number): string => Math.round(n).toLocaleString('en-US')

export type Way = 'up' | 'down' | null
const way = (n: number): Way => (n > 0 ? 'up' : n < 0 ? 'down' : null)
/** How it stands with the fences: 1 calm, 2 restless, 3 somebody goes for its fence. */
export type Danger = 1 | 2 | 3
/** What the shield says of itself to the pointer (the coordinator, 2026-12-28: it said only "Threat"). */
export const FENCES_HOLD = `${THREAT_NAME}: all fences hold`
export const RESTLESS_ARE = (names: readonly string[]): string => `${THREAT_NAME}: ${names.join(' and ')} ${names.length > 1 ? 'are' : 'is'} restless`

/** Of the needle's whole way (hud.ts `threat`), from where on it is restless. */
export const RESTLESS = 0.5
export interface Reads {
  readonly money: string
  readonly moneyWay: Way
  readonly low: boolean
  readonly guests: string
  readonly guestsWay: Way
  /** So many more or fewer than last month; null where that says nothing. */
  readonly onLast: number | null
  /** A party he has asked to come: in which month and for what, and how much of that is there. */
  readonly comes: { readonly what: string; readonly has: string } | null
  /** How many are asked for, by when, and how much of it is there, 0 to 1. */
  readonly goal: { readonly of: string; readonly by: string; readonly share: number } | null
  /** What the shield means, for the pointer on it. */
  readonly dangerIs: string | null
  /** The dead weigh on whoever would come (home/contain, core/running/weight.ts): how much of that is left, 0 to 1, and its words. */
  readonly weight: { readonly left: number; readonly says: string } | null
  readonly rating: number | null
  readonly danger: Danger | null
  readonly date: ReturnType<typeof dateNow>
}
export function readsOf(v: HudView): Reads {
  const ask = v.ask, danger: Danger | null = v.alarm ? 3 : v.threat === null ? null : v.threat >= RESTLESS ? 2 : 1
  return {
    money: moneyShort(v.cashM), moneyWay: way(v.inM - v.outM), low: v.cashM < 0,
    guests: count(v.counted), guestsWay: way(v.why.ahead ?? 0), onLast: v.why.ahead || null,
    comes: v.comes ? { what: `${monthNamed(v.since + v.comes.day)}: ${v.comes.what}`, has: `${v.comes.has}${v.comes.there && v.comes.has !== '✓' ? ' ✓' : ''}` } : null,
    goal: ask ? { of: count(ask.ask), by: monthNamed(v.since + ask.byDay), share: Math.max(0, Math.min(1, v.counted / Math.max(1, ask.ask))) } : null,
    weight: v.why.left === undefined ? null : { left: Math.max(0, Math.min(1, v.why.left)), says: v.why.text },
    rating: v.rating ?? null,
    danger, dangerIs: danger === null ? null : danger > 1 && v.restless?.length ? RESTLESS_ARE(v.restless) : danger === 1 ? FENCES_HOLD : null,
    date: dateNow(v.since + v.day),
  }
}
