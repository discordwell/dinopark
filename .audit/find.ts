// Which scripted islands have a tyrannosaurus of the plain that crosses (bigShown.test.ts), and which a stile (hutsAndStiles.test.ts): node .audit/find.ts big|stile SEEDS
import type { BreachAct } from '../src/contract/game.ts'
import { newArea } from '../src/core/areas/site.ts'
import { playIsle } from '../src/core/areas/play.ts'
import { areaOf } from '../src/core/areas/state.ts'
import { landingZoo } from '../src/core/areas/zoo.ts'
import { feltWayOf } from '../src/core/breach/felt.ts'
import { TICK_HZ } from '../src/core/data/scale.ts'
import { tickOf } from '../src/core/ids.ts'
import { startJourney } from '../src/core/journey/areas.ts'
import { layLeg, legAfter, stepInto } from '../src/core/journey/legs.ts'

const [what, seeds] = process.argv.slice(2) as [string, string], [a, b] = seeds.split('-').map(Number) as [number, number]
for (let seed = a; seed <= b; seed++) {
  if (what === 'stile') {
    const { isle } = playIsle(seed, landingZoo(seed), 'sensible', 12), j = startJourney(isle)
    const n = j.areas.flatMap((area, k) => { const at = { ...j, seen: j.areas.slice(0, k + 1), done: j.areas.slice(0, k), leg: { kind: 'area', area } } as typeof j; return [layLeg(isle, at), layLeg(isle, legAfter(isle, { ...at, done: j.areas.slice(0, k + 1) }, 'road'))] }).reduce((m, l) => m + (l.level.stiles ?? []).length, 0)
    console.log(seed, 'stiles', n)
    continue
  }
  let isle = playIsle(seed, landingZoo(seed), 'sensible', 22, { breeds: 'none' }).isle
  for (const x of ['landing', 'safari', 'stables', 'high'] as const) if (areaOf(isle, x) === undefined) isle = { ...isle, areas: [...isle.areas, newArea(2, x, 0)] }
  const start = layLeg(isle, startJourney(isle)), j = { ...startJourney(isle), areas: ['landing', 'safari', 'stables', 'high'] as const }
  const out = [['landing', 'safari', 'stables', 'high'], ['landing', 'stables', 'safari', 'high']].map((areas) => {
    const x = { ...j, areas, seen: areas.slice(0, areas.indexOf('safari') + 1) } as unknown as typeof j, done = x.seen.slice(0, -1)
    const before = { ...start, journey: { ...x, areas: [...x.areas], seen: done, done }, breach: { ...start.breach, tick: tickOf(240 * TICK_HZ), armed: true, rounds: 6, opening: null, phase: 'crossing' as const } }
    const act = stepInto(before as BreachAct, layLeg(isle, { ...x, areas: [...x.areas], done, leg: { kind: 'area', area: 'safari' } })) as BreachAct
    return `${act.level.bigOne?.species ?? 'none'} ${feltWayOf(act.level, act.journey!)}`
  })
  console.log(seed, out.join(' | '))
}
