/**
 * The test door's three reference parks as the night's tools take them: each scripted player's park
 * in the new rules (src/core/testing/referenceParks.ts) written as the old core's build act, so
 * `cutAt` cuts it to the night exactly as the page's cut does (`nightOf`). Built at load from the
 * rules of the same build; no copy of one is kept anywhere.
 */
import type { BuildAct } from '../../src/contract/game.ts'
import type { Seed } from '../../src/contract/ids.ts'
import { parkStateOf } from '../../src/core/frontback/night.ts'
import { newRisk } from '../../src/core/park/newPark.ts'
import { REFERENCE_PARKS, referencePark, type ReferenceParkName } from '../../src/core/testing/referenceParks.ts'

/** The reference park as a build act: `cutAt(buildReferencePark(name))` is its night. */
export function buildReferencePark(name: ReferenceParkName): BuildAct {
  const { seed, park } = referencePark(name)
  return { version: 1, act: 'build', seed: seed as Seed, park: parkStateOf(park), risk: newRisk(), round: 'seriesA' }
}

export { REFERENCE_PARKS }
