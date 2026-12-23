/**
 * What a coaster is worth (11 section 2b, R324), over the scripted zoos of many seeds:
 *
 *   node tools/play/coasters.ts [seeds=24] [first=1] [--whole [players=follower,optimiser,careful]]
 *
 * As it stands: in each zoo at the noon of the first day a coaster can be laid, with its money and at least $40M: the good
 * player's coaster and the careless one's against what the same money brings in the best animals still to be had, each with
 * the yard it needs: guests a day, $M a day less the upkeep, the days until it has paid for itself; how many animals answer,
 * and how much sooner the zoo's next escape comes for it (THREAT). --whole: whole zoos to the move, with none, a good one and a careless one.
 */
import { FB_BUILDING } from '../../src/core/data/frontBack.ts'
import { act, type Action } from '../../src/core/frontback/actions.ts'
import { breakoutChance } from '../../src/core/frontback/day.ts'
import { reading } from '../../src/core/frontback/hand.ts'
import type { FbPark } from '../../src/core/frontback/park.ts'
import { feedPen, penOptions, unlockedSpecies } from '../../src/core/frontback/players.ts'
import { rideById } from '../../src/core/frontback/rides.ts'
import { readCoasters } from '../../src/core/frontback/coasterRead.ts'
import { createRng } from '../../src/core/rng.ts'
import { carelessCoaster, goodCoaster } from '../../src/core/running/coasterBuilders.ts'
import { playRunning, type Builder } from '../../src/core/running/play.ts'
import { drawsOf } from '../../src/core/running/sights.ts'
import { cashOf } from '../../src/core/running/state.ts'

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const seeds = Number(args[0] ?? 24), first = Number(args[1] ?? 1)
/** $M a guest brings: the gate, and the stalls after the looks he has (runView.ts A_GUEST_M). */
const GUEST_M = 0.0155
const at = (xs: readonly number[], q: number): number => (xs.length ? [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(xs.length * q))]! : NaN)
const three = (xs: readonly number[], d = 1): string => `${at(xs, 0.1).toFixed(d)} / ${at(xs, 0.5).toFixed(d)} / ${at(xs, 0.9).toFixed(d)}`
const threat = (park: FbPark): number => reading(park).pens.reduce((n, p) => n + breakoutChance(park, p.pen.id, p.kept), 0)

interface Worth { readonly guests: number; readonly priceM: number; readonly dayM: number; readonly thrill?: number; readonly view?: number; readonly answers?: number; readonly threat?: number }
/** The best animals one after another for `money`, each fed. */
function animals(park: FbPark, money: number): Worth {
  let b: FbPark = { ...park, cashM: money }, yards = 0
  for (let k = 0; k < 8; k++) {
    let best: { p: FbPark; rate: number } | null = null
    for (const x of penOptions(b, unlockedSpecies(b), () => 'wire', 30, false, false)) {
      const out = act(b, x)
      if (!out.ok || out.priceM <= 0) continue
      const rate = (drawsOf(out.park) - drawsOf(b)) / out.priceM
      if (!best || rate > best.rate) best = { p: out.park, rate }
    }
    if (!best || best.rate <= 0) break
    b = best.p
    const hungry = b.pens.at(-1), yard = hungry && feedPen(b, hungry.id, 'optimiser'), fed = yard && act(b, yard)
    if (fed && fed.ok) { b = fed.park; if (yard.type === 'building') yards++ }
  }
  const guests = drawsOf(b) - drawsOf(park)
  return { guests, priceM: money - b.cashM, dayM: guests * GUEST_M - yards * FB_BUILDING.yard.upkeepM }
}
function coaster(park: FbPark, action: Action | null): Worth | null {
  const out = action && act({ ...park, cashM: 1e6 }, action)
  if (!out || !out.ok) return null
  const c = out.park.coasters!.at(-1)!, r = readCoasters(out.park).get(c.id)!, guests = drawsOf(out.park) - drawsOf(park)
  return { guests, priceM: out.priceM, dayM: guests * GUEST_M + r.guests * r.fareM - rideById(out.park, c.id)!.upkeepM, thrill: r.thrill, view: r.view, answers: r.answers.length, threat: threat(out.park) / Math.max(1e-9, threat(park)) }
}

if (!process.argv.includes('--whole')) {
  const rows = new Map<string, Worth[]>(), put = (k: string, w: Worth | null): void => { rows.set(k, [...(rows.get(k) ?? []), ...(w ? [w] : [])]) }
  let zoos = 0
  for (let seed = first; seed < first + seeds; seed++) for (const who of ['follower', 'optimiser', 'careful', 'careless'] as Builder[]) {
    let park: FbPark | null = null
    playRunning(seed, who, { onTick(run) { if (!park && run.coaster !== undefined && run.tick % 1080 > 400) park = { ...run.park, cashM: Math.max(40, cashOf(run)) } } })
    if (!park) continue
    zoos++
    const p = park as FbPark, rng = createRng(seed).fork(`coasters:${who}`), good = coaster(p, goodCoaster(p, rng.fork('good'), Math.min(60, p.cashM))), bad = coaster(p, carelessCoaster(p, rng.fork('careless'), Math.min(60, p.cashM)))
    put('good coaster', good)
    put('careless coaster', bad)
    put('animals for as much', good && animals(p, good.priceM))
  }
  console.log(`${zoos} zoos of ${seeds} seeds and 4 builders on the first day a coaster can be laid; 10% / median / 90%\n${'what'.padEnd(22)}${'n'.padStart(4)}  guests a day         price $M             $M a day             days to pay          Thrill             View             answer   threat, times`)
  for (const [k, w] of rows) {
    const of = (f: (x: Worth) => number | undefined): number[] => w.flatMap((x) => { const v = f(x); return v === undefined ? [] : [v] }), show = (xs: number[], d = 1): string => (xs.length ? three(xs, d) : '')
    console.log(`${k.padEnd(22)}${String(w.length).padStart(4)}  ${three(of((x) => x.guests), 0).padEnd(20)} ${three(of((x) => x.priceM)).padEnd(20)} ${three(of((x) => x.dayM), 2).padEnd(20)} ${three(of((x) => (x.dayM > 0 ? x.priceM / x.dayM : 99))).padEnd(20)} ${show(of((x) => x.thrill)).padEnd(18)} ${show(of((x) => x.view)).padEnd(16)} ${show(of((x) => x.answers), 0).padEnd(8)} ${show(of((x) => x.threat), 2)}`)
  }
} else {
  for (const who of (args[2] ?? 'follower,optimiser,careful').split(',') as Builder[]) for (const way of ['none', 'good', 'careless'] as const) {
    const cash: number[] = [], best: number[] = [], after: number[] = [], rides: number[] = [], outs: number[] = [], thrill: number[] = [], days: number[] = [], opened: number[] = []
    for (let seed = first; seed < first + seeds; seed++) {
      const g = playRunning(seed, who, { leaves: true, ...(way === 'none' ? {} : { coasters: way }) }), { run } = g, all = [...run.past, run.today], c = run.park.coasters?.[0]
      cash.push(cashOf(run)); best.push(Math.max(...all.map((d) => d.guests))); outs.push(g.escapes.length); days.push(all.length)
      const from = run.coaster ?? 9
      after.push(all.slice(from, from + 4).reduce((n, d) => n + d.guests, 0) / Math.max(1, all.slice(from, from + 4).length))
      if (!c) continue
      thrill.push(readCoasters(run.park).get(c.id)!.thrill); opened.push(c.open ?? -1)
      const its = all.slice((c.open ?? 0) + 1), rode = its.reduce((n, d) => n + (d.pens.get(c.id)?.looked ?? 0), 0)
      rides.push(rode / Math.max(1, its.length))
    }
    console.log(`${who.padEnd(10)} ${way.padEnd(9)} leaves with $${three(cash, 0)}M on day ${three(days, 0)}, best day ${three(best, 0)}, the four days after it came ${three(after, 0)} guests, escapes ${three(outs, 0)}${thrill.length ? `, coasters ${thrill.length}, Thrill ${three(thrill)}, riders a day ${three(rides, 0)}` : ''}`)
  }
}
