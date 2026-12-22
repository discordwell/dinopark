/**
 * Round fifteen, step 6 (R150, the owner: "that painted dinosaur should show up a lot"; core's LevelAnimal.coat): the coat an
 * animal was painted by day reaches the night's picture, for the actor of its pen wherever it is, so it wears it.
 */
import { expect, it } from 'vitest'
import { withWay } from '../breach/mapNight.ts'
import { nightOf } from '../frontback/night.ts'
import { seedOf } from '../ids.ts'
import { REFERENCE_ATTENTION } from '../data/frontBack.ts'
import { REFERENCE_PARK_NAMES, referencePark } from '../testing/referenceParks.ts'
import { breachView } from './firstPersonView.ts'

it.each(REFERENCE_PARK_NAMES)('names the painted animal of %s in the night\'s coats, and no other', (name) => {
  const { seed, park } = referencePark(name)
  const act = nightOf(park, seedOf(seed)).act
  const painted = act.level.animals.find((a) => a.coat !== undefined)!
  const coats = breachView(act, []).coats ?? {}
  // Held or loose in its pen, its own actor; a loose pack hunter's pen became packs (r78), the first out of it the one painted.
  const fromPen = (a: (typeof act.breach.actors)[number]) => a.pack !== null && act.level.packs.find((p) => p.id === a.pack)?.cause
  const actor = act.breach.actors.find((a) => a.pen === painted.pen) ?? act.breach.actors.find((a) => { const c = fromPen(a); return c && c.kind === 'fence' && c.pen === painted.pen })
  const key = actor === undefined ? 'headline' : `actor:${actor.id}`
  expect(coats).toEqual({ [key]: REFERENCE_ATTENTION[name].coat })
})

// R221 (2026-12-22): on the map's night the painted triceratops of sprawling is the big one, and the animal the opening shows.
it("the map's night's big one wears the coat it was painted, in the opening too", () => {
  const { seed, park } = referencePark('sprawling')
  const act = withWay(nightOf(park, seedOf(seed)).act, 'map')
  expect(act.level.animals.find((a) => a.pen === act.level.bigOne!.pen)!.coat).toBe(REFERENCE_ATTENTION.sprawling.coat)
  expect(breachView(act, []).coats).toEqual({ headline: REFERENCE_ATTENTION.sprawling.coat, 'opening:large': REFERENCE_ATTENTION.sprawling.coat })
})
