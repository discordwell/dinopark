/**
 * Unit `breach-core`. The breach act at 30 Hz (r61 to r94): the bunker and roll call, walking,
 * the rifle and flares, stations, relays, the detail as lives, reloads, the strongpoint and the
 * ending. The animals and the headline come from `stepAnimals` (unit `breach-animals`).
 */
import type { FirstPersonInput } from '../../contract/breach.ts'
import type { Advance, BreachAct } from '../../contract/game.ts'
import { todo } from '../todo.ts'

/** One tick. When the breach ends it moves to the ending act with `endingCard`. */
export function advanceBreach(act: BreachAct, input: FirstPersonInput): Advance {
  return todo('breach-core: advanceBreach')
}
