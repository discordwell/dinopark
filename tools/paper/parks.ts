// The parks the printed map is looked at and checked on: the three reference parks, and the scripted players' own at their cuts.
import type { ParkPaper } from '../../src/contract/paper.ts'
import type { Seed } from '../../src/contract/ids.ts'
import { nightOf } from '../../src/core/frontback/night.ts'
import type { FbPark } from '../../src/core/frontback/park.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
import { isReferencePark, parkAtTheCut, referencePark } from '../../src/core/testing/referenceParks.ts'

export function paperOf(park: FbPark, seed: number): ParkPaper {
  return withOneNight(atTheDoor(nightOf(park, seed as Seed).act), { built: park }).level.paper!
}

/** `compact`, `sprawling`, `exposed`; `careful-6` is that scripted player's park of seed 6 at its cut. */
export function paperNamed(name: string): ParkPaper {
  const player = /^(optimiser|careful)-(\d+)$/.exec(name)
  if (player) return paperOf(parkAtTheCut(Number(player[2]), player[1] as 'optimiser' | 'careful'), Number(player[2]))
  if (!isReferencePark(name)) throw new Error(`no reference park named ${name}`)
  const found = referencePark(name)
  return paperOf(found.park, found.seed)
}
