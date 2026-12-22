// Agent playtesters step-52 and step-53, 2026-12-21, on parks with no tyrannosaur: "I read 'Tyrannosaurus' on a board by a
// torn fence", "I waited for it all night." The night stood every exhibit's board with no variant, which the art prints as
// its default, the tyrannosaur (src/assets/looks/brochure/lettering.ts).
import { expect, it } from 'vitest'
import type { Seed } from '../../contract/ids.ts'
import { SPECIES_IDS } from '../data/species.ts'
import { nightOf } from '../frontback/night.ts'
import { REFERENCE_PARK_NAMES, referencePark } from '../testing/referenceParks.ts'
import { breachScenery } from './firstPersonView.ts'

it.each(REFERENCE_PARK_NAMES)("%s: each exhibit's board names the animal whose pen it stands at", (name) => {
  const { seed, park } = referencePark(name)
  const { act } = nightOf(park, seed as Seed)
  const boards = breachScenery(act.level, act.park, act.risk).entities.filter((e) => e.asset === 'prop.sign.exhibit')
  expect(boards.length).toBeGreaterThan(3)
  for (const board of boards) {
    const view = act.park.views.find((v) => `view:${v.id}:sign` === board.key)!
    expect(SPECIES_IDS[(board.variant ?? 0) - 1], board.key).toBe(act.park.pens.find((p) => p.id === view.pen)!.species)
  }
})
