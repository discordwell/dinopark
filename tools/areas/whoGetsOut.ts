// Who gets out in the scripted players' zoos and on their islands, by its fence and by why, and of every fed plant-eater behind wire its name: what the handbook says of a wire fence (view/handbook.ts, "When animals escape") is held against it.
//   node tools/areas/whoGetsOut.ts zoos 1-12 [none | window | some] [months 24]     electric fences: none, round whoever the Threat window names, or round every second pen
//   node tools/areas/whoGetsOut.ts isles 1-8 some
import { comingOn } from '../../src/core/areas/escapes.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { enterIsle } from '../../src/core/areas/run.ts'
import { areaOf } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import type { Case } from '../../src/core/control/state.ts'
import { MONTH_TICKS } from '../../src/core/data/breaks.ts'
import { WILD } from '../../src/core/data/control.ts'
import { FB_FENCE } from '../../src/core/data/frontBack.ts'
import { penById, type FbPark } from '../../src/core/frontback/park.ts'
import { STAR_ROUND } from '../../src/core/frontback/rules.ts'
import { comingNow } from '../../src/core/running/escapes.ts'
import { playRunning, type Builder } from '../../src/core/running/play.ts'
import { cashOf } from '../../src/core/running/state.ts'
import { enter } from '../../src/core/running/step.ts'
import { STEP_TICKS, isManeater, stirsOf } from '../../src/core/running/unrest.ts'

const [what, seeds = '1-4', fences = 'none', months = '24'] = process.argv.slice(2), [a, b] = seeds.split('-').map(Number) as [number, number?]
const counts = new Map<string, number>(), add = (key: string, n = 1): void => { counts.set(key, (counts.get(key) ?? 0) + n) }
const hunts = (park: FbPark, pen: number): boolean => ['hunter', 'tyrant'].includes(WILD[penById(park, pen)!.species].nature)
/** Out: the first of the game or a later one, in a storm or by itself. */
function out(park: FbPark, { pens, rain }: Case, first: boolean, game: string): void {
  add('escapes')
  for (const [i, pen] of pens.entries()) {
    const p = penById(park, pen)!, s = stirsOf(park).find((x) => x.pen === pen)!, plant = !hunts(park, pen), storm = rain && i === 0
    // One whose temper is over what calms it climbs behind wire with nothing wrong: it has killed, or it is bred so.
    const why = storm ? 'storm' : s.why !== 'wire' && s.why !== 'maneater' ? s.why : plant && first ? 'owed' : isManeater(p) ? 'maneater' : plant ? (s.rise > 0 ? 'bred so' : 'NO REASON') : 'its temper'
    add(`${first ? 'first' : 'later'}, ${plant ? 'plant-eater' : 'predator'}, ${p.fence}: ${why}`)
    if (plant && p.fence === 'wire' && s.why !== 'hungry') console.log([game, first ? 'first' : 'later', p.name, p.species, why, isManeater(p) ? 'has killed' : ''].join('\t'))
  }
}
/** The pen that has its fence made strong now. */
const wired = (park: FbPark, named: readonly number[]): number | undefined => (fences === 'window' ? named.find((id) => penById(park, id)?.fence === 'wire') : fences === 'some' ? park.pens.find((p) => p.fence === 'wire' && p.id % 2 === 0)?.id : undefined)
const stands = (park: FbPark): void => { for (const s of stirsOf(park)) if (s.why === 'wire' && !hunts(park, s.pen)) add('months of a fed plant-eater behind wire', STEP_TICKS / MONTH_TICKS) }

for (let seed = a; seed <= (b ?? a); seed++) {
  if (what === 'zoos') for (const who of ['follower', 'optimiser', 'careful', 'careless'] as readonly Builder[]) {
    let met = 0
    const { run } = playRunning(seed, who, { leaves: true, onTick(r) {
      if (r.escape) { if (r.met.length > met) out(r.park, r.escape.case, met === 0, `zoo ${seed} ${who} ${(r.tick / MONTH_TICKS).toFixed(1)}`); met = r.met.length; return }
      if (r.tick % STEP_TICKS) return
      stands(r.park)
      const id = r.park.round < STAR_ROUND.kept || cashOf(r) < FB_FENCE.electric.priceM ? undefined : wired(r.park, comingNow(r).map((g) => g.pen))
      if (id !== undefined) enter(r, { tick: r.tick, kind: 'act', action: { type: 'fence', id, fence: 'electric' } })
    } })
    add(run.met.length ? 'games' : 'games with no escape')
  } else for (const [player, breeds] of [['sensible', 'goal'], ['squares', 'none']] as const) {
    let outs = 0
    playIsle(seed, landingZoo(seed), player, Number(months), { breeds, desk: 'good', night: true, onTick(r) {
      if (r.escape) { if (r.isle.outs > outs) out(areaOf(r.isle, r.escape.area)!.site, r.escape.case, outs === 0, `island ${seed} ${player} ${(r.tick / MONTH_TICKS).toFixed(1)}`); outs = r.isle.outs; return }
      if (r.tick % STEP_TICKS) return
      const named = comingOn(r.isle, r.tick)
      for (const { site } of r.isle.areas) stands(site)
      for (const { id: area, site } of r.isle.cashM < FB_FENCE.electric.priceM ? [] : r.isle.areas) {
        const id = wired(site, named.filter((g) => g.area === area).map((g) => g.pen))
        if (id !== undefined) { enterIsle(r, { tick: r.tick, kind: 'act', act: { do: 'site', area, action: { type: 'fence', id, fence: 'electric' } } }); break }
      }
    } })
    add(outs ? 'games' : 'games with no escape')
  }
}
for (const [key, n] of [...counts].sort(([p], [q]) => p.localeCompare(q))) console.log(`${Math.round(n)}\t${key}`)
