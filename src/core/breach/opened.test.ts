/**
 * A night can be finished wherever it is laid (2026-12-23): every place it sends him to is walked to, and no ground is got on to and not off. Counted over 372 nights by
 * tools/play/finish.ts; here are the few that were worst, each shut in a way of its own.
 */
import { expect, test } from 'vitest'
import type { Seed } from '../../contract/ids.ts'
import { nightOf } from '../frontback/night.ts'
import { withoutRides } from '../frontback/rides.ts'
import { playRunning } from '../running/play.ts'
import { atTheDoor } from '../testing/cut.ts'
import { furnished } from '../testing/ownZoo.ts'
import { breachScenery } from '../view/firstPersonView.ts'
import { startOf } from '../../../tools/play/one-night.ts'
import { withOneNight } from './oneNight.ts'
import { shutOff } from './wayThrough.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { FbPark } from '../frontback/park.ts'

const told = (level: BreachLevel): string[] => {
  const s = shutOff(level)
  return [...s.lost, ...s.rides].map((g) => `${g.name} at ${g.at.x},${g.at.z}: ${g.through()}`).concat(s.held.map((h) => `${h.square} m² at ${h.at.x},${h.at.z}: ${h.through()}`))
}
const zoo = (who: 'follower' | 'optimiser', seed: number, how: (p: FbPark) => FbPark = (p) => p): BreachLevel => {
  const { park } = playRunning(seed as Seed, who, { days: who === 'follower' ? 16 : 14, leaves: true, lines: 'good', coasters: 'good' }).run
  return withOneNight(atTheDoor(nightOf(how(park), seed as Seed).act)).level
}

test('a deck’s bench in the mouth of a drain, and a pile that left a slot by a cut’s wall, are not there', () => {
  const { level, park, risk } = startOf('built', 2)!.act
  expect(told(level)).toEqual([])
  // Nor in the picture.
  expect(level.land!.gone!.length).toBeGreaterThan(0)
  const drawn = new Set(breachScenery(level, park, risk).entities.map((e) => e.key))
  expect(level.land!.gone!.filter((k) => drawn.has(k))).toEqual([])
  expect(told(startOf('sprawling', undefined)!.act.level)).toEqual([])
}, 120_000)

test('the dome of the room one wakes in does not lie on the town’s gate, and a pen with a wreck in its keepers’ court stands level', () => {
  expect(told(zoo('optimiser', 16, (p) => withoutRides({ ...p, decor: [] })))).toEqual([])
  const level = zoo('optimiser', 16)
  expect(told(level)).toEqual([])
  expect(level.land!.pits.some((p) => p.id === 'court:7')).toBe(false)
}, 240_000)

test('ground his own things shut in is left by a stretch of its wall that fell', () => {
  const level = zoo('follower', 26, furnished)
  expect(told(level)).toEqual([])
  expect(level.land!.ramps.some((r) => r.id.startsWith('opened:'))).toBe(true)
}, 240_000)

test('a slot between a tank and the wall holds a boulder', () => {
  expect(told(zoo('optimiser', 10, (p) => withoutRides({ ...p, decor: [] })))).toEqual([])
}, 240_000)
