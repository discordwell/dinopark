/**
 * Unit `level`. R95(a): where a job's box stands. A pad is a corner of a cell `RELAY_PAD.cornerMetres` from its
 * middle along both axes: off the walk's paving, which runs through the middle of its cell along the
 * axes, and off a viewing platform, which stands across the middle.
 */
import type { SiteCell } from '../contract/ids.ts'
import type { CellKind, LevelRelay } from '../contract/level.ts'
import { LEVEL_WORLD, RELAY_PAD } from '../core/data/level.ts'
import { collidersIn, type ColliderSet } from '../core/geom/colliders.ts'
import { signedDistance, type Collider } from '../core/geom/shapes.ts'
import { dot, sub, type Vec2 } from '../core/geom/vec2.ts'
import { cellAt, cellCentreWorld, cellX, cellY } from '../core/ids.ts'
import * as exact from '../core/geom/exactMath.ts'

/** The four corners in a fixed order: north-west, north-east, south-west, south-east. */
const CORNERS = [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const

interface Pad {
  readonly at: Vec2
  /** The corner's direction, one of CORNERS. */
  readonly dx: -1 | 1
  readonly dy: -1 | 1
}

const padsOf = (cell: SiteCell, m: number): Pad[] => {
  const c = cellCentreWorld(cell, m)
  const k = RELAY_PAD.cornerMetres
  return CORNERS.map(([dx, dy]) => ({ at: { x: c.x + dx * k, z: c.z + dy * k }, dx, dy }))
}

/** Nothing that blocks movement within `RELAY_PAD.clearMetres` of the pad. */
const padClear = (set: ColliderSet, at: Vec2): boolean => {
  const r = RELAY_PAD.clearMetres
  const near = collidersIn(set, { min: { x: at.x - r, z: at.z - r }, max: { x: at.x + r, z: at.z + r } }, (c) => c.blocksMove)
  return near.every((c) => signedDistance(c.shape, at).distance >= r)
}

/** How open the ground round a corner is: the three cells that meet the cell at it, meadow 2, walk or forest 1, anything built or fenced 0. */
const openness = (grid: readonly CellKind[], cell: SiteCell, pad: Pad): number => {
  const x = cellX(cell)
  const y = cellY(cell)
  let score = 0
  for (const n of [cellAt(x + pad.dx, y), cellAt(x, y + pad.dy), cellAt(x + pad.dx, y + pad.dy)]) {
    const kind = n === null ? 'blocked' : grid[n]
    score += kind === 'open' ? 2 : kind === 'path' || kind === 'forest' ? 1 : 0
  }
  return score
}

/**
 * A moment relay's box: the clear corner of its cell away from the pen it looks at, then the one
 * toward the most open ground, then the first in CORNERS' order. With no clear corner, the cell's middle.
 * Round twenty-one (`toward`, a den's job): the corner toward the pen, so one who holds at the box faces the den over it.
 */
export function relayBox(set: ColliderSet, grid: readonly CellKind[], cell: SiteCell, penCentre: Vec2 | null, m: number, toward = false): Vec2 {
  const centre = cellCentreWorld(cell, m)
  const away = (p: Pad): number => (penCentre === null ? 0 : (dot(sub(p.at, centre), sub(penCentre, centre)) < 0) !== toward ? 1 : 0)
  const best = padsOf(cell, m)
    .filter((p) => padClear(set, p.at))
    .map((p, i) => ({ p, i, away: away(p), open: openness(grid, cell, p) }))
    .sort((a, b) => b.away - a.away || b.open - a.open || a.i - b.i)[0]
  return best?.p.at ?? centre
}

/** A point of the relay's own frame (LevelRelay.facing) in the world. */
function caseToWorld(relay: Pick<LevelRelay, 'box' | 'facing'>, x: number, z: number): Vec2 {
  const f = relay.facing ?? 0
  return { x: relay.box.x + x * exact.cos(f) + z * exact.sin(f), z: relay.box.z - x * exact.sin(f) + z * exact.cos(f) }
}

/**
 * Look's ask of 2026-12-18 14:27Z: the case as drawn, the box and the two fork cabinets behind it, one
 * rectangle in the relay's frame (LEVEL_WORLD.relayCase), its four edges walls `relayCaseSkin` thick
 * whose outer faces are the rectangle's.
 */
export function relayCaseColliders(relay: Pick<LevelRelay, 'id' | 'box' | 'facing'>): Collider[] {
  const { minX, maxX, minZ, maxZ } = LEVEL_WORLD.relayCase
  const h = LEVEL_WORLD.relayCaseSkin / 2
  const [x0, x1, z0, z1] = [minX + h, maxX - h, minZ + h, maxZ - h]
  const edges: [number, number, number, number][] = [[x0, z1, x1, z1], [x1, z1, x1, z0], [x1, z0, x0, z0], [x0, z0, x0, z1]]
  return edges.map(([ax, az, bx, bz], i) => ({
    id: `relay:${relay.id}:case:${i}`,
    shape: { kind: 'wall', a: caseToWorld(relay, ax, az), b: caseToWorld(relay, bx, bz), thickness: LEVEL_WORLD.relayCaseSkin },
    blocksMove: true,
    blocksSight: false,
  }))
}

/** How far `at` stands from the drawn box's faces (LEVEL_WORLD.relayBox in the relay's frame); 0 on or inside it. */
export function relayBoxGap(relay: Pick<LevelRelay, 'box' | 'facing'>, at: Vec2): number {
  const f = relay.facing ?? 0
  const dx = at.x - relay.box.x
  const dz = at.z - relay.box.z
  const lx = dx * exact.cos(f) - dz * exact.sin(f)
  const lz = dx * exact.sin(f) + dz * exact.cos(f)
  const { halfX, halfZ } = LEVEL_WORLD.relayBox
  return exact.hypot2(Math.max(0, Math.abs(lx) - halfX), Math.max(0, Math.abs(lz) - halfZ))
}

/** The yaw of a relay's front (LevelRelay.facing): toward the middle of the first lamp's cell, else its own cell's. */
export function relayFacing(box: Vec2, toward: Vec2): number {
  return exact.atan2(toward.x - box.x, toward.z - box.z)
}
