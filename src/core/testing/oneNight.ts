/** The one night on a test park as the test door makes it (`&way=map&night=one`), for tests and tools; and one tick of it. */
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { withOneNight } from '../breach/oneNight.ts'
import { nightOf } from '../frontback/night.ts'
import { atTheDoor } from './cut.ts'
import { referencePark, type ReferenceParkName } from './referenceParks.ts'

export function oneNight(name: ReferenceParkName, seed?: number): BreachAct {
  const found = referencePark(name)
  return withOneNight(atTheDoor(nightOf(found.park, (seed ?? found.seed) as Seed).act))
}

/** One tick of a night that goes on. */
export function stepNight(act: BreachAct, input: FirstPersonInput = IDLE_INPUT): { readonly act: BreachAct; readonly events: readonly GameEvent[] } {
  const r = advanceBreach(act, input)
  if (!r.ok || r.state.act !== 'breach') throw new Error('the night ended')
  return { act: r.state, events: r.events }
}
