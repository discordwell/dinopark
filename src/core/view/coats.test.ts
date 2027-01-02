/**
 * Round fifteen, step 6 (R150, the owner: a painted animal is met often by night; core's LevelAnimal.coat): the coat an
 * animal was painted by day reaches the night's picture, for the actor of its pen wherever it is, so it wears it.
 */
import { expect, it } from 'vitest'
import { withOneNight } from '../breach/oneNight.ts'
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

// R221 (2026-12-22), and the opening of 2026-12-27, in which it went bare till 2027-01-02: the painted triceratops of sprawling is the big one, and the one at the shutters.
it("the night's big one wears the coat it was painted, in the opening too, and so does the one that eats the man outside", () => {
  const { seed, park } = referencePark('sprawling')
  const act = withOneNight(nightOf(park, seedOf(seed)).act), coat = REFERENCE_ATTENTION.sprawling.coat, { eater } = act.level.opening.out!
  expect(act.level.animals.find((a) => a.pen === act.level.bigOne!.pen)!.coat).toBe(coat)
  const all = { ...act, level: { ...act.level, animals: act.level.animals.map((a) => (a.pen === eater.pen ? { ...a, coat: 'moss' } : a)) } }, coats = breachView(all, []).coats!
  const its = eater.pen === act.level.bigOne!.pen ? 'moss' : coat
  expect([coats.headline, coats['opening:breaker'], coats['opening:raptor'], coats['opening:eater']]).toEqual([its, its, its, 'moss'])
})
