/**
 * What a night was left on when the version changed: a road is laid as it was and marked, and he goes on in it to the bit, and so is a zone that one of writing 5 or 6 was left in; an older one's is laid as every other is today, and he goes on in it on
 * that ground (nightKeep.ts `onOtherGround`).
 */
import { expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import type { Journey, RoadSpec } from '../../contract/journey.ts'
import { playIsle } from '../areas/play.ts'
import { landingZoo } from '../areas/zoo.ts'
import { roadFrom, startJourney } from '../journey/areas.ts'
import { layLeg } from '../journey/legs.ts'
import { encodeNight, journeyIn } from './nightKeep.ts'

const isle = playIsle(4, landingZoo(4), 'sensible', 14, { desk: 'good' }).isle, begun = startJourney(isle), zone = begun.areas.find((a) => a !== 'landing')!
const there: Journey = { ...begun, seen: ['landing', zone], done: ['landing'], leg: { kind: 'area', area: zone } }

it('a zone he was in is marked where writing 5 or 6 left him in it, and keeps that mark as long as he is there; of one before it has none', () => {
  const file = JSON.parse(encodeNight(layLeg(isle, there), 0)) as { journey: Journey }
  for (const night of [2, 3, 4, 5, 6, 7]) for (const mark of [undefined, 2, 3, 6]) {
    const kept = JSON.stringify({ ...file, night, journey: { ...file.journey, leg: { ...file.journey.leg, ...(mark === undefined ? {} : { laidBy: mark }) } } })
    expect(journeyIn(kept, isle)!.leg, `${night} ${mark}`).toEqual(night === 5 || night === 6 || (night === 7 && mark === 6) ? { ...there.leg, laidBy: 6 } : there.leg)
  }
}, 240_000)

it('a road he was on is marked, each as the version that left him on it, and goes where it went', () => {
  const on: Journey = { ...there, done: ['landing', zone] }, road = roadFrom(isle, on), leg = layLeg(isle, { ...on, leg: { kind: 'road', road } })
  // One of this version has none; one that a version left him on is marked as its own, and keeps the mark of an older one it was marked with.
  const marked = (act: BreachAct, writing: number): Journey => { const file = JSON.parse(encodeNight(act, 0)) as object; return journeyIn(JSON.stringify({ ...file, night: writing }), isle)! }
  const by = (act: BreachAct, writing: number): RoadSpec['laidBy'] => (marked(act, writing).leg as { road: RoadSpec }).road.laidBy, j = marked(leg, 2)
  expect(j.leg).toEqual({ kind: 'road', road: { ...JSON.parse(JSON.stringify(road)), laidBy: 2 } })
  expect([by(leg, 3), by({ ...leg, journey: j }, 3), by(leg, 4), by({ ...leg, journey: j }, 4), by(leg, 5), by(leg, 6), by(leg, 7)]).toEqual([3, 2, 4, 2, undefined, undefined, undefined])
  expect(layLeg(isle, j).level.road!.spec).toEqual(road)
}, 240_000)
