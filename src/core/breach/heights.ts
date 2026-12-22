/**
 * Unit `breach-core`. R233 (2026-12-22): how tall what the park's night already draws stands, for hiding (hiding.ts). A new
 * thing says its own height on its collider (`Collider.tall`) and needs nothing here; these are the pieces drawn before
 * anything asked: the park's solid bodies, whose colliders were flat, and what is drawn with no body at all because one
 * walks through it (a bed of flowers, a clump of leaves, a pair of bins), which gets one that only hides
 * (`blocksMove` and `blocksSight` false, its id `hide:`). The heights are the art's as it is drawn (asset-names.ts) down to
 * where it stops being thick enough to hide a person.
 */
import type { BreachLevel } from '../../contract/level.ts'
import type { ParkState, RiskRecord } from '../../contract/park.ts'
import type { EntityView } from '../../contract/view.ts'
import type { Collider } from '../geom/shapes.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { NIGHT_PLANTS } from '../data/look.ts'
import * as exact from '../geom/exactMath.ts'
import { breachScenery } from '../view/firstPersonView.ts'

/** The park's own bodies, by the start of their ids. Not here: what hides at any height (a building) or nothing (a fence of wire, water, glass, a post). */
const BODIES: readonly (readonly [RegExp, number])[] = [
  [/^prop\.crate:/, 1.2],
  [/^prop\.jeep:/, 1.8],
  [/^stationBody:\d+#counter$/, 1.35],
  [/^stationBody:/, 3],
  [/^relay:\d+:case/, 1.9],
  [/^body:stall:/, 2.6],
  [/^signBoard:/, 1.75],
  [/^body:signpost:/, 1.2],
  [/^way:wreck:/, 2.4],
]

/** What is drawn with no body: half its size across and deep, and how tall it hides, metres at scale 1. */
const SOFT: Readonly<Record<string, { readonly half: readonly [number, number]; readonly tall: number }>> = {
  'prop.flowerbed': { half: [2.3, 0.75], tall: 1.2 },
  'prop.bin': { half: [1.1, 0.5], tall: 1.25 },
  'plant.heliconia': { half: [1.7, 1.7], tall: 1.45 },
  'prop.debris': { half: [1.2, 1.2], tall: 1.0 },
}

/** The four corners' walls of a drawn thing's footprint, as one low wall down its longer middle. */
function lowWall(e: EntityView, half: readonly [number, number], tall: number): Collider {
  const k = e.scale ?? 1
  const [c, s] = [exact.cos(e.facing), exact.sin(e.facing)]
  const [hx, hz] = [half[0] * k, half[1] * k]
  const long = hx >= hz
  const run = Math.max(0.01, (long ? hx - hz : hz - hx))
  const along: Vec2 = long ? { x: c, z: -s } : { x: s, z: c }
  return {
    id: `hide:${e.key}`,
    shape: { kind: 'wall', a: { x: e.at.x - along.x * run, z: e.at.z - along.z * run }, b: { x: e.at.x + along.x * run, z: e.at.z + along.z * run }, thickness: 2 * Math.min(hx, hz) },
    blocksMove: false, blocksSight: false, tall: tall * k,
  }
}

/** `level` with every drawn thing's height on it. A collider that says its own keeps it. */
export function withHeights(level: BreachLevel, park: ParkState, risk?: RiskRecord): BreachLevel {
  const colliders = level.geometry.colliders.filter((c) => !c.id.startsWith('hide:')).map((c): Collider => {
    if (c.tall !== undefined) return c
    const tall = BODIES.find(([id]) => id.test(c.id))?.[1]
    return tall === undefined ? c : { ...c, tall }
  })
  const scenery = breachScenery(level, park, risk)
  const soft = [...scenery.entities, ...(scenery.life?.laid ?? [])].flatMap((e): Collider[] => {
    const h = SOFT[e.asset]
    // A forest's heliconia keeps its high stem, with nothing low to hide behind (look.ts NIGHT_PLANTS).
    if (h === undefined || (e.asset === 'plant.heliconia' && (e.variant ?? 0) < NIGHT_PLANTS.heliconiaLow)) return []
    return [lowWall(e, h.half, h.tall)]
  })
  return { ...level, geometry: { ...level.geometry, colliders: [...colliders, ...soft] } }
}
