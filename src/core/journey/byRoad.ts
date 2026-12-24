/**
 * An area he comes to by road (R339): his chair, the guard post before its tunnel and the airfield are the landing's, and an area's cut stands them
 * in every one, for the night of one level cannot do without. On the journey they are gone again before the ground is laid, and the night's door
 * is the area's gate on its road. Pure.
 */
import type { BreachLevel } from '../../contract/level.ts'
import type { PublicPark } from '../../contract/park.ts'
import { LEG_GATE } from '../data/journey.ts'
import { add, forward, scale, type Vec2 } from '../geom/vec2.ts'
import { cellOfWorld } from '../ids.ts'
import { buildingCells } from '../park/footprint.ts'

/** Where what an area or a road has not would stand: far off its ground, where nobody comes and nothing is drawn. */
export const NOWHERE: Vec2 = { x: -600, z: -600 }

const GONE = /^(bunker|strongpoint|opening|way:booth|way:wreck|way:sign:airfield)(:|$)/

export function byRoad<L extends BreachLevel>(level: L, park: PublicPark): L {
  const { way } = level
  if (way === undefined) return level
  const { gate } = way.town
  const open = new Set<number>([...buildingCells('bunker', park.bunker), ...buildingCells('strongpoint', park.strongpoint)])
  return {
    ...level, byRoad: true,
    door: cellOfWorld(add(gate.at, scale(forward(gate.yaw), LEG_GATE.inMetres)), level.cellWorldMetres) ?? level.door,
    grid: level.grid.map((k, c) => (open.has(c) ? 'open' : k)),
    opening: { ...level.opening, door: NOWHERE },
    way: {
      ...way, checkpoint: { desk: NOWHERE, facing: 0, back: null }, airfield: { ...way.airfield, at: NOWHERE, wrecks: [], radio: NOWHERE },
      named: way.named.filter((n) => n.kind !== 'checkpoint' && n.kind !== 'airfield'), signs: (way.signs ?? []).filter((s) => s.place !== 'airfield'),
    },
    geometry: { ...level.geometry, colliders: level.geometry.colliders.filter((c) => !GONE.test(c.id)), safeZones: level.geometry.safeZones.filter((z) => z.kind !== 'strongpoint') },
  }
}
