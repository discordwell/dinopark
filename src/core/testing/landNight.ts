/** The land world's night as the test door opens it (`?park=compact&attack=door&way=map&room=1&world=land`), for tests and tools; `flat` without the land. */
import type { BreachAct } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import { withWay } from '../breach/mapNight.ts'
import { withRoom } from '../breach/room.ts'
import { nightOf } from '../frontback/night.ts'
import { withLand } from '../land/lay.ts'
import { atTheDoor } from './cut.ts'
import { referencePark } from './referenceParks.ts'

export function flatNight(): BreachAct {
  const found = referencePark('compact')
  return withRoom(withWay(atTheDoor(nightOf(found.park, found.seed as Seed).act), 'map'))
}

export const landNight = (): BreachAct => withLand(flatNight())
