/**
 * Which scripted islands have what some test needs, for the seed it begins at: whatever changes the builder's rules changes what is built on them, and one who looks for a new seed by running the test
 * itself waits minutes for each.
 *
 *   node tools/areas/seeds.ts plain [first=1] [seeds=24]    whose large one crosses the plain (breach/animals/bigShown.test.ts)
 *   node tools/areas/seeds.ts line  [first=1] [seeds=24]    on whose high land a gondola fits (breach/chair.test.ts)
 *   node tools/areas/seeds.ts graze [first=1] [seeds=24]    the great grazers in whole pens at the landing (breach/letsBe.test.ts)
 */
import type { BreachAct } from '../../src/contract/game.ts'
import type { HeartId } from '../../src/core/data/areas.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { newArea } from '../../src/core/areas/site.ts'
import { areaOf, type Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { withHisLine } from './his-line.ts'

const leg = (isle: Isle, areas: readonly HeartId[], area: HeartId): BreachAct => {
  const j = startJourney(isle), seen = areas.slice(0, areas.indexOf(area) + 1)
  return layLeg(isle, { ...j, areas: [...areas], seen, done: seen.slice(0, -1), leg: { kind: 'area', area } }) as BreachAct
}
const withAreas = (isle: Isle, ids: readonly HeartId[]): Isle => ids.reduce((all, id) => (areaOf(all, id) ? all : { ...all, areas: [...all.areas, newArea(2, id, 0)] }), isle)

const ASKS: Readonly<Record<string, (seed: number) => string>> = {
  plain(seed) {
    const isle = withAreas(playIsle(seed, landingZoo(seed), 'sensible', 22, { breeds: 'none' }).isle, ['landing', 'safari', 'stables', 'high'])
    return leg(isle, ['landing', 'safari', 'stables', 'high'], 'safari').level.bigOne?.species ?? 'none'
  },
  line(seed) {
    const isle = withAreas(playIsle(seed, landingZoo(seed), 'sensible', 16, { desk: 'good' }).isle, ['high'])
    try { withHisLine(isle, 'high'); return 'fits' } catch { return 'no' }
  },
  graze(seed) {
    const isle = playIsle(seed, landingZoo(seed), 'sensible', 8, { desk: 'good' }).isle, first = startJourney(isle).areas[0]!, { level, breach } = leg(isle, [first], first)
    return level.rooms!.flatMap((r) => r.hatches.filter((h) => h.fence === 'whole')).flatMap((h) => breach.actors.filter((a) => a.pen === h.pen && ['diplodocus', 'stegosaurus', 'triceratops'].includes(a.kind)).map((a) => a.kind)).join(' ')
  },
}

const [what = '', first = '1', seeds = '24'] = process.argv.slice(2), ask = ASKS[what]
if (!ask) throw new Error(`one of ${Object.keys(ASKS).join(', ')}`)
for (let seed = Number(first); seed < Number(first) + Number(seeds); seed++) console.log(seed, ask(seed))
