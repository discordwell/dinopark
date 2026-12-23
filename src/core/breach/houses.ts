/**
 * Unit `breach-core`. An area's ready-built heart laid on the one night (src/contract/houses.ts; docs/design/round-13/night-rules.md):
 * houses with rooms, floors, stairs and decks, by hand, for the compact park alone today (src/core/data/houses/compact.ts).
 * `heartOf` says whether a park has one, before its zones are laid, so its pens' gates and hatches go where the houses have
 * them (zones.ts); `layHouses` then takes the ground from whatever the night had laid there (the pens and their fences stay)
 * and stands the houses' solids on it. Its rounds are walked by the park's own pairs (animals/prowlRounds.ts).
 */
import type { SiteCell } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { Heart, HousesLevel } from '../../contract/houses.ts'
import { COMPACT_HEART } from '../data/houses/compact.ts'
import { GROUND } from '../data/breach.ts'
import { add, scale, type Bounds, type Vec2 } from '../geom/vec2.ts'
import type { Collider } from '../geom/shapes.ts'
import { cellCentreWorld } from '../ids.ts'
import { builtColliders, inArea } from '../../level/built.ts'
import { penSquare } from './roomPlace.ts'

const HEARTS: readonly Heart[] = [COMPACT_HEART]
const within = (p: Vec2, b: Bounds): boolean => p.x >= b.min.x && p.x <= b.max.x && p.z >= b.min.z && p.z <= b.max.z

/** The heart laid for this park, known by where its pens stand; null for a park with none. */
export function heartOf(level: BreachLevel): Heart | null {
  return HEARTS.find((h) => Object.entries(h.pens).every(([pen, at]) => {
    const cells = level.animals.find((a) => (a.pen as number) === Number(pen))?.cells
    if (cells === undefined) return false
    const { min } = penSquare(cells, level.cellWorldMetres)
    return min.x === at.x && min.z === at.z
  })) ?? null
}

/** What the level says of it. */
export const housesOf = ({ area, doors, houses, rounds, feeds, gates }: Heart): HousesLevel => ({ area, doors, houses, rounds, feeds, gates })

/** The middle of a collider. */
function middleOf(c: Collider): Vec2 {
  const s = c.shape
  return s.kind === 'circle' ? s.center : s.kind === 'box' ? scale(add(s.min, s.max), 0.5) : scale(add(s.a, s.b), 0.5)
}

/** What of the night's own stays on the ground the houses take: the pens' fences and gates, the hatches, the site's edge, the guard's post, the tunnel, the town's gate. */
const STAYS = /^(fence|gate|hatch|site|bunker|way:booth|way:gate):/

/** The night's colliders less what stood on the houses' ground, and the river less the bed a house stands on. */
function clearedOf(heart: Heart, colliders: readonly Collider[]): Collider[] {
  return colliders.flatMap((c): Collider[] => {
    if (c.id.startsWith('water:') && c.shape.kind === 'box') {
      const { min, max } = c.shape
      const d = heart.dry
      if (max.z <= d.min.z || min.z >= d.max.z || max.x <= d.min.x || min.x >= d.max.x) return [c]
      return [{ ...c, id: `${c.id}:w`, shape: { kind: 'box', min, max: { x: d.min.x, z: max.z } } }, { ...c, id: `${c.id}:e`, shape: { kind: 'box', min: { x: d.max.x, z: min.z }, max } }]
    }
    return STAYS.test(c.id) || !heart.area.some((b) => within(middleOf(c), b)) ? [c] : []
  })
}

/** The level with its heart's houses standing: no station, name or walk lamp of the night's own on their ground, which is paved and level. */
export function layHouses(level: BreachLevel, heart: Heart): BreachLevel {
  const houses = housesOf(heart)
  const m = level.cellWorldMetres
  const covered = (cell: number): boolean => inArea({ houses }, cellCentreWorld(cell as SiteCell, m))
  const { way } = level
  return {
    ...level,
    houses,
    // The heart's rooms are its refuge (09), and nothing lit in it says where to go.
    stations: level.stations.filter((s) => !covered(s.cell)),
    ...(way === undefined ? {} : {
      way: {
        ...way,
        signs: (way.signs ?? []).filter((x) => x.place === 'town' || !inArea({ houses }, x.at)),
        named: (way.named ?? []).filter((x) => x.kind === 'town' || x.kind === 'checkpoint' || !inArea({ houses }, x.at)),
        ...(way.lamps === undefined ? {} : { lamps: way.lamps.filter((c) => !covered(c)) }),
      },
    }),
    grid: level.grid.map((k, c) => (covered(c) && !['heldPen', 'emptyPen', 'gate', 'bunker'].includes(k) ? 'path' : k)),
    geometry: {
      ...level.geometry,
      groundSpeed: level.geometry.groundSpeed.map((s, c) => (covered(c) ? GROUND.firm : s)),
      safeZones: level.geometry.safeZones.filter((z) => z.kind !== 'station' || !covered(z.cell)),
      colliders: [...clearedOf(heart, level.geometry.colliders), ...builtColliders(heart.houses)],
    },
  }
}
