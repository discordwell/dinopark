// Three scripted islands on the same seeds: one who breeds toward an animal he drew, one who takes what comes, one who never does.
//   node tools/areas/breeding.ts [seeds 1-10] [days 33] [player sensible] [--set=NURSERY.priceM=9,HATCHERY.draw=0.7]
//   33 days are an hour at the first speed. A seed is a process of its own, as many at once as there are cores.
//   got: days from the first clutch to the first grown-to-be that is all he drew (two things, both fully); money by where it came from.
import { spawn } from 'node:child_process'
import { availableParallelism } from 'node:os'
import './numbers.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import type { Breeds } from '../../src/core/areas/breeders.ts'
import type { IslePlayer } from '../../src/core/areas/players.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { DAY_TICKS } from '../../src/core/running/clock.ts'
import { shown, TRAITS } from '../../src/core/data/genes.ts'

const args = process.argv.slice(2).filter((x) => !x.startsWith('--'))
const [a, b] = (args[0] ?? '1-10').split('-').map(Number) as [number, number?]
const seeds = Array.from({ length: (b ?? a) - a + 1 }, (_, i) => a + i), days = Number(args[1] ?? 33), player = (args[2] ?? 'sensible') as IslePlayer
const HOW: readonly Breeds[] = ['goal', 'random', 'none']
/** The days the island is looked at on the way: breeding should not be paid for with the first half hour. */
const MARKS = [6, 10, 15, 20, 27] as const

interface Row {
  readonly nursery: number; readonly clutches: number; readonly raised: number; readonly got: readonly number[]; readonly orders: number; readonly ordersM: number; readonly soldM: number; readonly eggsM: number
  readonly spentM: number; readonly guests: number; readonly wanted: number; readonly cash: number; readonly inM: number; readonly letters: number; readonly met: readonly number[]; readonly jars: number; readonly writes: number; readonly acts: number; readonly areas: number; readonly full: number
  readonly breeds: number; readonly at: readonly { readonly guests: number; readonly cash: number }[]
}
function rowOf(seed: number, breeds: Breeds): Row {
  const g = playIsle(seed, landingZoo(seed), player, days, { breeds }), day = (t: number) => t / DAY_TICKS
  const paid = (f: (x: (typeof g.acts)[number]['act']) => boolean): number => g.acts.filter((x) => f(x.act)).reduce((n, x) => n - x.priceM, 0)
  const first = g.acts.find((x) => x.act.do === 'nursery'), laid = g.happened.find((h) => h.kind === 'laid')
  const { bred } = g.isle, raised = bred.kin.filter((k) => k.of)
  return {
    nursery: first ? day(first.tick) : -1, clutches: bred.clutches, raised: raised.length, got: g.happened.filter((h) => h.kind === 'got').map((h) => day(h.tick) - (laid ? day(laid.tick) : 0)),
    orders: bred.filled, ordersM: paid((x) => x.do === 'send'), soldM: paid((x) => x.do === 'young' && x.to === 'sell'), eggsM: paid((x) => x.do === 'egg') + g.happened.reduce((n, h) => n + (h.kind === 'nurse' ? h.paidM : 0), 0),
    spentM: -paid((x) => ['nursery', 'write', 'nudge', 'twin'].includes(x.do)), guests: g.isle.guests, wanted: g.rows.at(-1)!.wanted, cash: g.isle.cashM - g.isle.loanM, inM: g.rows.slice(-5).reduce((n, r) => n + r.inM - r.outM, 0) / 5,
    letters: g.isle.letter.decided.filter((d) => d.how !== 'missed').length, met: bred.met.map(() => 1), jars: bred.jars.length, writes: g.acts.filter((x) => x.act.do === 'write' || x.act.do === 'nudge').length, acts: g.acts.length, areas: g.isle.areas.length,
    breeds: bred.breeds.length, at: MARKS.map((d) => { const r = g.rows[Math.min(d, g.rows.length) - 1]!; return { guests: r.guests, cash: r.cashM } }),
    full: raised.filter((k) => TRAITS.filter((t) => t !== 'coat' && shown(k.genes, t).some((s) => s.n === 2)).length >= 2).length,
  }
}
const median = (v: readonly number[]): number => { const s = [...v].sort((x, y) => x - y); return s.length ? s[s.length >> 1]! : NaN }
if (process.argv.includes('--rows')) {
  // A seed day by day, for each way of breeding.
  for (const how of HOW) for (const r of playIsle(seeds[0]!, landingZoo(seeds[0]!), player, days, { breeds: how }).rows) console.log([how, `day ${r.day}`, `${r.areas} areas`, `${r.pens} pens`, `guests ${r.guests} of ${Math.round(r.wanted)}`, `${r.beds} beds`, r.heldBy, `cash ${r.cashM.toFixed(0)}`, `in ${r.inM.toFixed(0)} out ${r.outM.toFixed(0)}`, `spent ${r.spentM.toFixed(0)}`].join('\t'))
} else if (process.argv.includes('--one')) console.log(JSON.stringify(rowOf(seeds[0]!, args[3] as Breeds)))
else {
  const child = (seed: number, how: Breeds): Promise<Row> => new Promise((done, fail) => {
    const p = spawn(process.execPath, [process.argv[1]!, String(seed), String(days), player, how, '--one', ...process.argv.slice(2).filter((x) => x.startsWith('--'))], { stdio: ['ignore', 'pipe', 'inherit'] })
    let out = ''
    p.stdout.on('data', (d) => { out += d })
    p.on('close', (code) => (code === 0 ? done(JSON.parse(out) as Row) : fail(new Error(`seed ${seed}, ${how}: exit ${code}`))))
  })
  const jobs = seeds.flatMap((seed) => HOW.map((how) => ({ seed, how }))), rows: { seed: number; how: Breeds; r: Row }[] = []
  let next = 0
  await Promise.all(Array.from({ length: Math.min(jobs.length, availableParallelism()) }, async () => { for (let i = next++; i < jobs.length; i = next++) { const j = jobs[i]!; rows.push({ ...j, r: await child(j.seed, j.how) }) } }))
  const of = (how: Breeds, f: (r: Row) => number): string => { const v = rows.filter((x) => x.how === how).map((x) => f(x.r)); return `${median(v).toFixed(median(v) < 10 && median(v) % 1 ? 1 : 0)} (${Math.min(...v).toFixed(0)} to ${Math.max(...v).toFixed(0)})` }
  const line = (name: string, f: (r: Row) => number): void => console.log(`| ${name} | ${HOW.map((h) => of(h, f)).join(' | ')} |`)
  console.log(`${player}, seeds ${seeds[0]} to ${seeds.at(-1)}, ${days} days: median (least to most)\n| | toward a goal | at random | not at all |\n|---|---|---|---|`)
  line('Nursery, day', (r) => r.nursery); line('Clutches', (r) => r.clutches); line('Raised', (r) => r.raised); line('Of them showing two things fully', (r) => r.full); line('Traits met', (r) => r.met.length)
  line('Orders filled', (r) => r.orders); line('Orders, $M', (r) => r.ordersM); line('Grown ones sold, $M', (r) => r.soldM); line('Eggs sold, $M', (r) => r.eggsM); line('Nursery and laboratory, $M', (r) => r.spentM); line('Samples', (r) => r.jars); line('Written or nudged', (r) => r.writes)
  line('Breeds named', (r) => r.breeds)
  MARKS.forEach((d, i) => line(`Guests, day ${d}`, (r) => r.at[i]!.guests))
  line('Guests at the end', (r) => r.guests); line('Want to come', (r) => r.wanted); line('Money less loan, $M', (r) => r.cash); line('A day, $M, the last five', (r) => r.inM); line('Letters met', (r) => r.letters); line('Areas', (r) => r.areas); line('Clicks', (r) => r.acts)
  const got = rows.filter((x) => x.how === 'goal'), firsts = got.flatMap((x) => (x.r.got.length ? [x.r.got[0]!] : []))
  console.log(`\nThe animal he drew: on ${firsts.length} of ${got.length} islands, the first after ${median(firsts).toFixed(1)} days (${Math.min(...firsts).toFixed(1)} to ${Math.max(...firsts).toFixed(1)}); ${median(got.map((x) => x.r.got.length))} of them in ${days} days.`)
}
