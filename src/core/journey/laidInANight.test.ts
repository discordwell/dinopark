/**
 * The roll call of one night as the game lays it: what the laying itself must bring is there, each on the leg it belongs to. His men were in no night for six days and every test was green, for the tests put them in by hand
 * (2026-12-27 to 2027-01-02), and so do others with what is asked here: the pipe in a hall, what nobody asks of him, whom he is fond of, the bag of treats, the count of his cars.
 */
import { expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import type { Journey } from '../../contract/journey.ts'
import { kindOf } from '../data/areas.ts'
import { FELT } from '../data/felt.ts'
import { inOrder } from '../areas/state.ts'
import { isleWith } from '../testing/isleWith.ts'
import { goalsOf, startJourney } from './areas.ts'
import { layLeg, legAfter } from './legs.ts'

it('brings each thing of a night to its leg, on an island as it is built by day, and nothing of it by hand', () => {
  const isle = isleWith((i) => inOrder(i).length >= 5 && ['stables', 'woods'].every((k) => i.areas.some((a) => kindOf(a.id) === k)), 18, 1271, { keepers: 'tunnel' }), legs: BreachAct[] = []
  // He takes the first arm of every road.
  for (let j: Journey | undefined = startJourney(isle); j !== undefined;) {
    legs.push(layLeg(isle, j))
    const on: Journey = legAfter(isle, { ...j, done: [...j.done, j.seen.at(-1)!] }, 'road'), [to] = goalsOf(on)
    legs.push(layLeg(isle, on))
    j = to === undefined || to === 'town' ? undefined : legAfter(isle, on, to)
  }
  const zones = legs.filter((a) => a.level.road === undefined), roads = legs.filter((a) => a.level.road !== undefined), name = (a: BreachAct): string => (a.journey!.leg.kind === 'area' ? a.journey!.leg.area : 'road'), kind = (a: BreachAct): string => kindOf(a.journey!.seen.at(-1)!)
  const without = (of: readonly BreachAct[], has: (a: BreachAct) => boolean): string[] => of.filter((a) => !has(a)).map(name)
  // In the zones.
  expect(zones[0]!.level.unasked?.what, 'the sling behind the glass of the first hall').toBe('sling')
  expect(without(zones.slice(1), (a) => a.level.hallPipe !== undefined), 'a pipe somebody knocks on, in every later hall').toEqual([])
  expect(without(zones, (a) => (a.level.kept?.length ?? 0) > 0 && a.level.called !== undefined), 'whom of his men each animal has').toEqual([])
  expect(zones.some((a) => (a.level.loved?.length ?? 0) > 0), 'somebody he is fond of').toBe(true)
  expect(without(zones.filter((a) => kind(a) === 'stables'), (a) => a.level.loose?.some((l) => l.what === 'treats') === true), 'the bag of treats in the stables').toEqual([])
  expect(zones.find((a) => kind(a) === 'woods')!.level.unasked?.what, 'the chick in the great tree').toBe('hollow')
  expect(zones.some((a) => (a.level.stiles?.length ?? 0) > 0), 'a stile over a fence on the way to a gate').toBe(true)
  expect(zones.at(-1)!.level.tide, 'what they leave behind in the last zone').toBeDefined()
  // Where an area by road has one for its largest that is shown (goesBy.ts).
  const shown = zones.some((a) => a.level.byRoad === true && (FELT.goesBy as readonly (string | undefined)[]).includes(a.level.bigOne?.species))
  expect(zones.filter((a) => a.level.goesBy === true).length, 'the large one that goes by, once').toBe(shown ? 1 : 0)
  expect(without(zones, (a) => (a.level.prowl?.rounds.length ?? 0) > 0), 'pairs on their rounds').toEqual([])
  // On the roads.
  expect(without(roads, (a) => a.level.road!.spec.cars !== undefined && a.level.road!.spec.came !== undefined && (a.level.road!.spec.pairs?.length ?? 0) > 0), 'what a road knows of the night so far').toEqual([])
  expect(roads.filter((a) => (a.level.road!.jeeps?.length ?? 0) === 0).length, 'roads without a jeep').toBeLessThanOrEqual(1)
  expect(without(roads, (a) => (a.level.road!.field?.things.length ?? 0) > 0), 'what stands in the open land').toEqual([])
  expect(roads.some((a) => (a.level.road!.shut?.length ?? 0) > 0), 'an entrance he goes by').toBe(true)
  expect(roads.some((a) => a.level.unasked?.what === 'crate'), 'the crate by the road').toBe(true)
  expect(roads.at(-1)!.level.road!.town, 'the town').toBeDefined()
  expect(roads.at(-1)!.level.tide, 'their trails to the town').toBeDefined()
  expect(legs.some((a) => (a.level.finds?.length ?? 0) > 0) && legs.some((a) => a.level.passing !== undefined), 'what lies about, and what goes by').toBe(true)
}, 240_000)
