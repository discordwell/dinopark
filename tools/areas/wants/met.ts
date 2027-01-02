/** What of the game's content a player has met by each month's end, and when what he never met could first have come (wants.ts met). */
import { CONTENT, SMALL_THINGS, type Content } from './content.ts'
import type { Game, MonthEnd } from './games.ts'
import { middle } from './table.ts'

export interface MetRow { readonly who: string; readonly at: 'zoo' | 'isle'; readonly month: number; readonly met: readonly string[]; readonly could: readonly string[] }
export const ALL: readonly Content[] = [...CONTENT, ...SMALL_THINGS]
export function metRow(m: MonthEnd, g: Game): MetRow {
  const as = g.at === 'zoo' ? { run: g.run } : { isle: g.run }, here = ALL.filter((c) => c.trace !== false && (c.half === 'both' || c.half === g.at))
  return { who: m.who, at: m.at, month: m.month, met: here.filter((c) => c.met(as)).map((c) => c.id), could: here.filter((c) => c.could(as)).map((c) => c.id) }
}

/** What a zoo of his can have had already is no news on the island. */
const ISLE_ONLY: ReadonlySet<string> = new Set(['animal:tyrannosaurus', 'pen:tower5', 'garden:roof', 'ride:cabin:glass', 'guards:tyrant', 'guards:station'])
const IN_A_ZOO: ReadonlySet<string> = new Set(ALL.filter((c) => c.half === 'both' && !ISLE_ONLY.has(c.id)).map((c) => c.id))
/** By the month how many things can come for the first time, the middle of the games of which the month before was kept too: with a gap in between all of its news would fall on one month. */
export function firstTimes(rows: readonly MetRow[]): ReadonlyMap<number, number> {
  const big = new Set(CONTENT.map((c) => c.id)), by = new Map<number, number[]>()
  for (const who of new Set(rows.map((r) => r.who))) {
    const mine = rows.filter((r) => r.who === who).sort((a, b) => a.month - b.month), seen = new Set<string>()
    let last = 0
    for (const r of mine) {
      const fresh = [...new Set([...r.could, ...r.met])].filter((id) => big.has(id) && !seen.has(id) && !(r.at === 'isle' && IN_A_ZOO.has(id)))
      if (r.month === last + 1) by.set(r.month, [...(by.get(r.month) ?? []), fresh.length])
      fresh.forEach((id) => seen.add(id))
      last = r.month
    }
  }
  return new Map([...by].map(([k, v]) => [k, middle(v)]))
}

/** Of one half: for each thing the month it could first have come, how many met it and when, the middle of the games. `isNew`: what could come for the first time in each month, and of that what was met within it or later. */
export function metTable(rows: readonly MetRow[], at: 'zoo' | 'isle'): string {
  const mine = rows.filter((r) => r.at === at), games = [...new Set(mine.map((r) => r.who))], big = new Set(CONTENT.map((c) => c.id)), out: string[] = []
  const first = (who: string, id: string, what: 'met' | 'could'): number | null => { const m = mine.filter((r) => r.who === who && r[what].includes(id)).map((r) => r.month); return m.length ? Math.min(...m) : null }
  const all = ALL.filter((c) => c.trace !== false && (c.half === 'both' || c.half === at)).map((c) => {
    const met = games.flatMap((w) => first(w, c.id, 'met') ?? []), could = games.flatMap((w) => { const a = first(w, c.id, 'could'), b = first(w, c.id, 'met'); return a === null && b === null ? [] : [Math.min(a ?? Infinity, b ?? Infinity)] })
    return { c, met, could }
  })
  const news = firstTimes(mine), some = all.filter((x) => big.has(x.c.id)), months = [...new Set(mine.map((r) => r.month))].sort((a, b) => a - b)
  out.push(`${at === 'zoo' ? 'The zoo' : 'The island'}: ${games.length} games, ${some.length} things to meet`, 'month\tcan come for the first time\tmet for the first time\tcould be had and never met so far')
  for (const m of months) {
    const here = games.filter((w) => mine.some((r) => r.who === w && r.month === m)), n = (f: (w: string, x: (typeof some)[number]) => boolean): number => middle(here.map((w) => some.filter((x) => f(w, x)).length))
    const can = (w: string, id: string): number => Math.min(first(w, id, 'could') ?? Infinity, first(w, id, 'met') ?? Infinity)
    out.push([m, news.get(m) ?? '-', n((w, x) => first(w, x.c.id, 'met') === m), n((w, x) => can(w, x.c.id) <= m && (first(w, x.c.id, 'met') ?? Infinity) > m)].join('\t'))
  }
  const say = ({ c, met, could }: (typeof all)[number]): string => `${c.name}\t${met.length} of ${games.length}\t${met.length ? middle(met) : '-'}\t${could.length ? middle(could) : 'never'}`
  out.push('', 'what\tmet by\tin month\tcould come from month', ...[...some].sort((a, b) => a.met.length - b.met.length || (a.could.length ? middle(a.could) : 99) - (b.could.length ? middle(b.could) : 99)).map(say))
  return out.join('\n')
}
