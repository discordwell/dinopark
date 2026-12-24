/**
 * A night can be finished wherever it is laid (2026-12-23): every place it sends him to is walked to, and no ground is got on to and not off. Counted over some 400 nights by
 * tools/play/finish.ts; here are those that were worst, each laid once.
 */
import { expect, test } from 'vitest'
import type { Seed } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { nightOf } from '../frontback/night.ts'
import { withoutRides } from '../frontback/rides.ts'
import { playRunning } from '../running/play.ts'
import { atTheDoor } from '../testing/cut.ts'
import { builtWayPark } from '../testing/wayParks.ts'
import { breachScenery } from '../view/firstPersonView.ts'
import { withOneNight } from './oneNight.ts'
import { shutOff } from './wayThrough.ts'

const told = (level: BreachLevel): string[] => {
  const s = shutOff(level)
  return [...s.lost, ...s.rides].map((g) => `${g.name} at ${g.at.x},${g.at.z}: ${g.through()}`).concat(s.held.map((h) => `${h.square} m² at ${h.at.x},${h.at.z}: ${h.through()}`))
}

test('a deck’s bench in the mouth of a drain is neither there nor drawn', () => {
  const { level, park, risk } = withOneNight(atTheDoor(builtWayPark(2)!.today))
  expect(told(level)).toEqual([])
  expect(level.land!.gone!.length).toBeGreaterThan(0)
  const drawn = new Set(breachScenery(level, park, risk).entities.map((e) => e.key))
  expect(level.land!.gone!.filter((k) => drawn.has(k))).toEqual([])
}, 120_000)

test('a pen with a wreck in its keepers’ court stands level', () => {
  const { park } = playRunning(29, 'careful', { days: 11, leaves: true, lines: 'good', coasters: 'good' }).run
  const { level } = withOneNight(atTheDoor(nightOf(park, 29 as Seed).act))
  expect(told(level)).toEqual([])
  expect(level.land!.pits.some((p) => p.id === 'court:9')).toBe(false)
}, 120_000)

test('the dome of the room one wakes in does not lie on the town’s gate, and a slot between a tank and the wall has boxes in it', () => {
  const { park } = playRunning(10, 'optimiser', { days: 14, leaves: true, lines: 'good', coasters: 'good' }).run
  const { level } = withOneNight(atTheDoor(nightOf(withoutRides({ ...park, decor: [] }), 10 as Seed).act))
  expect(told(level)).toEqual([])
  expect(level.land!.stands.some((s) => s.id.startsWith('opened:fill:'))).toBe(true)
}, 120_000)
