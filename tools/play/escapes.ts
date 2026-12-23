/**
 * The small escapes of whole zoos, first morning to the move (R268, R284): how many come and of which kinds, how far
 * apart in seconds of play, and whether THREAT had named the animal that got out; and, for the closing year (R285), the
 * months before the move that had one of DinoTopia's animals to want. Played by the scripted builders at a person's pace,
 * and hurried: building while paused and running the rest at the fastest speed.
 *
 *   node tools/play/escapes.ts [seeds=24] [first=101] [players=follower,optimiser,careful,careless]
 *
 * THREAT's name is read three times before each escape: at the last tick, on the morning of that day (08:00), and on the
 * morning before.
 */
import { cashOf } from '../../src/core/running/state.ts'
import { DAY_TICKS, ofDay, tickAt } from '../../src/core/running/clock.ts'
import { HURRIED, PERSON, playRunning, type Builder, type Pace } from '../../src/core/running/play.ts'
import { threatView } from '../../src/core/view/runView.ts'

const seeds = Number(process.argv[2] ?? 24), first = Number(process.argv[3] ?? 101)
const players = (process.argv[4]?.split(',') ?? ['follower', 'optimiser', 'careful', 'careless']) as Builder[]
const PACES: readonly (readonly [string, Pace])[] = [['a person', PERSON], ['hurried', HURRIED]]
const pc = (n: number, of: number): string => `${n} of ${of}${of ? ` (${Math.round((100 * n) / of)}%)` : ''}`

const all = { out: 0, now: 0, today: 0, before: 0 }
for (const [pace, how] of PACES) for (const player of players) {
  const counts: number[] = [], kinds = new Map<string, number>(), named = { out: 0, now: 0, today: 0, before: 0 }
  let least = Infinity, second = 0, seconds = 0, months = 0, sales = 0, paid = 0
  for (let seed = first; seed < first + seeds; seed++) {
    let now: number | null = null, today: number | null = null, before: number | null = null, seen = 0
    const { run, escapes } = playRunning(seed, player, {
      leaves: true, pace: how,
      onTick(r) {
        if (r.stage === 'closing' && ofDay(r.tick) === 1 && !r.move!.said.includes('lease')) {
          months++
          if (r.park.sale) sales++
          if (r.park.sale && cashOf(r) >= r.park.sale.priceM + 3) paid++
        }
        if (r.escape) {
          if (r.met.length > seen) {
            seen = r.met.length
            const out = r.escape.case.pens
            named.out++
            if (now !== null && out.includes(now)) named.now++
            if (today !== null && out.includes(today)) named.today++
            if (before !== null && out.includes(before)) named.before++
          }
          return
        }
        now = threatView(r, 1e9)?.pen ?? null
        if (ofDay(r.tick) === tickAt(8)) { before = today; today = now }
      },
    })
    counts.push(escapes.length)
    if (new Set(run.met).size >= 2) second++
    escapes.forEach((e, i) => { if (i) least = Math.min(least, e.at - escapes[i - 1]!.at) })
    for (const k of run.met) kinds.set(k, (kinds.get(k) ?? 0) + 1)
    seconds += run.tick / (10 * (how.speed ?? 1))
  }
  for (const k of ['out', 'now', 'today', 'before'] as const) all[k] += named[k]
  console.log(`${player}, ${pace}, seeds ${first} to ${first + seeds - 1}: ${Math.round(seconds / seeds)} s of running clock; escapes before the move ${[0, 1, 2, 3].map((n) => `${n}${n === 3 ? '+' : ''}: ${counts.filter((c) => (n === 3 ? c >= 3 : c === n)).length}`).join(', ')}; two kinds or more in ${pc(second, seeds)}; least seconds apart ${Number.isFinite(least) ? Math.round(least) : '-'}`)
  console.log(`  kinds ${[...kinds].map(([k, n]) => `${k} ${n}`).join(', ')}`)
  console.log(`  months of the closing year after the first, till the island is named ${months}: DinoTopia had an animal with room for it in ${pc(sales, months)}, and the purse held its price and $3M for the way in ${pc(paid, months)}`)
  console.log(`  THREAT had named it at the last tick ${pc(named.now, named.out)}, that morning ${pc(named.today, named.out)}, the morning before ${pc(named.before, named.out)}`)
}
console.log(`\nall: THREAT had named it at the last tick ${pc(all.now, all.out)}, that morning ${pc(all.today, all.out)}, the morning before ${pc(all.before, all.out)}; a day is ${DAY_TICKS} ticks`)
