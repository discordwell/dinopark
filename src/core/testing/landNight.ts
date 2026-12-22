/** The nights the land is laid on, as the test door opens them (`&attack=door&way=map&room=1&world=land`), for tests and tools; `flatNight` without the land. */
import type { BreachAct } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import { withWay } from '../breach/mapNight.ts'
import { withRoom } from '../breach/room.ts'
import { nightOf } from '../frontback/night.ts'
import { withLand } from '../land/lay.ts'
import { atTheDoor } from './cut.ts'
import { referencePark, type ReferenceParkName } from './referenceParks.ts'

export function flatNight(name: ReferenceParkName = 'compact'): BreachAct {
  const found = referencePark(name)
  return withRoom(withWay(atTheDoor(nightOf(found.park, found.seed as Seed).act), 'map'))
}

/** A test park's night on its land, or any night laid for the map (src/core/testing/wayParks.ts) on its own. */
export const landNightOf = (night: ReferenceParkName | BreachAct): BreachAct => withLand(typeof night === 'string' ? flatNight(night) : withRoom(night))
export const landNight = (): BreachAct => landNightOf('compact')
