/** One month of one game in numbers (wants.ts): how many things there are, how many worth doing, of how many kinds, how far apart, what lies idle, what holds back, what there is to choose. */
import type { Game, MonthEnd } from './games.ts'
import { against, alike, leavesM, oneOfEach, sortOf, trades, twoSided, verdict, type Bar, type Kind, type Stand, type Thing, type Verdict } from './things.ts'
import type { Goal, Held, Read } from './zoo.ts'

export interface Row {
  readonly who: string; readonly at: 'zoo' | 'isle'; readonly month: number; /** Of the calendar, from the first of the zoo. */ readonly date: number
  readonly stand: Stand
  readonly goal: Goal | null
  /** Things there are, looks aside; those he can pay and that are worth it; those worth it that he must save for. */
  readonly all: number; readonly worth: number; readonly saves: number
  /** Of the worthwhile, paid now or saved for, the sorts he has had nothing of yet. */
  readonly fresh: number
  /** Kinds among the worthwhile, and among those he would have to save for as well. */
  readonly kinds: number
  /** Guests the best brings, the fifth and the tenth, as shares of those who come now. */
  readonly best: number; readonly fifth: number; readonly tenth: number
  /** Months of what comes in that the dearest worthwhile thing costs, and the best. */
  readonly dear: number; readonly bestFor: number
  /** Of the worthwhile, saved for or not, those that can all be had one after another; what they cost; and $M in hand over that. */
  readonly together: number; readonly costs: number; readonly idle: number
  /** Of the worthwhile how many the page names, how many stand on a tile, how many on the card of another thing; and of how many nothing says what they bring. */
  readonly named: number; readonly tile: number; readonly card: number; readonly unsaid: number
  /** Why the others are not. */
  readonly why: Readonly<Record<Exclude<Verdict, 'yes'>, number>>
  readonly holds: readonly Held[]
  /** Pairs where it does not matter which, and real choices by what stands against both. */
  readonly same: number; readonly choices: Readonly<Record<'ground' | 'money' | 'one', number>>; readonly twoSided: number
  /** The worthwhile by their kinds, and all of it for the list. */
  readonly of: Readonly<Partial<Record<Kind, number>>>
  readonly top: readonly { readonly kind: Kind; readonly says: string; readonly priceM: number; readonly guests: number; readonly wish: number; readonly overM: number; readonly is: Verdict; readonly found: string; readonly first?: true; readonly meets?: string }[]
  readonly ms: number
}

export function rowOf(m: MonthEnd, g: Game, { stand, things, holds, goal, together }: Read, bar: Bar, ms: number): Row {
  const real = things.filter((t) => !t.looks && t.kind !== 'a sale'), is = new Map(things.map((t) => [t, verdict(t, stand, bar)])), all = real.filter((t) => is.get(t) === 'yes'), good = oneOfEach(all, stand), can = good.filter((t) => t.priceM <= stand.cashM + 1e-9), saves = good.filter((t) => t.priceM > stand.cashM + 1e-9)
  const by = [...good].sort((a, b) => b.guests - a.guests || leavesM(b, stand, bar) - leavesM(a, stand, bar)), some = all.filter((t) => t.priceM <= stand.cashM + 1e-9).slice(0, 40), share = (n: number): number => Math.max(0, by[n]?.guests ?? 0) / Math.max(1, stand.guests)
  let same = 0
  const choices = { ground: 0, money: 0, one: 0 }
  for (let i = 0; i < some.length; i++) for (let j = i + 1; j < some.length; j++) {
    const a = some[i]!, b = some[j]!
    if (alike(a, b, stand)) { same++; continue }
    const no = against(a, b, stand)
    if (no && trades(a, b, stand)) choices[no]++
  }
  const month = Math.max(0.1, stand.monthM), count = (list: readonly Thing[], f: (t: Thing) => boolean): number => list.filter(f).length
  return {
    who: m.who, at: m.at, month: m.month, date: m.month + (g.at === 'isle' ? g.run.isle.since : 0), stand, goal, all: real.length, worth: can.length, saves: saves.length, fresh: new Set(good.filter((t) => t.first).map(sortOf)).size, kinds: new Set(can.map((t) => t.kind)).size,
    best: share(0), fifth: share(4), tenth: share(9), dear: Math.max(0, ...good.map((t) => t.priceM)) / month, bestFor: (by[0]?.priceM ?? 0) / month, together: together.n, costs: together.priceM, idle: Math.max(0, stand.cashM - together.priceM),
    named: count(can, (t) => t.found === 'named'), tile: count(can, (t) => t.found === 'tile'), card: count(can, (t) => t.found === 'card'), unsaid: count(can, (t) => t.found === 'unsaid'), why: { looks: count(things, (t) => is.get(t) === 'looks'), little: count(real, (t) => is.get(t) === 'little'), loses: count(real, (t) => is.get(t) === 'loses') },
    holds, same, choices, twoSided: count(can, (t) => twoSided(t, stand)), of: can.reduce<Partial<Record<Kind, number>>>((n, t) => ({ ...n, [t.kind]: (n[t.kind] ?? 0) + 1 }), {}),
    top: [...real].sort((a, b) => (b.wish ?? b.guests) - (a.wish ?? a.guests) || b.onceM - a.onceM).map((t) => ({ kind: t.kind, says: t.says, priceM: +t.priceM.toFixed(1), guests: +t.guests.toFixed(1), wish: +(t.wish ?? t.guests).toFixed(1), overM: +leavesM(t, stand, bar).toFixed(1), is: is.get(t)!, found: t.found, ...(t.first ? { first: true as const } : {}), ...(t.meets ? { meets: t.meets } : {}) })), ms,
  }
}
