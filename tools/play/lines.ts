/**
 * What an animal, a gondola and a garden are worth against each other (11 sections 2, 3 and 8), over the scripted zoos of many seeds:
 *
 *   node tools/play/lines.ts [seeds=24] [first=1] [--whole [players=follower,optimiser,careful,careless]] [--alone]
 *
 * As it stands: in each zoo at the noon of each day from the second letter on, the best animal its money buys against the
 * good player's line, the careless one's and the gardener's hedges and garden, all he would lay at once: guests a day, what
 * they and their fares bring a day less the upkeep, and the days until it has paid for itself. The zoos have none of either yet.
 * --whole: whole zoos to the move, with neither, with a garden, with a good line a letter, with both, and with a careless
 * line. --alone: a zoo that keeps to its first animals and spends everything else on lines, or on a garden.
 */
import { LINE_DRAW } from '../../src/core/data/gondola.ts'
import { STAR_ROUND } from '../../src/core/frontback/rules.ts'
import { FB_BUILDING } from '../../src/core/data/frontBack.ts'
import { act, type Action } from '../../src/core/frontback/actions.ts'
import { readLine } from '../../src/core/frontback/line.ts'
import type { FbPark } from '../../src/core/frontback/park.ts'
import { feedPen, penOptions, unlockedSpecies } from '../../src/core/frontback/players.ts'
import { animalPriceM } from '../../src/core/frontback/park.ts'
import { createRng } from '../../src/core/rng.ts'
import { gardenNow } from '../../src/core/running/gardener.ts'
import { carelessLine, gainOf, goodLine } from '../../src/core/running/lineBuilders.ts'
import { playRunning, type Builder } from '../../src/core/running/play.ts'
import { drawsOf } from '../../src/core/running/sights.ts'
import { cashOf } from '../../src/core/running/state.ts'

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const seeds = Number(args[0] ?? 24), first = Number(args[1] ?? 1)
/** $M a guest brings: the gate, and the stalls after the looks he has (runView.ts A_GUEST_M). */
const GUEST_M = 0.0155
const at = (xs: readonly number[], q: number): number => (xs.length ? [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(xs.length * q))]! : NaN)
const three = (xs: readonly number[], d = 1): string => `${at(xs, 0.1).toFixed(d)} / ${at(xs, 0.5).toFixed(d)} / ${at(xs, 0.9).toFixed(d)}`

/** The best animal for the money, by guests a dollar, with the yard it needs when nobody feeds it. */
function animal(park: FbPark): { guests: number; priceM: number; dayM: number } | null {
  let best: { guests: number; priceM: number; dayM: number } | null = null
  const species = unlockedSpecies(park).filter((s) => animalPriceM(park, s) <= 14)
  for (const a of penOptions(park, species, () => 'wire', 30, false, false)) {
    const g = gainOf(park, a)
    if (!g || g.priceM > 14) continue
    let { guests, priceM } = g, upkeepM = 0
    const hungry = g.park.pens.at(-1)
    if (park.round >= STAR_ROUND.kept && hungry) {
      const yard: Action | null = feedPen({ ...g.park, cashM: 100 }, hungry.id, 'optimiser')
      const fed = yard && act({ ...g.park, cashM: 1e6 }, yard)
      if (fed && fed.ok) { const more = drawsOf(fed.park) - drawsOf(park); if (more > guests + 10) { guests = more; priceM += fed.priceM; upkeepM = yard.type === 'building' ? FB_BUILDING.yard.upkeepM : 0 } }
    }
    const dayM = guests * GUEST_M - upkeepM
    if (!best || dayM / priceM > best.dayM / best.priceM) best = { guests, priceM, dayM }
  }
  return best
}
function line(park: FbPark, action: Action | null): { guests: number; priceM: number; dayM: number; view: number; thrill: number } | null {
  const g = action && gainOf(park, action)
  if (!g) return null
  const l = g.park.lines!.at(-1)!, r = readLine(g.park, l)
  return { guests: g.guests, priceM: g.priceM, dayM: g.guests * GUEST_M + r.guests * r.fareM - LINE_DRAW.upkeepM - LINE_DRAW.cabinUpkeepM * l.cabins, view: r.view, thrill: r.thrill }
}
/** All the gardener would lay in the park as it stands, for no more than `mostM`. */
function garden(park: FbPark, half: 'hedges' | 'garden', mostM: number): { guests: number; priceM: number; dayM: number; park: FbPark } | null {
  let now: FbPark = { ...park, cashM: 1e6 }
  for (let k = 0; k < 40; k++) {
    const a = gardenNow(now, half), out = a ? act(now, a) : null
    if (!out?.ok || 1e6 - out.park.cashM > mostM) break
    now = out.park
  }
  const priceM = 1e6 - now.cashM, guests = drawsOf(now) - drawsOf(park)
  return priceM > 0 ? { guests, priceM, dayM: guests * GUEST_M, park: now } : null
}

if (!process.argv.includes('--whole') && !process.argv.includes('--alone')) {
  const rows = new Map<string, { guests: number[]; price: number[]; day: number[]; pays: number[]; view: number[] }>()
  const put = (key: string, x: { guests: number; priceM: number; dayM: number; view?: number } | null): void => {
    const r = rows.get(key) ?? { guests: [], price: [], day: [], pays: [], view: [] }
    rows.set(key, r)
    if (!x) return
    r.guests.push(x.guests); r.price.push(x.priceM); r.day.push(x.dayM); r.pays.push(x.dayM > 0 ? x.priceM / x.dayM : 99); r.view.push(x.view ?? NaN)
  }
  let better = 0, all = 0, none = 0
  for (let seed = first; seed < first + seeds; seed++) for (const who of ['follower', 'optimiser', 'careful', 'careless'] as Builder[]) {
    const seen = new Set<number>()
    playRunning(seed, who, { gardens: 'none', onTick(run) {
      // The noon of each day from the second letter on.
      if (run.stage !== 'rounds' || run.park.round < 1 || seen.has(run.park.day) || run.tick % 1080 < 400) return
      seen.add(run.park.day)
      const park = { ...run.park, cashM: cashOf(run) }, when = `letter ${park.round + 1}`
      if (park.pens.length < 2) return
      const a = animal(park), rng = createRng(seed).fork(`lines:${who}:${park.day}`), g = line(park, goodLine(park, rng.fork('good'), 14)), c = line(park, carelessLine(park, rng.fork('careless'), 14))
      put(`${when} animal`, a); put(`${when} good line`, g); put(`${when} careless line`, c)
      put(`${when} garden`, garden(park, 'garden', 14)); if (park.round > 1) put(`${when} hedges`, garden(park, 'hedges', 14))
      if (!g) none++
      if (a && g) { all++; if (g.dayM / g.priceM > a.dayM / a.priceM) better++ }
    } })
  }
  console.log(`${seeds} seeds, 4 builders; 10% / median / 90%\n${'what'.padEnd(26)}${'n'.padStart(4)}  guests a day         price $M             $M a day             days to pay          View`)
  for (const [k, r] of [...rows].sort()) console.log(`${k.padEnd(26)}${String(r.guests.length).padStart(4)}  ${three(r.guests, 0).padEnd(20)} ${three(r.price).padEnd(20)} ${three(r.day, 2).padEnd(20)} ${three(r.pays).padEnd(20)} ${Number.isNaN(at(r.view, 0.5)) ? '' : three(r.view)}`)
  console.log(`a good line pays better than the best animal in ${better} of ${all}; no line could be laid in ${none}`)
}

if (process.argv.includes('--whole')) {
  const WAYS = { neither: { gardens: 'none' }, garden: { gardens: 'placed' }, line: { gardens: 'none', lines: 'good' }, both: { gardens: 'placed', lines: 'good' }, careless: { gardens: 'none', lines: 'careless' } } as const
  for (const who of (args[2] ?? 'follower,optimiser,careful,careless').split(',') as Builder[]) for (const way of Object.keys(WAYS) as (keyof typeof WAYS)[]) {
    const week: number[] = [], cash: number[] = [], guests: number[] = [], met: number[] = [], pens: number[] = [], laid: number[] = [], rode: number[] = [], carried: number[] = [], full: number[] = []
    for (let seed = first; seed < first + seeds; seed++) {
      const g = playRunning(seed, who, { leaves: true, ...WAYS[way] }), { run } = g, days = [...run.past, run.today]
      // Three days every zoo has before the closing notice: what the last letter opened is built, and nothing yet ends.
      week.push(days.slice(6, 9).reduce((n, d) => n + d.guests, 0) / 3)
      cash.push(cashOf(run)); guests.push(Math.max(...days.map((d) => d.guests))); met.push(run.park.record.filter((r) => r.met && !r.bridged).length); pens.push(run.park.pens.length); laid.push(run.park.lines?.length ?? 0)
      const ids = new Set((run.park.lines ?? []).map((l) => l.id))
      rode.push(days.reduce((n, d) => n + [...d.pens].reduce((m, [id, p]) => m + (ids.has(id) ? p.looked : 0), 0), 0))
      full.push(days.reduce((n, d) => n + [...d.pens].reduce((m, [id, p]) => m + (ids.has(id) ? p.gaveUp.full : 0), 0), 0))
      carried.push(days.reduce((n, d) => n + [...(d.carried ?? [])].reduce((m, [, of]) => m + [...of.values()].reduce((a, b) => a + b, 0), 0), 0))
    }
    console.log(`${who.padEnd(10)} ${way.padEnd(9)} days 7 to 9 ${three(week, 0)}, leaves with $${three(cash, 0)}M, best day ${three(guests, 0)}, asks met ${three(met, 0)}, pens ${three(pens, 0)}, lines ${three(laid, 0)}, rides ${three(rode, 0)}, carried ${three(carried, 0)}, gave up waiting ${three(full, 0)}`)
  }
}

if (process.argv.includes('--alone')) {
  // Two animals and then nothing but lines, against the same money in animals: guests a day once it is spent.
  const withLines: number[] = [], withAnimals: number[] = [], withGarden: number[] = []
  for (let seed = first; seed < first + seeds; seed++) {
    let park: FbPark | null = null
    playRunning(seed, 'follower', { gardens: 'none', onTick(run) { if (!park && run.park.round === 2 && run.park.pens.length >= 3) park = { ...run.park, cashM: 60 } } })
    if (!park) continue
    let a: FbPark = park, b: FbPark = park
    for (let k = 0; k < 7; k++) { const x = goodLine(a, createRng(seed * 31 + k), a.cashM), out = x && act(a, x); if (out && out.ok) a = out.park; else break }
    for (let k = 0; k < 9; k++) {
      let best: { p: FbPark; rate: number } | null = null
      for (const x of penOptions(b, unlockedSpecies(b), () => 'wire', 40, false, false)) { const out = act(b, x); if (!out.ok) continue; const rate = (drawsOf(out.park) - drawsOf(b)) / out.priceM; if (!best || rate > best.rate) best = { p: out.park, rate } }
      if (!best || best.rate <= 0) break
      b = best.p
      const hungry = b.pens.at(-1), yard = hungry && feedPen(b, hungry.id, 'optimiser'), fed = yard && act(b, yard)
      if (fed && fed.ok) b = fed.park
    }
    withLines.push(drawsOf(a) - drawsOf(park)); withAnimals.push(drawsOf(b) - drawsOf(park))
    const beds = garden(park, 'garden', 60), whole = garden(beds?.park ?? park, 'hedges', 60)
    withGarden.push((beds?.guests ?? 0) + (whole?.guests ?? 0))
  }
  console.log(`$60M in lines alone brings ${three(withLines, 0)} guests a day more; in animals ${three(withAnimals, 0)}; in hedges and a garden, all there is to lay, ${three(withGarden, 0)}`)
}
