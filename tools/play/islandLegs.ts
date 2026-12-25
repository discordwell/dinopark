/** Every leg of the night across one scripted island, in his own order (R339): each area as he comes to it and the road out of it. As finish.ts lays them: its age goes by its number. */
import type { BreachAct } from '../../src/contract/game.ts'
import type { Journey } from '../../src/contract/journey.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import type { IslePlayer } from '../../src/core/areas/players.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { goalsOf } from '../../src/core/journey/areas.ts'
import { cutJourney, layLeg, legAfter } from '../../src/core/journey/legs.ts'

export function* legsOfIsland(seed: number, player: IslePlayer = 'sensible'): Generator<readonly [leg: string, lay: () => BreachAct]> {
  const isle = playIsle(seed, landingZoo(seed), player, [9, 24, 16][seed % 3]!, { desk: 'good' }).isle
  let j = cutJourney(isle)?.act.journey
  while (j !== undefined) {
    const at: Journey = j, area = at.seen.at(-1)!
    yield [area, () => layLeg(isle, at)]
    const road: Journey = legAfter(isle, { ...at, done: [...at.done, area] }, 'road'), [to] = goalsOf(road)
    yield [`road from ${area}`, () => layLeg(isle, road)]
    j = to === undefined || to === 'town' ? undefined : legAfter(isle, road, to)
  }
}
