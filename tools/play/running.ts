/**
 * The zoo that runs, played by the scripted builders at a person's pace over many seeds (docs/design/round-12/
 * running-days.md): when each party's ask is met, what comes in and goes out, how many guests see what they came for,
 * how often something is worth doing and how long nothing is.
 *
 *   node tools/play/running.ts [seeds=20] [players=follower,optimiser,careful,careless] [first=1] [--leaves]
 *
 * --leaves plays the closing year too, to the last card of the move: what each month brought, when they left and with what.
 */
import { RUN_CLOCK } from '../../src/core/data/running.ts'
import { DAY_TICKS } from '../../src/core/running/clock.ts'
import { playRunning, type Builder } from '../../src/core/running/play.ts'
import { FB_SPECIES } from '../../src/core/data/frontBack.ts'
import { PLAYERS, sensibleClick } from '../../src/core/frontback/players.ts'
import { cashOf } from '../../src/core/running/state.ts'

const seeds = Number(process.argv[2] ?? 20)
const players = (process.argv[3]?.split(',') ?? [...PLAYERS, 'careless']) as Builder[]
const leaves = process.argv.includes('--leaves')
/** The first seed: the numbers were set on 1 to 40, so a look at others starts past them. */
const first = Number(process.argv[4] ?? 1)
const S = RUN_CLOCK.ticksASecond
const at = (xs: number[], q: number): number => (xs.length ? [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(xs.length * q))]! : NaN)
const median = (xs: number[]): number => at(xs, 0.5)
const f = (n: number, d = 0): string => n.toFixed(d)

for (const player of players) {
  const met: number[][] = [[], [], []], late = [0, 0, 0], bridged = [0, 0, 0], missed = [0, 0, 0]
  const end: number[] = [], cash: number[] = [], clicks: number[] = [], escapes: number[] = [], peak: number[] = [], pens: number[] = []
  const saw: number[] = [], far: number[] = [], full: number[] = [], promise: number[] = [], perGuest: number[] = []
  const outAt: number[][] = [], kinds = new Map<string, number>(), bill: number[] = [], hurt: number[] = [], long: number[] = []
  const left: number[] = [], ends: number[] = [], worthAll: number[] = [], endPens: number[] = [], months: number[][] = []
  let alike = 0
  const gaps: number[] = [], dull: number[] = [], worth: number[] = [], perDay: number[][] = []
  for (let seed = first; seed < first + seeds; seed++) {
    let most = 0, nothing = 0, longest = 0, looks = 0, doing = 0, lastEvent = 0
    let newsAt = -1, newsCash = 0, newsPens = 0
    const g = playRunning(seed, player, {
      leaves,
      onTick(run) {
        if (newsAt < 0 && run.stage === 'closing') { newsAt = run.tick; newsCash = cashOf(run); newsPens = run.park.pens.length }
        if (run.stage === 'closing') return
        most = Math.max(most, run.parties.length)
        if (run.tick % (5 * S)) return
        // Something worth doing: a click the cash can pay that adds guests; else what the clock itself brings is news.
        looks++
        const click = sensibleClick({ ...run.park, cashM: cashOf(run) }) !== null
        const news = run.events.some((e) => e.tick > lastEvent && (e.kind === 'letter' || e.kind === 'stamp' || e.kind === 'out' || e.kind === 'night'))
        lastEvent = run.tick
        if (click) doing++
        if (click || news) nothing = 0
        else longest = Math.max(longest, (nothing += 5))
      },
    })
    const { run } = g
    const days = [...run.past, run.today]
    days.forEach((d, i) => (perDay[i] ??= []).push(d.guests))
    for (const r of run.park.record) {
      if (r.round > 2) continue
      if (r.met) met[r.round]!.push(r.day)
      if (r.late) late[r.round]!++
      if (r.bridged) bridged[r.round]!++
      if (!r.met) missed[r.round]!++
    }
    end.push((newsAt < 0 ? run.tick : newsAt) / S / 60)
    cash.push(newsAt < 0 ? cashOf(run) : newsCash)
    clicks.push(g.clicks.length)
    escapes.push(run.met.length)
    peak.push(most)
    dull.push(longest)
    worth.push(doing / looks)
    pens.push(newsAt < 0 ? run.park.pens.length : newsPens)
    g.escapes.forEach((e, i) => {
      (outAt[i] ??= []).push(e.at / 60)
      kinds.set(`${i + 1} ${e.result.kind}`, (kinds.get(`${i + 1} ${e.result.kind}`) ?? 0) + 1)
      bill.push(e.result.billM)
      hurt.push(e.result.killed)
      long.push(e.result.seconds)
      if (i > 0 && g.escapes[i - 1]!.result.kind === e.result.kind) alike++
    })
    if (leaves && run.move) {
      left.push(run.move.month)
      ends.push(cashOf(run))
      worthAll.push(cashOf(run) + run.park.pens.reduce((n, p) => n + FB_SPECIES[p.species].priceM, 0))
      endPens.push(run.park.pens.length)
      run.past.slice(run.past.length - run.move.month).forEach((d, i) => (months[i] ??= []).push(d.takenM - d.keptM))
    }
    for (let i = 1; i < g.clicks.length; i++) gaps.push(g.clicks[i]!.at - g.clicks[i - 1]!.at)
    let guests = 0, taken = 0, lookers = 0, tooFar = 0, tooFull = 0
    for (const d of days) {
      guests += d.guests
      taken += d.takenM
      for (const p of d.pens.values()) { lookers += p.looked; tooFar += p.gaveUp.far; tooFull += p.gaveUp.full }
    }
    saw.push(lookers / guests)
    far.push(tooFar / guests)
    full.push(tooFull / guests)
    perGuest.push(taken / guests)
    const last = run.past.at(-1)
    if (last) promise.push(last.guests / ([...last.pens.values()].reduce((n, p) => n + p.promised, 0) / DAY_TICKS))
  }
  console.log(`\n${player}, seeds ${first} to ${first + seeds - 1}`)
  for (const r of [0, 1, 2]) console.log(`  round ${r}: met on day ${f(median(met[r]!))} (${f(at(met[r]!, 0.1))} to ${f(at(met[r]!, 0.9))}), a day late ${late[r]}, bridged ${bridged[r]}, missed ${missed[r]}`)
  console.log(`  guests by day, median: ${perDay.slice(0, 14).map((d) => f(median(d))).join(' ')}`)
  console.log(`  minutes at the first speed ${f(median(end), 1)} (${f(at(end, 0.1), 1)} to ${f(at(end, 0.9), 1)}); cash at the end $${f(median(cash), 1)}M; pens ${median(pens)}; clicks ${median(clicks)}; escapes ${median(escapes)} (most ${Math.max(...escapes)})`)
  console.log(`  between clicks ${f(median(gaps))} s (nine in ten under ${f(at(gaps, 0.9))}); a click worth making ${f(100 * median(worth))}% of the time; the longest nothing ${f(median(dull))} s (worst ${Math.max(...dull)})`)
  console.log(`  a guest looks at ${f(median(saw), 2)} pens, pays $${f(median(perGuest), 4)}M; too far ${f(100 * median(far), 1)}%, too full ${f(100 * median(full), 1)}% (worst ${f(100 * Math.max(...far))}, ${f(100 * Math.max(...full))}); the last day drew ${f(100 * median(promise))}% of its promise; most parties inside ${median(peak)} (${Math.max(...peak)})`)
  console.log(`  escapes come at minute ${outAt.map((xs) => `${f(median(xs), 1)} (${xs.length})`).join(', ')}; ${f(median(long))} s each, $${f(median(bill), 1)}M (nine in ten under ${f(at(bill, 0.9), 1)}), guests hurt ${f(hurt.reduce((n, x) => n + x, 0) / Math.max(1, hurt.length), 1)}; two alike running ${alike}`)
  console.log(`  ${[...kinds].sort().map(([k, n]) => `${k} ${n}`).join(', ')}`)
  if (leaves) console.log(`  left in month ${f(median(left))} with $${f(median(ends), 1)}M (${f(at(ends, 0.1), 1)} to ${f(at(ends, 0.9), 1)}), ${median(endPens)} animals, $${f(median(worthAll), 1)}M in all; a month brings $M ${months.map((m) => f(median(m), 1)).join(' ')}`)
}
