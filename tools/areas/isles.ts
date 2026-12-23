// Whole islands by the scripted player who breeds toward an animal he drew, with somebody at the control screen when one gets out.
//   node tools/areas/isles.ts [seeds 1-20] [days 33] [desk first-timer|good] [--set=ISLE_ESCAPE.firstSeconds=300]
//   Guests, money, areas, animals out, lost and brought back, and the days until the animal he drew: a row a seed, then the medians.
//   33 days are an hour at the first speed. A seed is a process of its own, as many at once as there are cores.
import { spawn } from 'node:child_process'
import { availableParallelism } from 'node:os'
import './numbers.ts'
import type { CommanderName } from '../../src/core/control/commanders.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { DAY_TICKS } from '../../src/core/running/clock.ts'

const args = process.argv.slice(2).filter((x) => !x.startsWith('--')), sets = process.argv.slice(2).filter((x) => x.startsWith('--set='))
const [a, b] = (args[0] ?? '1-20').split('-').map(Number) as [number, number?]
const seeds = Array.from({ length: (b ?? a) - a + 1 }, (_, i) => a + i), days = Number(args[1] ?? 33), desk = (args[2] ?? 'first-timer') as CommanderName
const MARKS = [6, 10, 15, 20, 27] as const

interface Row {
  readonly seed: number; readonly at: readonly number[]; readonly guests: number; readonly moneyM: number; readonly dayM: number; readonly letters: number; readonly areas: number; readonly pens: number
  readonly outs: number; readonly lost: number; readonly dead: number; readonly seen: number; readonly back: number; readonly fetchM: number; readonly got: number | null; readonly clicks: number
}
function rowOf(seed: number): Row {
  const g = playIsle(seed, landingZoo(seed), 'sensible', days, { breeds: 'goal', desk }), all = g.happened as readonly { readonly kind: string; readonly tick: number; readonly result?: { readonly animals: readonly { readonly fate: string }[] }; readonly home?: boolean }[]
  const fates = all.flatMap((h) => (h.kind === 'back' ? h.result!.animals.map((x) => x.fate) : [])), laid = all.find((h) => h.kind === 'laid'), got = all.find((h) => h.kind === 'got')
  return {
    seed, at: MARKS.map((d) => g.rows[Math.min(d, g.rows.length) - 1]!.guests), guests: g.isle.guests, moneyM: g.isle.cashM - g.isle.loanM, dayM: g.rows.slice(-5).reduce((n, r) => n + r.inM - r.outM, 0) / 5,
    letters: g.isle.letter.decided.filter((d) => d.how !== 'missed').length, areas: g.isle.areas.length, pens: g.rows.at(-1)!.pens,
    outs: all.filter((h) => h.kind === 'back').length, lost: fates.filter((f) => f === 'gone').length, dead: fates.filter((f) => f === 'dead').length,
    seen: all.filter((h) => h.kind === 'seen').length, back: all.filter((h) => h.kind === 'fetched' && h.home).length, fetchM: g.acts.filter((x) => (x.act.do as string) === 'fetch').reduce((n, x) => n + x.priceM, 0),
    got: laid && got ? (got.tick - laid.tick) / DAY_TICKS : null, clicks: g.acts.length,
  }
}
if (process.argv.includes('--one')) console.log(JSON.stringify(rowOf(seeds[0]!)))
else {
  const child = (seed: number): Promise<Row> => new Promise((done, fail) => {
    const p = spawn(process.execPath, [process.argv[1]!, String(seed), String(days), desk, '--one', ...sets], { stdio: ['ignore', 'pipe', 'inherit'] })
    let out = ''
    p.stdout.on('data', (d) => { out += d })
    p.on('close', (code) => (code === 0 ? done(JSON.parse(out) as Row) : fail(new Error(`seed ${seed}: exit ${code}`))))
  })
  const rows: Row[] = []
  let next = 0
  await Promise.all(Array.from({ length: Math.min(seeds.length, availableParallelism()) }, async () => { for (let i = next++; i < seeds.length; i = next++) rows.push(await child(seeds[i]!)) }))
  rows.sort((x, y) => x.seed - y.seed)
  console.log(`${days} days, ${desk} at the control screen\nseed\tguests\tmoney\ta day\tletters\tareas\tpens\tout\tlost\tdead\tseen\tback\tfetching\tdrawn after\tclicks`)
  for (const r of rows) console.log([r.seed, r.guests, r.moneyM.toFixed(0), r.dayM.toFixed(0), r.letters, r.areas, r.pens, r.outs, r.lost, r.dead, r.seen, r.back, r.fetchM.toFixed(0), r.got?.toFixed(1) ?? '-', r.clicks].join('\t'))
  const of = (name: string, f: (r: Row) => number): void => { const v = rows.map(f).sort((x, y) => x - y), m = v[v.length >> 1]!; console.log(`${name}: ${m.toFixed(Math.abs(m) < 10 && m % 1 ? 1 : 0)} (${v[0]!.toFixed(0)} to ${v.at(-1)!.toFixed(0)}), in all ${v.reduce((n, x) => n + x, 0).toFixed(0)}`) }
  console.log('\nmedian (least to most)')
  MARKS.forEach((d, i) => of(`Guests, day ${d}`, (r) => r.at[i]!))
  of('Guests at the end', (r) => r.guests); of('Money less loan, $M', (r) => r.moneyM); of('A day, $M, the last five', (r) => r.dayM); of('Letters met', (r) => r.letters); of('Areas', (r) => r.areas); of('Pens', (r) => r.pens)
  of('Escapes', (r) => r.outs); of('Lost through the gate', (r) => r.lost); of('Shot dead', (r) => r.dead); of('Seen again', (r) => r.seen); of('Brought back', (r) => r.back); of('Spent on fetching, $M', (r) => r.fetchM); of('Clicks', (r) => r.clicks)
  const got = rows.flatMap((r) => (r.got === null ? [] : [r.got])).sort((x, y) => x - y)
  console.log(`The animal he drew: on ${got.length} of ${rows.length} islands, after ${got[got.length >> 1]?.toFixed(1)} days (${got[0]?.toFixed(1)} to ${got.at(-1)?.toFixed(1)})`)
}
