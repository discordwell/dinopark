// Scripted islands over seeds: what an hour of play holds. A month is a minute at the first speed (CLOCK), so a row's
// months are its minutes. node tools/areas/table.ts [seeds 1-10] [months 60] [players]
//   gap: the longest time between two placements (a pen, a building, a resort, a range, a loop, an area), in minutes;
//   idle: two-minute windows of the first hour with none, and how many of them in each twenty minutes of it.
import { AREAS, CLOCK, LETTERS, WISHES } from '../../src/core/data/areas.ts'
import type { AreaAct } from '../../src/core/areas/acts.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { ISLE_PLAYERS, type IslePlayer } from '../../src/core/areas/players.ts'
import { landingZoo } from '../../src/game/island/islandStart.ts'

const [a, b] = (process.argv[2] ?? '1-10').split('-').map(Number) as [number, number?]
const seeds = Array.from({ length: (b ?? a) - a + 1 }, (_, i) => a + i), months = Number(process.argv[3] ?? 60)
if (!seeds.length) throw new Error('seeds are given as 1-10')
const players = (process.argv[4]?.split(',') ?? ISLE_PLAYERS) as readonly IslePlayer[]
const places = (x: AreaAct): boolean => ['buy', 'uncrate', 'resort', 'range', 'ride', 'mast', 'lookout'].includes(x.do) || (x.do === 'site' && ['pen', 'building', 'move', 'tower'].includes(x.action.type))
const median = (v: readonly number[]): number => { const s = [...v].sort((x, y) => x - y); return s[Math.floor(s.length / 2)] ?? NaN }
const minute = CLOCK.days
const FOR_SALE = AREAS.filter((a) => a.priceM).sort((x, y) => x.priceM! - y.priceM!).map((a) => a.id)
console.log(`| Player | Seeds | Placements | Longest gap, min | Idle 2-min windows of 30 (in each 20 min) | ${FOR_SALE.join(', ')} bought | Guests at 20, 40, 60 | Money at 20, 40, 60 $M | Letters met | Wishes done | Young raised |\n|---|---|---|---|---|---|---|---|---|---|---|`)
for (const player of players) {
  const rows = seeds.map((seed) => {
    const g = playIsle(seed, landingZoo(seed), player, months)
    const at = g.acts.filter((x) => places(x.act)).map((x) => x.day / minute)
    const gaps = [0, ...at, months].map((t, i, all) => (i ? t - all[i - 1]! : 0))
    const windows = Array.from({ length: Math.floor(months / 2) }, (_, i) => at.filter((t) => t >= i * 2 && t < i * 2 + 2).length)
    const bought = g.acts.flatMap((x) => (x.act.do === 'buy' ? [{ area: x.act.area, at: x.day / minute }] : []))
    const row = (m: number) => g.rows[Math.min(m, g.rows.length) - 1]!
    return {
      n: at.length, gap: Math.max(...gaps), idle: windows.filter((w) => w === 0).length, thirds: [0, 1, 2].map((k) => windows.slice(k * 10, k * 10 + 10).filter((w) => w === 0).length),
      bought: Object.fromEntries(FOR_SALE.map((h) => [h, bought.find((x) => x.area === h)?.at ?? NaN])) as Record<string, number>, raised: g.happened.filter((x) => x.kind === 'grown').length,
      guests: [20, 40, 60].map((m) => row(m).guests), cash: [20, 40, 60].map((m) => row(m).cashM),
      met: g.isle.letter.decided.filter((d) => d.how !== 'missed').length, wishes: Object.values(g.isle.wishes).reduce((n, w) => n + (w ?? 0), 0),
    }
  })
  const m = (f: (r: (typeof rows)[number]) => number): string => {
    const v = rows.map(f).filter((n) => !Number.isNaN(n)), never = rows.length - v.length
    return v.length ? `${median(v).toFixed(0)} (${Math.min(...v).toFixed(0)} to ${Math.max(...v).toFixed(0)}${never ? `, never on ${never}` : ''})` : 'never'
  }
  console.log(`| ${player} | ${seeds.length} | ${m((r) => r.n)} | ${m((r) => r.gap)} | ${m((r) => r.idle)} (${[0, 1, 2].map((k) => median(rows.map((r) => r.thirds[k]!))).join(', ')}) | ${FOR_SALE.map((h) => m((r) => r.bought[h]!)).join('; ')} | ${[0, 1, 2].map((i) => median(rows.map((r) => r.guests[i]!)).toFixed(0)).join(', ')} | ${[0, 1, 2].map((i) => median(rows.map((r) => r.cash[i]!)).toFixed(0)).join(', ')} | ${m((r) => r.met)} of ${LETTERS.length} | ${m((r) => r.wishes)} of ${Object.values(WISHES).reduce((n, w) => n + w.length, 0)} | ${m((r) => r.raised)} |`)
}
