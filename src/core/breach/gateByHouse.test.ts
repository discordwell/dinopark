/**
 * 527, 2026-12-27: a pen's keepers' gate is chosen before the houses of an area's heart are stood, and one opened into the crates at the end of the hatchery's house of nests: island 1088, from its eighth day on.
 * The same day, of the high land: the house over its hall's shaft, four walls of bars with no gate, stood where a pen's gate opened, and nobody came to that pen's hatch or away from it (island 1020).
 */
import { onFoot } from './roomPlace.ts'
import { expect, it } from 'vitest'
import { playIsle } from '../areas/play.ts'
import type { IslePlayer } from '../areas/players.ts'
import { landingZoo } from '../areas/zoo.ts'
import { PLAYER } from '../data/breach.ts'
import { HEIGHTS } from '../data/ground.ts'
import { collidersIn } from '../geom/colliders.ts'
import { signedDistance } from '../geom/shapes.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { groundAt, inTheWay, worldOf } from '../ground/world.ts'
import { legTo, withKind } from '../testing/isleWith.ts'
import { shutOff } from './wayThrough.ts'

// Every zone of his that has a pen, beside the landing: on squares his pens stand closer about a zone's house than they did on the old whole areas, where the two were found. A zoo on high ground is bought where he has none.
// With less and with more money he builds otherwise: at 0.8 his safari has a pen, and with it the lodge's cold room is asked for (2026-12-29).
it.each<[number, number, IslePlayer, number]>([[1088, 12, 'sensible', 1], [1088, 12, 'sensible', 0.8], [1020, 22, 'sensible', 1], [16, 20, 'squares', 0.8], [35, 22, 'hasty', 1.3]])('island %i, month %i, %s with %f times the money: nothing is stood where one goes in or out by a keepers’ gate, and one comes to each and to its hatch', (seed, days, player, purse) => {
  const zoo = landingZoo(seed), { isle } = withKind(playIsle(seed, { ...zoo, cashM: zoo.cashM * purse }, player, days, { desk: 'good' }).isle, 'high', 3), ids = isle.areas.filter((a) => a.id !== 'landing' && a.site.pens.length > 0).map((a) => a.id)
  expect(ids.length).toBeGreaterThan(3)
  for (const id of ids) {
    const { level } = legTo(isle, id)
    const by = (p: Vec2, tall: number): string[] => collidersIn(worldOf(level).set, { min: { x: p.x - 1, z: p.z - 1 }, max: { x: p.x + 1, z: p.z + 1 } }, (c) => /^(built|line):/.test(c.id) && c.blocksMove && inTheWay(c, groundAt(level, p), tall)).filter((c) => signedDistance(c.shape, p).distance < PLAYER.radius + 0.1).map((c) => c.id)
    const gates = level.rooms!.flatMap((r) => r.pens).filter((h) => h.fence === 'whole')
    expect(gates.length, id).toBeGreaterThan(0)
    // A house's own stall is asked for one who crouches: the lodge's cold room is gone into on hands and knees, from under the house (data/houses/hearts/safari.ts). Measured standing it was told as shut on every safari (673).
    expect(gates.flatMap((h) => [onFoot(h).outside, h.gate.inside].flatMap((p) => by(p, h.stall === undefined ? HEIGHTS.you.stand : HEIGHTS.you.crouch)).map((what) => `${id}, pen ${h.pen}: ${what}`))).toEqual([])
    expect(shutOff(level).lost.map((g) => g.name).filter((n) => /^(gate|hatch) /.test(n)), id).toEqual([])
  }
}, 180_000)
