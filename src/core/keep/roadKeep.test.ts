/** R386: a night left out on the open land beside a road, as far-7's was when it was cut off, opens on the land as it ends now, and he is not behind its rock. */
import { expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import type { RoadSpec } from '../../contract/journey.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { isReached, PERSON, reached } from '../ground/ways.ts'
import { ROAD_GROUND } from '../journey/roadLies.ts'
import { offLine, pointAlong } from '../journey/roadLine.ts'
import { roadNight } from '../journey/road.ts'
import { oneNight } from '../testing/oneNight.ts'
import { AT, ZONES } from '../testing/zonesThere.ts'
import { encodeNight, openNight } from './nightKeep.ts'

it('whoever left his night two hundred metres off the road stands on it again; whoever left it by the road stands where he stood', () => {
  const laid = roadNight({ seed: 34, zones: ZONES, from: AT.stables, to: [AT.high, AT.hatchery], late: 1, bad: [1, 1], hunters: ['velociraptor'], wild: 'triceratops', strays: [] } satisfies RoadSpec, oneNight('compact')), { level } = laid, lines = level.road!.lines
  const off = (p: Vec2): number => Math.min(...lines.map((l) => offLine(l, p).d)), { min, max } = ROAD_GROUND
  const left = (at: Vec2): BreachAct => ({ ...laid, ground: 'as it was', breach: { ...laid.breach, tick: 9000 as typeof laid.breach.tick, player: { ...laid.breach.player, at, feet: groundAt(level, at), underground: null, inside: null } } })
  const start = pointAlong(lines[0]!, 14).at, land = reached(level, PERSON, { ...start, y: groundAt(level, start) }), stands = (p: Vec2): boolean => isReached(level, land, { ...p, y: groundAt(level, p) }, 1)
  // The farthest corner of the ground from every road, where far-7 might have stood.
  const far = Array.from({ length: 400 }, (_, i): Vec2 => ({ x: min.x + 20 + ((i % 20) / 19) * (max.x - min.x - 40), z: min.z + 20 + (Math.floor(i / 20) / 19) * (max.z - min.z - 40) })).reduce((a, b) => (off(b) > off(a) ? b : a))
  expect(off(far)).toBeGreaterThan(120)
  expect(stands(far)).toBe(false)
  const back = openNight(encodeNight(left(far), 0), laid)!.breach.player.at
  expect(stands(back)).toBe(true)
  expect(off(back)).toBeLessThan(2)
  expect(distance(back, far)).toBeLessThan(off(far) + 3)
  const by = pointAlong(lines[0]!, 120), at = { x: by.at.x - by.along.z * 2, z: by.at.z + by.along.x * 2 }
  expect(distance(openNight(encodeNight(left(at), 0), laid)!.breach.player.at, at)).toBeLessThan(1)
}, 60_000)
