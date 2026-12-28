/** Room for an animal to stand or lie on open ground: nothing that stands about it, no water, and no slope. */
import { assetSpec } from '../../contract/asset-names.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { ParkState, SpeciesId } from '../../contract/park.ts'
import { SITE } from '../data/scale.ts'
import { SPECIES } from '../data/species.ts'
import * as exact from '../geom/exactMath.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { lineReach } from '../ground/sight.ts'
import { groundAt } from '../ground/world.ts'

/** Metres about its middle that one of a kind takes. */
export const roundOf = (kind: SpeciesId): number => { const [, , long] = assetSpec(SPECIES[kind].asset).size; return Math.max(1.4, long * 0.45) }

export function roomFor(level: BreachLevel, park: Pick<ParkState, 'terrain'>, kind: SpeciesId, at: Vec2): boolean {
  const m = level.cellWorldMetres, r = roundOf(kind), cell = Math.floor(at.z / m) * SITE.width + Math.floor(at.x / m)
  if (park.terrain[cell] === 'water') return false
  const y = groundAt(level, at)
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4, way = { x: exact.cos(a), z: exact.sin(a) }, to = { x: at.x + way.x * r, z: at.z + way.z * r }
    if (Math.abs(groundAt(level, to) - y) > r * 0.45 || lineReach(level, { ...at, y: y + 0.7 }, way, 0, r, (c) => c.blocksMove, false) < r) return false
  }
  return true
}
