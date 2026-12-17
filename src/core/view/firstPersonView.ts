/**
 * Unit `fp-view`. The first-person view models: the breach and the first half's pen walks. The
 * still scenery is built once per level; the frame view carries what moves.
 */
import type { BreachAct, GameEvent, PenWalk } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { ParkState } from '../../contract/park.ts'
import type { FirstPersonView, SceneryView } from '../../contract/view.ts'
import { todo } from '../todo.ts'

/** Ground tiles by cell kind, fences of held pens, buildings, stations, trees in forest cells, the walk's rails. */
export function breachScenery(level: BreachLevel, park: ParkState): SceneryView {
  return todo('fp-view: breachScenery')
}

/** Camera at the player's eye, actors with clips, members with you, relays and lamps, flares, the HUD and roll call. */
export function breachView(act: BreachAct, events: readonly GameEvent[]): FirstPersonView {
  return todo('fp-view: breachView')
}

/** The pen and its surroundings in daylight, for the demo walk, an inspection or the test ride. */
export function penWalkScenery(park: ParkState, walk: PenWalk): SceneryView {
  return todo('fp-view: penWalkScenery')
}

/** The warning caption (r5, r44), the animal, the markers found, the prompt at the gate. */
export function penWalkView(park: ParkState, walk: PenWalk, events: readonly GameEvent[]): FirstPersonView {
  return todo('fp-view: penWalkView')
}
