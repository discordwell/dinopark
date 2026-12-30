// What "Walk all round" offers on the cards of the pens that stand, how many of them would take guests away, and by what (jobs-4, 2026-12-30: "Walk all round -1 $7.3M" on a card).
//   node tools/areas/rounds.ts zoos 1-24 [--list]      the pens of scripted zoos
//   node tools/areas/rounds.ts isles 1-40 [--list]     those of scripted islands, every zone
// A row of sums: `could`: guests could walk all the way round it, and cannot yet; of these `more`, `none` and `fewer` guests come then, by the number on the card, and `offered` have the line. `by`: of
// those with fewer, on what most of the loss falls.
import type { HeartId } from '../../src/core/data/areas.ts'
import { costsOn } from '../../src/core/areas/servedOn.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import type { AreaReading } from '../../src/core/areas/reading.ts'
import { LENT_M, lent } from '../../src/core/areas/site.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import type { FbPark } from '../../src/core/frontback/park.ts'
import { costsIn } from '../../src/core/frontback/serves.ts'
import { playRunning, type Builder } from '../../src/core/running/play.ts'
import { sightsOf } from '../../src/core/running/sights.ts'
import { roundOffer } from '../../src/core/view/wayPlates.ts'

const list = process.argv.includes('--list'), [what = 'zoos', seeds = '1-2'] = process.argv.slice(2).filter((x) => !x.startsWith('--')), [a, b] = seeds.split('-').map(Number) as [number, number?]
const sum = { pens: 0, could: 0, more: 0, none: 0, fewer: 0, offered: 0, by: {} as Record<string, number> }
type Costs = Parameters<typeof roundOffer>[0]

/** `parts`: by how many guests each thing changes. */
function asks(where: string, costs: Costs, parts: () => Readonly<Record<string, number>>): void {
  sum.pens++
  if (!costs?.allRound) return
  sum.could++
  if (roundOffer(costs, 1e6)) sum.offered++
  const n = Math.round(costs.guests), is = n > 0 ? 'more' : n < 0 ? 'fewer' : 'none'
  sum[is]++
  if (n >= 0) return
  const all = Object.entries(parts()).filter(([, g]) => Math.abs(g) > 0.005).sort((p, q) => p[1] - q[1]), top = all[0]?.[0] ?? 'nothing'
  sum.by[top] = (sum.by[top] ?? 0) + 1
  if (list) console.log(`  ${where}: ${costs.guests.toFixed(2)} for $${costs.priceM.toFixed(1)}M: ${all.map(([k, g]) => `${k} ${g > 0 ? '+' : ''}${g.toFixed(2)}`).join(', ')}`)
}
const penGuests = (park: FbPark): Map<number, number> => new Map(sightsOf(park).map((s) => [s.pen, s.guests]))
function zoo(seed: number): void {
  const builder = (['follower', 'optimiser', 'careful', 'careless'] as readonly Builder[])[seed % 4]!, { run } = playRunning(seed, builder, { days: [2, 4, 7, 10, 14, 18][seed % 6]!, leaves: true, keepers: seed % 2 ? 'tunnel' : 'back' })
  for (const p of run.park.pens) {
    const costs = costsIn(run.park, { type: 'round', id: p.id }, p.id)
    asks(`zoo ${seed} ${p.name}`, costs, () => {
      const was = penGuests(run.park), is = penGuests(costs!.after), others = [...was].reduce((n, [id, g]) => n + (id === p.id ? 0 : (is.get(id) ?? 0) - g), 0), own = (is.get(p.id) ?? 0) - (was.get(p.id) ?? 0)
      return { 'its own': own, 'other pens': others, 'the walk there': costs!.guests - own - others }
    })
  }
}
/** What wants to come to a zone, thing by thing, before its safety and its road. */
const things = (r: AreaReading, pen: number): Record<string, number> => {
  const of = (all: readonly { readonly guests: number }[]): number => all.reduce((n, x) => n + x.guests, 0)
  return { 'its own': r.pens.find((p) => p.pen === pen)?.guests ?? 0, 'other pens': of(r.pens.filter((p) => p.pen !== pen)), 'the riding trail': r.riders, 'cabins and coasters': of(r.lines), 'the lookouts': of(r.decks), 'the babies': of(r.rail), fields: r.ranges.reduce((n, x) => n + x.wanted, 0) }
}
function isle(seed: number): void {
  const squares = seed % 2 === 1, on: Isle = playIsle(seed, landingZoo(seed), squares ? 'squares' : 'sensible', [6, 11, 16, 22][seed % 4]!, { breeds: squares ? 'none' : 'goal', keepers: seed % 3 ? 'tunnel' : 'back' }).isle
  for (const area of on.areas) for (const p of lent(area, on.day, LENT_M).pens) {
    const id: HeartId = area.id, costs = costsOn(on, id, { do: 'site', area: id, action: { type: 'round', id: p.id } }, p.id)
    asks(`isle ${seed} ${id} ${p.name}`, costs, () => {
      const { before, after } = costs!.tried, was = before.areas.find((x) => x.area.id === id)!, is = after.areas.find((x) => x.area.id === id)!, w = things(was, p.id), n = things(is, p.id), share = is.comfort * is.road
      const parts = Object.fromEntries(Object.keys(w).map((k) => [k, (n[k]! - w[k]!) * share])), said = Object.values(parts).reduce((m, g) => m + g, 0)
      return { ...parts, [`crossings of the trail ${was.ride?.crossings ?? 0} to ${is.ride?.crossings ?? 0}`]: 0, 'safety, road and the rest': costs!.guests - said }
    })
  }
}
for (let seed = a; seed <= (b ?? a); seed++) (what === 'isles' ? isle : zoo)(seed)
console.log(JSON.stringify({ what, seeds, ...sum }))
