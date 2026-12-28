/** An island with a second stables and three zoos beside the landing and the first stables, each with a place of its own, built up by a scripted player (R449, "Kind apart from place"). */
import { landIsle } from '../areas/acts.ts'
import { playOn } from '../areas/play.ts'
import { startIsle } from '../areas/run.ts'
import { newArea } from '../areas/site.ts'
import type { Isle } from '../areas/state.ts'
import { landingZoo } from '../areas/zoo.ts'
import type { HeartId } from '../data/areas.ts'

export const MANY: readonly HeartId[] = ['stables', 'stables2@0,7', 'high2@3,7', 'woods3@6,7', 'townroad4@9,7']

export function manyOfAKind(seed: number, days: number): Isle {
  const isle = landIsle(seed, landingZoo(seed))
  return playOn(startIsle({ ...isle, cashM: 400, areas: [...isle.areas, ...MANY.map((id) => newArea(seed, id, 0))] }), 'sensible', days, { desk: 'good' }).isle
}
