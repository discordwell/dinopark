// Scripted islands over seeds: what an hour of play holds, on the zoo's clock at its first speed (108 seconds a day).
//   node tools/areas/table.ts [seeds 1-10] [minutes 60] [players] [--desk=good|first-timer|idle] [--night] [--five]
//   gap: the longest time between two placements (a pen, a building, a resort, a range, a loop, an area, a tower, a mast, a lookout, a move);
//   empty: two-minute stretches with none. The last line says where in the hour the empty ones fall.
import './five.ts'
import { AREAS, LETTERS, WISHES } from '../../src/core/data/areas.ts'
import { RUN_CLOCK } from '../../src/core/data/running.ts'
import type { CommanderName } from '../../src/core/control/commanders.ts'
import type { AreaAct } from '../../src/core/areas/acts.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { ISLE_PLAYERS, type IslePlayer } from '../../src/core/areas/players.ts'
import { DAY_TICKS } from '../../src/core/running/clock.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'

const args = process.argv.slice(2).filter((x) => !x.startsWith('--')), flag = (n: string): string | undefined => process.argv.find((x) => x.startsWith(`--${n}`))
const [a, b] = (args[0] ?? '1-10').split('-').map(Number) as [number, number?]
const seeds = Array.from({ length: (b ?? a) - a + 1 }, (_, i) => a + i), minutes = Number(args[1] ?? 60)
if (!seeds.length) throw new Error('seeds are given as 1-10')
const players = (args[2]?.split(',') ?? ISLE_PLAYERS) as readonly IslePlayer[]
const desk = (flag('desk')?.split('=')[1] ?? null) as CommanderName | null, night = flag('night') !== undefined
const MINUTE = 60 * RUN_CLOCK.ticksASecond
const places = (x: AreaAct): boolean => ['buy', 'uncrate', 'resort', 'range', 'ride', 'mast', 'lookout'].includes(x.do) || (x.do === 'site' && ['pen', 'building', 'move', 'tower'].includes(x.action.type))
const median = (v: readonly number[]): number => { const s = [...v].sort((x, y) => x - y); return s[Math.floor(s.length / 2)] ?? NaN }
const sold = AREAS.filter((s) => s.priceM !== null && s.priceM > 0)
const marks = [20, 40, 60].filter((m) => m <= minutes)
const cells = (row: readonly string[]): string => `| ${row.join(' | ')} |`
const head = ['Player', 'Seeds', 'Placements', 'Longest gap, min', `Empty 2-min stretches of ${Math.floor(minutes / 2)}`, `${sold.map((s) => s.name).join(', ')} bought, min`, `Guests at ${marks.join(', ')}`, `Money at ${marks.join(', ')} $M`, 'Letters met', 'Wishes done', 'Escapes', 'The big one, min']
console.log(cells(head))
console.log(cells(head.map(() => '---')))
for (const player of players) {
  const rows = seeds.map((seed) => {
    const g = playIsle(seed, landingZoo(seed), player, (minutes * MINUTE) / DAY_TICKS, { desk, night })
    const at = g.acts.filter((x) => places(x.act)).map((x) => x.tick / MINUTE)
    const gaps = [0, ...at, minutes].map((t, i, all) => (i ? t - all[i - 1]! : 0))
    const windows = Array.from({ length: Math.floor(minutes / 2) }, (_, i) => at.filter((t) => t >= i * 2 && t < i * 2 + 2).length)
    const row = (m: number) => g.rows[Math.max(0, Math.min(Math.floor((m * MINUTE) / DAY_TICKS), g.rows.length) - 1)]!
    return {
      n: at.length, gap: Math.max(...gaps), idle: windows.filter((w) => w === 0).length, where: windows,
      bought: sold.map((s) => { const x = g.acts.find((q) => q.act.do === 'buy' && q.act.area === s.id); return x ? x.tick / MINUTE : NaN }),
      guests: marks.map((m) => row(m).guests), cash: marks.map((m) => row(m).cashM),
      met: g.isle.letter.decided.filter((d) => d.how !== 'missed').length, wishes: Object.values(g.isle.wishes).reduce((n, w) => n + (w ?? 0), 0), outs: g.isle.outs, big: g.cutAt === null ? NaN : g.cutAt / MINUTE,
    }
  })
  const m = (f: (r: (typeof rows)[number]) => number): string => {
    const v = rows.map(f).filter((n) => !Number.isNaN(n)), never = rows.length - v.length
    return v.length ? `${median(v).toFixed(0)} (${Math.min(...v).toFixed(0)} to ${Math.max(...v).toFixed(0)}${never ? `, never on ${never}` : ''})` : 'never'
  }
  const at = (f: (r: (typeof rows)[number]) => readonly number[]): string => marks.map((_, i) => median(rows.map((r) => f(r)[i]!)).toFixed(0)).join(', ')
  console.log(cells([player, String(seeds.length), m((r) => r.n), m((r) => r.gap), m((r) => r.idle), sold.map((_, i) => m((r) => r.bought[i]!)).join('; '), at((r) => r.guests), at((r) => r.cash), `${m((r) => r.met)} of ${LETTERS.length}`, `${m((r) => r.wishes)} of ${Object.values(WISHES).reduce((n, w) => n + w.length, 0)}`, m((r) => r.outs), m((r) => r.big)]))
  console.log(`${player}, seeds with nothing placed, by stretch: ${rows[0]!.where.map((_, i) => rows.filter((r) => r.where[i] === 0).length).join(' ')}`)
}
