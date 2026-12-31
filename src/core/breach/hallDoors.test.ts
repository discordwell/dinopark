/**
 * Where the door beside a hall stands that lies by its house or under its cable: he comes to it on foot from inside the zone's gate, and gets back there from it. Three stood where nobody can use them (2026-12-31): the stables' ten metres
 * outside the zone's own gate (island 1097) and in an animal's pen (1096), the high land's past the edge of the site (54). The count over many islands is tools/play/hallDoors.ts.
 */
import { expect, it } from 'vitest'
import type { BreachLevel } from '../../contract/level.ts'
import type { IslePlayer } from '../areas/players.ts'
import { playIsle } from '../areas/play.ts'
import { landingZoo } from '../areas/zoo.ts'
import { kindOf } from '../data/areas.ts'
import { add, forward, scale, type Vec2 } from '../geom/vec2.ts'
import { netOf, nodeNear } from '../ground/ways.ts'
import { cellOfWorld } from '../ids.ts'
import { nightGoesTo } from '../journey/areas.ts'
import { firstWith, legTo } from '../testing/isleWith.ts'
import { townSide } from './townWall.ts'
import { onGround, shutOff, walksOf } from './wayThrough.ts'

/** From a hall's wall to where one stands before a door beside it, metres. */
const BESIDE = 11.2
const offSite = (level: BreachLevel, p: Vec2): boolean => cellOfWorld(p, level.cellWorldMetres) === null
const inAPen = (level: BreachLevel, p: Vec2): boolean => level.animals.some((a) => a.cells.includes(cellOfWorld(p, level.cellWorldMetres)!))

it.each<[string, (level: BreachLevel, p: Vec2) => boolean, 'stables' | 'high', number, IslePlayer, number]>([
  ['beyond the zone’s own gate', townSide, 'stables', 1097, 'squares', 20],
  ['in an animal’s pen', inAPen, 'stables', 1096, 'sensible', 18],
  ['past the edge of the site', offSite, 'high', 54, 'zoos', 22],
])('a hall with a side %s has no door there', (_, bad, kind, from, player, days) => {
  const { level } = firstWith(from, (n) => {
    const { isle } = playIsle(n, landingZoo(n), player, days, { desk: 'good', keepers: 'back' })
    return isle.areas.filter((a) => kindOf(a.id) === kind && nightGoesTo(a)).map((a) => legTo(isle, a.id)).find(({ level: l }) => {
      const hall = l.rooms?.[0]
      return hall?.hall === kind && [0, 1, 2, 3].some((k) => bad(l, add(hall.room.at, scale(forward((k * Math.PI) / 2), Math.max(hall.room.half.x, hall.room.half.z) + BESIDE))))
    }) ?? null
  }), { ways } = level.rooms![0]!
  expect(ways.length).toBeGreaterThan(0)
  expect(shutOff(level).lost.filter((g) => g.name === 'the door of a hall')).toEqual([])
  for (const { id, door } of ways) {
    const n = nodeNear(netOf(level), 'person', onGround(level, door.before), 1.5)
    expect([offSite(level, door.before), inAPen(level, door.before), n === -1 ? 0 : walksOf(level).home[n]], `the door of way ${id}: off the site, in a pen, leads back`).toEqual([false, false, 1])
  }
}, 600_000)
