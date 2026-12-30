/** A leg begun before 2026-12-29 is laid as it was: some squares of his ways lacking (convert/convert.test.ts), a court before its gate (land/lanes.test.ts), two gates of a road in one another; and he goes on in it to the bit. The next leg is of today's. */
import { expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import type { Journey, RoadSpec } from '../../contract/journey.ts'
import { playIsle } from '../areas/play.ts'
import { landingZoo } from '../areas/zoo.ts'
import { TICK_HZ } from '../data/scale.ts'
import { roadFrom, startJourney } from '../journey/areas.ts'
import { layLeg, legAfter } from '../journey/legs.ts'
import { firstWith } from '../testing/isleWith.ts'
import { stepNight } from '../testing/oneNight.ts'
import { encodeNight, journeyIn, openNight } from './nightKeep.ts'

const seconds = (from: BreachAct, n: number): BreachAct => { let a = from; for (let i = 0; i < n * TICK_HZ; i++) a = stepNight(a).act; return a }
const paved = (act: BreachAct): boolean => act.level.land!.ways.some((w) => w.rest === true)
// With 0.8 times the money two squares of his ways in his zone on island 4 lay nowhere by night: the first island where that is so of a zone.
const { isle, there, zone } = firstWith(4, (seed) => {
  const zoo = landingZoo(seed), { isle } = playIsle(seed, { ...zoo, cashM: zoo.cashM * 0.8 }, 'sensible', 14, { desk: 'good' }), begun = startJourney(isle)
  for (const zone of begun.areas.filter((a) => a !== 'landing')) { const there: Journey = { ...begun, seen: ['landing', zone], done: ['landing'], leg: { kind: 'area', area: zone } }; if (paved(layLeg(isle, there))) return { isle, there, zone } }
  return null
})
/** What a night of the writing before this one was kept as: the same, without the mark that it has none yet. */
const asWritten = (act: BreachAct, writing: number): string => { const file = JSON.parse(encodeNight(act, 0)) as { night: number; journey: Journey }, { laidBy: _, ...leg } = file.journey.leg as Extract<Journey['leg'], { kind: 'area' }>; return JSON.stringify({ ...file, night: writing, journey: { ...file.journey, leg } }) }

it('a zone he was in as the version changed has the ground it had, and he goes on in it to the bit', () => {
  const was = layLeg(isle, { ...there, leg: { kind: 'area', area: zone, laidBy: 2 } }), now = layLeg(isle, there)
  expect([paved(was), paved(now)]).toEqual([false, true])
  const left = seconds({ ...was, breach: { ...was.breach, opening: null, phase: 'crossing', armed: true } }, 3), text = asWritten(left, 2), j = journeyIn(text, isle)!
  expect(j.leg).toEqual({ kind: 'area', area: zone, laidBy: 2 })
  const back = openNight(text, layLeg(isle, j))!
  expect(back.ground).toBe(was.ground)
  expect(back.breach).toStrictEqual(left.breach)
  expect(seconds(back, 5).breach).toStrictEqual(seconds(left, 5).breach)
  // Kept again by this version it keeps its mark; and the road out of it has none.
  expect(journeyIn(encodeNight(back, 0), isle)!.leg).toEqual(j.leg)
  expect((legAfter(isle, { ...j, done: ['landing', zone] }, 'road').leg as { road: RoadSpec }).road.laidBy).toBeUndefined()
}, 240_000)

it('one of this version is of this version’s ground; and a road he was on is marked, and by that alone no other road', () => {
  expect(journeyIn(asWritten(layLeg(isle, there), 5), isle)!.leg).toEqual(there.leg)
  // One of 3 or of 4 has its walks as they were searched for, and all else as this one has it.
  const third = layLeg(isle, { ...there, leg: { kind: 'area', area: zone, laidBy: 3 } })
  for (const writing of [3, 4]) expect(journeyIn(asWritten(third, writing), isle)!.leg).toEqual({ kind: 'area', area: zone, laidBy: 3 })
  expect([paved(third), third.ground === layLeg(isle, there).ground]).toEqual([true, false])
  const on: Journey = { ...there, done: ['landing', zone] }, road = roadFrom(isle, on), leg = layLeg(isle, { ...on, leg: { kind: 'road', road } }), j = journeyIn(asWritten(leg, 2), isle)!
  expect(j.leg).toEqual({ kind: 'road', road: { ...JSON.parse(JSON.stringify(road)), laidBy: 2 } })
  const back = layLeg(isle, j)
  expect(back.level.road!.spec).toEqual(road)
  expect(back.ground).toBe(leg.ground)
  // One that 305 or 306 left him on is marked as its own; one that either had from a version before keeps the mark of that; and one of this version has none.
  const marked = (act: BreachAct, writing: number): RoadSpec['laidBy'] => { const file = JSON.parse(encodeNight(act, 0)) as object; return (journeyIn(JSON.stringify({ ...file, night: writing }), isle)!.leg as { road: RoadSpec }).road.laidBy }
  expect([marked(leg, 3), marked({ ...leg, journey: j }, 3), marked(leg, 4), marked({ ...leg, journey: j }, 4), marked(leg, 5)]).toEqual([3, 2, 4, 2, undefined])
}, 240_000)