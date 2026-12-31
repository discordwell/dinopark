// What the first line on a hungry animal's card says, what a press on it puts in the hand, and whether the animal is fed by the dearest thing that offers there (jobs-4, J 1, 2026-12-30: "Not fed: build a
// keeper yard." sold a tunnel of $3.3M to the square behind the pen).
//   node tools/areas/fed.ts zoos 1-24 [--list]      the hungry ones of scripted zoos, and one of every kind set down in places where it goes hungry
//   node tools/areas/fed.ts isles 1-40 [--list]     the same in every zone of scripted islands
// A tunnel offers one way, and a yard its gold place, or the best place there is on the island. `wayToHungryM`: what the ways cost that the hand laid to those it set down hungry. One row of sums.
import type { SpeciesId } from '../../src/contract/park.ts'
import { FB_SPECIES } from '../../src/core/data/frontBack.ts'
import type { HeartId } from '../../src/core/data/areas.ts'
import { act, type Action } from '../../src/core/frontback/actions.ts'
import { reading } from '../../src/core/frontback/hand.ts'
import { TURNS, cellOf, sideOf, type FbPark, type Turn } from '../../src/core/frontback/park.ts'
import { heldThere } from '../../src/core/view/fbView.ts'
import { tunnelFor } from '../../src/core/view/layWay.ts'
import { penSays } from '../../src/core/view/runView.ts'
import { richOf } from '../../src/core/view/bestTurn.ts'
import { yardToFeed } from '../../src/core/view/yardSpot.ts'
import { tryAct } from '../../src/core/areas/acts.ts'
import { findPlace, fitsFed, type InHand } from '../../src/core/areas/places.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { walkOf } from '../../src/core/areas/run.ts'
import { handServed } from '../../src/core/areas/servedOn.ts'
import { LENT_M, lent } from '../../src/core/areas/site.ts'
import { areaOf, withArea, type Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { servedBest } from '../../src/core/frontback/serves.ts'
import { playRunning, type Builder } from '../../src/core/running/play.ts'
import type { Run } from '../../src/core/running/state.ts'

const list = process.argv.includes('--list'), [what = 'zoos', seeds = '1-2'] = process.argv.slice(2).filter((x) => !x.startsWith('--')), [a, b] = seeds.split('-').map(Number) as [number, number?]
const KINDS = Object.keys(FB_SPECIES) as SpeciesId[]
/** Places a kind is set down in at most, in one park. */
const EACH = 3
const sum = { hungry: 0, says: {} as Record<string, number>, tunnel: 0, yard: 0, animalMoves: 0, nothingInHand: 0, wordsNotHand: 0, fed: 0, unfed: 0, nowhere: 0, paidForNothingM: 0, waysToHungry: 0, wayToHungryM: 0 }

const isFed = (park: FbPark, pen: number): boolean => reading(park).pens.find((p) => p.pen.id === pen)?.kept === true
/** `yard`: what the gold place for one that feeds this pen comes to; null where there is none. */
function asks(where: string, run: Run, pen: number, yard: () => { readonly fed: boolean; readonly priceM: number } | null): void {
  const says = penSays(run, pen)
  if (!says || says.fed.is) return
  const { text, cure } = says.fed, name = text.replace(/\d+/g, 'N'), said = /tunnel/.test(text) ? 'tunnel' : /build /i.test(text) ? 'yard' : undefined
  sum.hungry++
  sum.says[name] = (sum.says[name] ?? 0) + 1
  if (!cure || cure === 'animal' || cure === 'move') { sum.nothingInHand++; return }
  sum[cure]++
  if (cure !== said) sum.wordsNotHand++
  const dug = cure === 'tunnel' ? tunnelFor(richOf(run.park), pen) : null, does = cure === 'yard' ? yard() : dug?.out.ok ? { fed: isFed(dug.out.park, pen), priceM: dug.out.priceM } : null
  if (!does) { sum.nowhere++; if (list) console.log(`  ${where}: "${text}" and no place for it`); return }
  if (does.fed) { sum.fed++; return }
  sum.unfed++
  sum.paidForNothingM += does.priceM
  if (list) console.log(`  ${where}: "${text}", $${does.priceM.toFixed(1)}M, and still hungry`)
}
/** Places where one of a kind goes hungry, far from each other, by the way its keepers would come. */
function* hungryPlaces(rich: FbPark): Generator<{ readonly species: SpeciesId; readonly action: Action; readonly park: FbPark }> {
  for (const [k, species] of KINDS.entries()) {
    let n = 0
    for (let i = k; i < 600 && n < EACH; i += 7) {
      const at = (i * 211) % 600, corner = cellOf(at % 30, Math.floor(at / 30)), plain: Action = { type: 'pen', species, corner, turn: TURNS[i % 4]!, fence: 'wire' }, action: Action = [plain, { ...plain, way: 'tunnel' as const }, servedBest(rich, plain)][i % 3]!, out = act(rich, action)
      if (!out.ok || isFed(out.park, rich.nextId)) continue
      n++
      if (i % 3 === 2) { sum.waysToHungry++; sum.wayToHungryM += out.laid.laneM + (out.laid.tunnelM ?? 0) }
      yield { species, action, park: out.park }
    }
  }
}

function zoo(seed: number): void {
  const builder = (['follower', 'optimiser', 'careful', 'careless'] as readonly Builder[])[seed % 4]!, { run } = playRunning(seed, builder, { days: [2, 4, 7, 10, 14, 18][seed % 6]!, leaves: true, keepers: seed % 2 ? 'tunnel' : 'back' })
  const of = (where: string, park: FbPark, pen: number): void => asks(where, { ...run, park }, pen, () => {
    const y = yardToFeed(park, pen), out = y && heldThere(richOf(park), { kind: 'part', part: { type: 'building', kind: 'yard' } }, y.corner, y.turn).preview
    return out?.ok ? { fed: isFed(out.after, pen), priceM: out.priceM } : null
  })
  for (const p of run.park.pens) of(`zoo ${seed} ${p.name}`, run.park, p.id)
  for (const p of hungryPlaces(richOf(run.park))) of(`zoo ${seed} a ${p.species} set down`, p.park, run.park.nextId)
}
function isle(seed: number): void {
  const squares = seed % 2 === 1, game = playIsle(seed, landingZoo(seed), squares ? 'squares' : 'sensible', [6, 11, 16, 22][seed % 4]!, { breeds: squares ? 'none' : 'goal', keepers: seed % 3 ? 'tunnel' : 'back' }), rich: Isle = { ...game.isle, cashM: LENT_M }
  const best = (on: Isle, id: HeartId, pen: number): { readonly fed: boolean; readonly priceM: number } | null => {
    const yard: InHand = handServed(on, { part: { building: true }, ignore: -1, kind: 'yard', whom: pen, act: (area, corner, turn: Turn) => ({ do: 'site', area, action: { type: 'building', kind: 'yard', corner, turn } }) }), steps = findPlace(on, id, yard)
    for (;;) {
      const s = steps.next()
      if (!s.done) continue
      const { best: gold, makes } = s.value, first = makes && tryAct(on, makes.act), base = first?.ok ? first.isle : on, place = makes ? makes.then : gold, t = place && place.way.fed > 0 ? tryAct({ ...base, cashM: LENT_M }, yard.act(id, place.corner, place.turn)) : null
      if (t?.ok) return { fed: isFed(lent(areaOf(t.isle, id)!), pen), priceM: t.priceM }
      // The button in the hand takes the animal itself then: within its zone, or by road.
      const { species, genes } = areaOf(on, id)!.site.pens.find((p) => p.id === pen)!, zone = on.areas.find((a) => fitsFed(on, a, { part: { pen: species, genes }, ignore: a.id === id ? pen : -1, act: (area, corner, turn) => ({ do: 'site', area, action: { type: 'move', id: pen, corner, turn } }) }))
      if (zone) sum.animalMoves++
      return zone ? { fed: true, priceM: 0 } : null
    }
  }
  for (const { id } of rich.areas) {
    const walk = walkOf(game.run, id), site = lent(areaOf(rich, id)!, rich.day, LENT_M)
    if (!walk) continue
    for (const p of site.pens) asks(`isle ${seed} ${id} ${p.name}`, { ...walk, park: site }, p.id, () => best(rich, id, p.id))
    let n = 0
    for (const p of hungryPlaces(site)) {
      if (++n % 4) continue
      const t = tryAct(rich, { do: 'site', area: id, action: p.action as Extract<Action, { type: 'pen' }> })
      if (!t.ok) continue
      const on = withArea(t.isle, areaOf(t.isle, id)!), stood = lent(areaOf(on, id)!, on.day, LENT_M)
      asks(`isle ${seed} ${id} a ${p.species} set down (${sideOf(p.species)})`, { ...walk, park: stood }, site.nextId, () => best({ ...on, cashM: LENT_M }, id, site.nextId))
    }
  }
}
for (let seed = a; seed <= (b ?? a); seed++) (what === 'isles' ? isle : zoo)(seed)
console.log(JSON.stringify({ what, seeds, ...sum, paidForNothingM: Math.round(sum.paidForNothingM), wayToHungryM: Math.round(sum.wayToHungryM) }))
