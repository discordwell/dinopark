/**
 * What the town's last day (running/lastDay.ts, R382) costs and brings, and what is left for the island: scripted zoos at the dawn of the fifth month
 * of the closing year, each played on to the month after the island is named with nothing on the day, with half of what there is, and with all of it.
 *
 *   node tools/play/goodbyes.ts [player=waits|careful|rich] [zoos=24] [first=101]     a line of JSON a zoo
 *   node tools/play/goodbyes.ts --read FILE...                                   what those lines come to
 *
 * `waits`: builds nothing any more once the zoo has to close, as day-4 did; `careful`: goes on building; `rich`: one who knows every rule and has put
 * on a night by lamplight (wise/zoo.ts).
 */
import { readFileSync } from 'node:fs'
import { LAST_DAY } from '../../src/core/data/running.ts'
import { attentionOrder } from '../../src/core/frontback/attention.ts'
import { ridesOpen } from '../../src/core/running/evening.ts'
import { lastDayM, lastDayRefused, walkM, type LastDayAsked } from '../../src/core/running/lastDay.ts'
import { playRunning } from '../../src/core/running/play.ts'
import { enter, tickRun } from '../../src/core/running/step.ts'
import { cashOf, type Run } from '../../src/core/running/state.ts'
import { WAYS, playWay } from './wise/zoo.ts'

interface Row { readonly seed: number; readonly had: number; readonly none: Of; readonly half: Of; readonly all: Of }
interface Of { readonly m: number; readonly guests: number; readonly took: number; readonly council: number; readonly landed: number; /** What there was of it he could not pay. */ readonly short: number }

const FIFTH = 4
/** The zoo at that dawn, a new one each time. */
function zoo(player: string, seed: number): Run | null {
  let at: Run | null = null
  const see = (r: Run): void => { if (!at && r.stage === 'closing' && r.move!.month === FIFTH && !r.escape) at = structuredClone(r) }
  if (player === 'rich') playWay(seed, 'rich', { ...WAYS.rich!, closing: { ...WAYS.rich!.closing, goodbye: false, stays: 1, ship: false } }, see)
  else playRunning(seed, 'careful', { days: 24, coasters: 'good', lines: 'good', leaves: { builds: player === 'careful', lobby: false, takes: (_, o) => o.kind !== 'buyer' && o.kind !== 'company', buys: player === 'careful', goodbye: false, stays: 1 }, onTick: see })
  return at
}

function asked(run: Run, share: 'none' | 'half' | 'all'): { readonly a: LastDayAsked; readonly short: number } {
  const best = attentionOrder(run.park).map((x) => x.pen), n = share === 'none' ? 0 : share === 'half' ? 4 : LAST_DAY.walkers, ride = ridesOpen(run.park).at(-1)?.id ?? null
  const walk = best.slice(0, n).reverse().map((pen, i) => ({ pen, float: share === 'all' || i % 2 === 1 }))
  let a: LastDayAsked = { walk, sky: [...best, ...ridesOpen(run.park).map((r) => r.id)].slice(0, share === 'none' ? 0 : share === 'half' ? 2 : LAST_DAY.skies), ride: n ? ride : null, face: n ? best[0]! : null, ahead: 1 }
  const whole = lastDayM(run.park, a)
  // What he cannot pay for comes off: a float goes on foot, then the sky, then the last in the line but one.
  while (lastDayRefused(run, a) === 'cash') {
    const i = a.walk.findIndex((w) => w.float)
    a = i >= 0 ? { ...a, walk: a.walk.map((w, k) => (k === i ? { ...w, float: false } : w)) } : a.sky.length ? { ...a, sky: a.sky.slice(1) } : a.walk.length > 1 ? { ...a, walk: a.walk.slice(1) } : { ...a, walk: [], ride: null, face: null }
  }
  return { a, short: whole - lastDayM(run.park, a) }
}

function plays(from: Run, share: 'none' | 'half' | 'all'): Of {
  const run = structuredClone(from), { a, short } = asked(run, share), why = lastDayRefused(run, a)
  if (why) throw new Error(`${run.seed}: ${why}`)
  enter(run, { tick: run.tick, kind: 'lastDay', ...a })
  const m = run.lastDay!.paidM, on = run.lastDay!.on
  while (run.stage === 'closing' && run.park.day <= on) tickRun(run)
  const day = run.past.at(-1)!
  while (run.stage === 'closing' && (!run.move!.said.includes('lease') || run.tick % 1080 < 600)) tickRun(run)
  const cash = cashOf(run)
  enter(run, { tick: run.tick, kind: 'move' })
  const { councilM } = run.move!.moved!
  return { m, guests: day.guests, took: day.takenM, council: councilM, landed: cash + councilM, short }
}

const mid = (xs: readonly number[]): number => [...xs].sort((a, b) => a - b)[xs.length >> 1]!
const args = process.argv.slice(2)
if (args[0] === '--read') {
  const rows = args.slice(1).flatMap((f) => readFileSync(f, 'utf8').split('\n').filter((l) => l.startsWith('{"seed"')).map((l) => JSON.parse(l) as Row))
  const say = (xs: readonly number[], n = 0): string => `${mid(xs).toFixed(n)} (${Math.min(...xs).toFixed(n)} to ${Math.max(...xs).toFixed(n)})`
  console.log(`${rows.length} zoos; in the purse as it is named: $${say(rows.map((r) => r.had))}M`)
  for (const k of ['none', 'half', 'all'] as const) {
    const of = rows.map((r) => r[k]), more = rows.map((r) => r[k].guests - r.none.guests), back = rows.map((r) => r[k].took - r.none.took + r[k].council - r.none.council)
    console.log(`${k.padEnd(5)} costs $${say(of.map((o) => o.m))}M; ${say(of.map((o) => o.guests))} guests, ${say(more)} more; of it comes back $${say(back)}M (council $${say(rows.map((r) => r[k].council - r.none.council), 1)}M); lands with $${say(of.map((o) => o.landed))}M; ${of.filter((o) => o.short > 0.01).length} zoos could not pay for all of it`)
  }
} else {
  const [player = 'waits', n = '24', first = '101'] = args
  for (let seed = Number(first); seed < Number(first) + Number(n); seed++) {
    const from = zoo(player, seed)
    if (!from) { console.log(`${seed}: no fifth month`); continue }
    console.log(JSON.stringify({ seed, had: cashOf(from), large: from.park.pens.filter((p) => walkM(p.species, false) > LAST_DAY.walkM.foot.usual).length, pens: from.park.pens.length, none: plays(from, 'none'), half: plays(from, 'half'), all: plays(from, 'all') }))
  }
}
