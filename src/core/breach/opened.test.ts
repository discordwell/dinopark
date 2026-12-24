/**
 * A night can be finished wherever it is laid (2026-12-23): every place it sends him to is walked to, and no ground is got on to and not off. Counted over some 400 nights by
 * tools/play/finish.ts; here are those that were worst, each laid once.
 */
import { expect, test } from 'vitest'
import type { PenId, Seed } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { distance } from '../geom/vec2.ts'
import { nightOf } from '../frontback/night.ts'
import { withoutRides } from '../frontback/rides.ts'
import { playRunning } from '../running/play.ts'
import { atTheDoor } from '../testing/cut.ts'
import { builtWayPark } from '../testing/wayParks.ts'
import { breachScenery } from '../view/firstPersonView.ts'
import type { Collider } from '../geom/shapes.ts'
import { landOf } from '../land/lay.ts'
import { withOneNight } from './oneNight.ts'
import { NOTHING_OPENED, toOpen } from './opened.ts'
import { shutOff } from './wayThrough.ts'

const told = (level: BreachLevel): string[] => {
  const s = shutOff(level)
  return [...s.lost, ...s.rides].map((g) => `${g.name} at ${g.at.x},${g.at.z}: ${g.through()}`).concat(s.held.map((h) => `${h.square} m² at ${h.at.x},${h.at.z}: ${h.through()}`))
}

const drains = withOneNight(atTheDoor(builtWayPark(2)!.today))

test('no deck’s bench stands in the mouth of a drain, and what is opened is not drawn either', () => {
  const { level, park, risk } = drains
  expect(told(level)).toEqual([])
  const drawn = (l: BreachLevel): Set<string> => new Set(breachScenery(l, park, risk).entities.map((e) => e.key))
  const [bench] = [...drawn(level)].filter((k) => /^view:\d+:bench$/.test(k))
  expect(drawn({ ...level, land: { ...level.land!, gone: [bench!] } }).has(bench!)).toBe(false)
}, 120_000)

test('nothing of the walk stands round a deck’s bench', () => {
  // A kiosk did on one park, sunshades on three (2026-12-23).
  const { level, park, risk } = drains
  const benches = breachScenery(level, park, risk).entities.filter((e) => /^view:\d+:bench$/.test(e.key))
  expect(benches.length).toBeGreaterThan(3)
  for (const b of benches) for (const t of [...level.land!.things, ...level.land!.stands]) expect(distance(b.at, t.at), `${b.key} and ${t.id}`).toBeGreaterThan('radius' in t ? t.radius + 0.6 : 1.6)
})

test('a pen whose keepers’ road is shut by what is not taken away is not sunk', () => {
  // As the wreck of the airfield lay in the court of a pen (optimiser 16, careful 29).
  const road = drains.level.land!.ways.find((w) => w.id === 'road:0:28')!, [a, b] = [road.at[2]!, road.at[3]!]
  const wreck: Collider = { id: 'way:wreck:9', shape: { kind: 'circle', center: { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2 }, radius: 3 }, blocksMove: true, blocksSight: true }
  const level = { ...drains.level, geometry: { ...drains.level.geometry, colliders: [...drains.level.geometry.colliders, wreck] } }
  expect([...toOpen(level, drains.park, drains.risk, NOTHING_OPENED)!.raised]).toEqual([28])
  const sunk = (raised: readonly PenId[]): boolean => landOf(level, drains.park, raised)!.pits.some((p) => p.pen === 28 && p.y < 0)
  expect([sunk([]), sunk([28 as PenId])]).toEqual([true, false])
}, 120_000)

test('the dome of the room one wakes in does not lie on the town’s gate, and a slot between a tank and the wall has boxes in it', () => {
  const { park } = playRunning(10, 'optimiser', { days: 14, leaves: true, lines: 'good', coasters: 'good' }).run
  const { level } = withOneNight(atTheDoor(nightOf(withoutRides({ ...park, decor: [] }), 10 as Seed).act))
  expect(told(level)).toEqual([])
  expect(level.land!.stands.some((s) => s.id.startsWith('opened:fill:'))).toBe(true)
}, 120_000)
