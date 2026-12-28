/** Where the night puts a pen's keepers' gate (zones.ts): never with what he built standing before it. His yards get their bodies long after the gates have their places, and one gate opened 1.2 m before a yard's wall: nobody came in by it, and who came up from below did not get away (island 71 on squares, 2026-12-28). */
import { expect, it } from 'vitest'
import type { DayHouse, PublicPark } from '../../contract/park.ts'
import type { ZoneHatch } from '../../contract/room.ts'
import { CELL_WORLD_METRES as M, SITE } from '../data/scale.ts'
import { atan2 } from '../geom/exactMath.ts'
import { signedDistance } from '../geom/shapes.ts'
import { add, distance, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { cutJourney, layingOf } from '../journey/legs.ts'
import { atTheDoor } from '../testing/cut.ts'
import { isleWith } from '../testing/isleWith.ts'
import { reachOf } from '../testing/landReach.ts'
import { withOneNight } from './oneNight.ts'

const SIDE = 2 * M
/** His yard with its back wall against the fence, the pen's gate in the middle of that side. */
const yardBefore = ({ gate }: ZoneHatch): DayHouse => {
  const out = scale(sub(gate.outside, gate.at), 1 / distance(gate.outside, gate.at)), at = add(gate.at, scale(out, SIDE / 2))
  return { key: 'yard:test', what: 'yard', at, facing: atan2(out.x, out.z), scale: 2, cells: [] }
}

it('has no yard of his before it: it goes to the next place round the fence', () => {
  const isle = isleWith((i) => cutJourney(i) !== null), cut = cutJourney(isle)!, how = layingOf(isle, cut.act.journey!), door = atTheDoor(cut.act), { park } = cut.act
  const lay = (p: PublicPark) => withOneNight({ ...door, park: p }, { built: cut.built, how }).level
  const hatches = (level: ReturnType<typeof lay>): ZoneHatch[] => (level.rooms ?? []).flatMap((r) => r.hatches).filter((h) => h.stall === undefined && h.fence === 'whole')
  const first = lay(park), pens = first.animals.flatMap((a) => a.cells.map((c): { pen: number; at: Vec2 } => ({ pen: a.pen, at: { x: ((c % SITE.width) + 0.5) * M, z: (Math.floor(c / SITE.width) + 0.5) * M } })))
  // One with room for a yard there: on the site, over no other pen, house or hut, and off the way he comes.
  const free = (y: DayHouse, pen: number): boolean => {
    const off = (p: Vec2, by: number): boolean => Math.max(Math.abs(p.x - y.at.x), Math.abs(p.z - y.at.z)) > SIDE / 2 + by
    return y.at.x > SIDE / 2 && y.at.z > SIDE / 2 && y.at.x < SITE.width * M - SIDE / 2 && y.at.z < SITE.height * M - SIDE / 2 && pens.every((q) => q.pen === pen || off(q.at, M / 2)) &&
      (park.laid?.houses ?? []).every((h) => off(h.at, SIDE / 2)) && (park.stands ?? []).every((s) => off({ x: (s.x + s.w / 2) * M, z: (s.y + s.d / 2) * M }, (Math.max(s.w, s.d) / 2) * M)) && first.stations.every((s) => off({ x: ((s.cell % SITE.width) + 0.5) * M, z: (Math.floor(s.cell / SITE.width) + 0.5) * M }, M / 2)) && off(first.way!.town.at, M)
  }
  const was = hatches(first).find((h) => free(yardBefore(h), h.pen))
  expect(was, 'a pen of this island with room for a yard before its gate').toBeDefined()
  const yard = yardBefore(was!), level = lay({ ...park, laid: { ...park.laid!, houses: [...park.laid!.houses, yard] } }), now = hatches(level).find((h) => h.pen === was!.pen)!
  expect(level.geometry.colliders.some((c) => c.id.startsWith('yard:drawn')), 'the yard stands').toBe(true)
  const barred = level.geometry.colliders.filter((c) => c.blocksMove && !/^(fence|gate|wicket|hatch|edge|run)/.test(c.id) && signedDistance(c.shape, now.gate.outside).distance < 0.35).map((c) => c.id)
  expect(barred, 'before the gate').toEqual([])
  expect(reachOf(level).reaches(now.gate.outside, 1), 'the gate is come to').toBe(true)
}, 180_000)
