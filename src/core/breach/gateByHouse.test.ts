/**
 * 527, 2026-12-27: a pen's keepers' gate is chosen before the houses of an area's heart are stood, and one opened into the crates at the end of the hatchery’s house of nests. On this island that pen
 * stands beside that house from its eighth day on.
 */
import { expect, it } from 'vitest'
import type { Journey } from '../../contract/journey.ts'
import { playIsle } from '../areas/play.ts'
import { landingZoo } from '../areas/zoo.ts'
import { PLAYER } from '../data/breach.ts'
import { HEIGHTS } from '../data/ground.ts'
import { collidersIn } from '../geom/colliders.ts'
import { signedDistance } from '../geom/shapes.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { groundAt, inTheWay, worldOf } from '../ground/world.ts'
import { startJourney } from '../journey/areas.ts'
import { layLeg } from '../journey/legs.ts'
import { shutOff } from './wayThrough.ts'

const isle = playIsle(1088, landingZoo(1088), 'sensible', 8, { desk: 'good' }).isle, first = startJourney(isle).areas[0]!

it.each(isle.areas.map((a) => a.id).filter((id) => id !== first))('%s: nothing of a house stands where one goes in or out by a keepers’ gate, and one comes to each', (id) => {
  const j: Journey = { ...startJourney(isle), areas: [first, id], seen: [first, id], done: [first], leg: { kind: 'area', area: id } }, { level } = layLeg(isle, j)
  const by = (p: Vec2): string[] => collidersIn(worldOf(level).set, { min: { x: p.x - 1, z: p.z - 1 }, max: { x: p.x + 1, z: p.z + 1 } }, (c) => c.id.startsWith('built:') && c.blocksMove && inTheWay(c, groundAt(level, p), HEIGHTS.you.stand)).filter((c) => signedDistance(c.shape, p).distance < PLAYER.radius).map((c) => c.id)
  const gates = level.rooms!.flatMap((r) => r.hatches).filter((h) => h.fence === 'whole')
  expect(gates.length).toBeGreaterThan(0)
  expect(gates.flatMap((h) => [...by(h.gate.outside), ...by(h.gate.inside)].map((what) => `pen ${h.pen}: ${what}`))).toEqual([])
  expect(shutOff(level).lost.map((g) => g.name).filter((n) => n.startsWith('gate'))).toEqual([])
}, 120_000)
