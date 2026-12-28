/**
 * 527, 2026-12-27: a pen's keepers' gate is chosen before the houses of an area's heart are stood, and one opened into the crates at the end of the hatchery's house of nests: island 1088, from its eighth day on.
 * The same day, of the high land: the house over its hall's shaft, four walls of bars with no gate, stood where a pen's gate opened, and nobody came to that pen's hatch or away from it (island 1020).
 */
import { expect, it } from 'vitest'
import type { Journey } from '../../contract/journey.ts'
import { playIsle } from '../areas/play.ts'
import { landingZoo } from '../areas/zoo.ts'
import type { HeartId } from '../data/areas.ts'
import { PLAYER } from '../data/breach.ts'
import { HEIGHTS } from '../data/ground.ts'
import { collidersIn } from '../geom/colliders.ts'
import { signedDistance } from '../geom/shapes.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { groundAt, inTheWay, worldOf } from '../ground/world.ts'
import { startJourney } from '../journey/areas.ts'
import { layLeg } from '../journey/legs.ts'
import { shutOff } from './wayThrough.ts'

it.each<[number, number, readonly HeartId[]]>([[1088, 8, ['stables', 'aviary', 'hatchery']], [1020, 22, ['high']]])('island %i, day %i: nothing is stood where one goes in or out by a keepers’ gate, and one comes to each and to its hatch', (seed, days, ids) => {
  const isle = playIsle(seed, landingZoo(seed), 'sensible', days, { desk: 'good' }).isle, first = startJourney(isle).areas[0]!
  for (const id of ids) {
    const j: Journey = { ...startJourney(isle), areas: [first, id], seen: [first, id], done: [first], leg: { kind: 'area', area: id } }, { level } = layLeg(isle, j)
    const by = (p: Vec2): string[] => collidersIn(worldOf(level).set, { min: { x: p.x - 1, z: p.z - 1 }, max: { x: p.x + 1, z: p.z + 1 } }, (c) => /^(built|line):/.test(c.id) && c.blocksMove && inTheWay(c, groundAt(level, p), HEIGHTS.you.stand)).filter((c) => signedDistance(c.shape, p).distance < PLAYER.radius + 0.1).map((c) => c.id)
    const gates = level.rooms!.flatMap((r) => r.hatches).filter((h) => h.fence === 'whole')
    expect(gates.length, id).toBeGreaterThan(0)
    expect(gates.flatMap((h) => [...by(h.gate.outside), ...by(h.gate.inside)].map((what) => `${id}, pen ${h.pen}: ${what}`))).toEqual([])
    expect(shutOff(level).lost.map((g) => g.name).filter((n) => /^(gate|hatch) /.test(n)), id).toEqual([])
  }
}, 180_000)
