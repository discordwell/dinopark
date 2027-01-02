/** The months as a table, each the middle of the games that have it (wants.ts). */
import type { Row } from './rows.ts'

export const middle = (all: readonly number[]): number => { const s = [...all].sort((a, b) => a - b), n = s.length; return n === 0 ? NaN : n % 2 ? s[n >> 1]! : (s[n / 2 - 1]! + s[n / 2]!) / 2 }
const COLUMNS: readonly (readonly [string, (r: Row) => number, number])[] = [
  ['cash $M', (r) => r.stand.cashM, 0], ['a month', (r) => r.stand.monthM, 1], ['guests', (r) => r.stand.guests, 0], ['things', (r) => r.all, 0], ['worth', (r) => r.worth, 0], ['to save', (r) => r.saves, 0], ['new to him', (r) => r.fresh, 0], ['kinds', (r) => r.kinds, 0],
  ['best %', (r) => r.best * 100, 0], ['fifth %', (r) => r.fifth * 100, 1], ['tenth %', (r) => r.tenth * 100, 1], ['best costs, months', (r) => r.bestFor, 1], ['together', (r) => r.together, 0], ['they cost $M', (r) => r.costs, 0], ['idle $M', (r) => r.idle, 0],
  ['named', (r) => r.named, 0], ['tile', (r) => r.tile, 0], ['card', (r) => r.card, 0], ['unsaid', (r) => r.unsaid, 0], ['goal open', (r) => Number(r.goal !== null && r.goal.has < r.goal.of), 1], ['same', (r) => r.same, 0], ['ground', (r) => r.choices.ground, 0], ['money', (r) => r.choices.money, 0], ['one', (r) => r.choices.one, 0], ['two-sided', (r) => r.twoSided, 0],
]
export function tableOf(rows: readonly Row[]): string {
  const out: string[] = []
  for (const at of ['zoo', 'isle'] as const) {
    const mine = rows.filter((r) => r.at === at), months = [...new Set(mine.map((r) => r.month))].sort((a, b) => a - b)
    if (!mine.length) continue
    out.push(`${at === 'zoo' ? 'The zoo' : 'The island'}, ${new Set(mine.map((r) => r.who)).size} games, the middle one of each month`, ['month', 'games', ...COLUMNS.map(([n]) => n), 'held back by'].join('\t'))
    for (const m of months) {
      const of = mine.filter((r) => r.month === m), held = new Map<string, number>()
      for (const r of of) { const h = r.holds[0]; if (h) held.set(h.what, (held.get(h.what) ?? 0) + 1) }
      // A goal open is a share of the games and no middle.
      out.push([m, of.length, ...COLUMNS.map(([n, f, d]) => (n === 'goal open' ? (of.reduce((s, r) => s + f(r), 0) / of.length).toFixed(d) : middle(of.map(f)).toFixed(d))), [...held].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([w, k]) => `${w} ${k}`).join(', ')].join('\t'))
    }
  }
  return out.join('\n')
}
