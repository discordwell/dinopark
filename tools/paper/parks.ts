// The parks the printed map is looked at and checked on: the three reference parks, and the scripted players' own at their cuts.
import type { ParkPaper, PaperHandId } from '../../src/contract/paper.ts'
import type { Seed } from '../../src/contract/ids.ts'
import { nightOf } from '../../src/core/frontback/night.ts'
import type { FbPark } from '../../src/core/frontback/park.ts'
import { withWay } from '../../src/core/breach/mapNight.ts'
import { withRoom } from '../../src/core/breach/room.ts'
import { withPaper } from '../../src/core/paper/survey.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
import { isReferencePark, parkAtTheCut, referencePark } from '../../src/core/testing/referenceParks.ts'

export function paperOf(park: FbPark, seed: number, hand: PaperHandId = 'a', room = false): ParkPaper {
  const night = withWay(atTheDoor(nightOf(park, seed as Seed).act), 'map')
  return withPaper(room ? withRoom(night) : night, hand, park).level.paper!
}

/** `compact`, or `compact+room` with the prototype's room and its hatches laid; `careful-6` is that scripted player's park of seed 6 at its cut. */
export function paperNamed(name: string, hand: PaperHandId = 'a'): ParkPaper {
  const [park, room] = name.split('+')
  const player = /^(optimiser|careful)-(\d+)$/.exec(park!)
  if (player) return paperOf(parkAtTheCut(Number(player[2]), player[1] as 'optimiser' | 'careful'), Number(player[2]), hand, room === 'room')
  if (!isReferencePark(park!)) throw new Error(`no reference park named ${park}`)
  const found = referencePark(park)
  return paperOf(found.park, found.seed, hand, room === 'room')
}
