/**
 * Core twenty, step 1 (a): the bill reader (data/islandPlayers.ts READER). A follower's month, read against the
 * statement: a reserve kept, the pack's keep set as the sign suggests, the resorts that lose stepped down.
 */
import { ISLAND_STYLE, READER } from '../data/islandPlayers.ts'
import { priceOfAct } from './acts.ts'
import { bedsOf, runningCosts } from './costs.ts'
import { keepOf, suggestedKeep } from './herd.ts'
import { planMonth } from './players.ts'
import type { Island, IslandAct, MonthReport, OurZone } from './state.ts'
import { islandClick } from './view.ts'
import { oursOf, zoneIndexOf } from './zones.ts'

/** The cash the reader keeps: READER.reserveMonths of the month's running costs as they stand. */
export const reserveOf = (island: Island): number => READER.reserveMonths * runningCosts(island).totalM

/**
 * The reader clicks `a` only if what it costs leaves the reserve (a free click always). The reserve is kept from the
 * first month the island made money (`last` month's net above 0): before that it builds what earns, as the follower does.
 */
export function readerAffords(island: Island, a: IslandAct, history: readonly MonthReport[]): boolean {
  if (!history.some((m) => m.netM > 0)) return true
  const p = priceOfAct(island, a)
  return !p.ok || p.priceM === 0 || island.cashM - p.priceM >= reserveOf(island)
}

/** The reader's own clicks this month, before the follower's: keeps where a pack runs, and resorts stepped by last month's cards. */
export function readerFirst(island: Island, last: MonthReport | undefined): IslandAct[] {
  const out: IslandAct[] = []
  const month = island.month
  for (const z of oursOf(island)) {
    const at = zoneIndexOf(z)
    if (z.pack && keepOf(z) === null && z.use.setting !== 'locked' && z.use.setting !== 'hunt') out.push({ do: 'keep', zone: at, n: suggestedKeep(z, month) })
  }
  if (!last?.costs) return out
  const short = last.wanted > bedsOf(island)
  for (const card of last.costs.resorts) {
    const z = island.zones[card.zone] as OurZone
    const now = z.budget?.resort ?? 'full'
    if (short && now !== 'full') out.push({ do: 'budget', zone: card.zone, what: 'resort', to: 'full' })
    else if (!short && card.tookM < card.costM && now !== 'shut') out.push({ do: 'budget', zone: card.zone, what: 'resort', to: now === 'full' ? 'half' : 'shut' })
  }
  return out
}

/** The reader's clicks for one month, up to the month's end: its own first, then the follower's month planned on what they left. */
export function readerMonth(island: Island, history: readonly MonthReport[]): Island {
  let i = island
  const click = (list: readonly IslandAct[]): boolean => {
    for (const a of list) {
      if (i.cut || !readerAffords(i, a, history)) return false
      const r = islandClick(i, a)
      if (!r.ok) { if (ISLAND_STYLE.follower.waits && r.refusal.code === 'cash') return false; continue }
      i = r.island
    }
    return true
  }
  if (click(readerFirst(i, history.at(-1)))) click(planMonth('follower', i))
  return i
}
