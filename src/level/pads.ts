/**
 * Unit `level`. R95(a): where a relay's box stands, and where the lead relay stands (the route's first,
 * seen from where the map is picked up). A pad is a corner of a cell `RELAY_PAD.cornerMetres` from its
 * middle along both axes: off the walk's paving, which runs through the middle of its cell along the
 * axes, and off a viewing platform, which stands across the middle.
 */
import type { SiteCell } from '../contract/ids.ts'
import type { CellKind, LevelRelay } from '../contract/level.ts'
import { LEVEL_WORLD, RELAY_PAD } from '../core/data/level.ts'
import { collidersIn, type ColliderSet } from '../core/geom/colliders.ts'
import { lineOfSight } from '../core/geom/ray.ts'
import { signedDistance, type Collider } from '../core/geom/shapes.ts'
import { distance, dot, forward, sub, type Vec2 } from '../core/geom/vec2.ts'
import { cellAt, cellCentreWorld, cellX, cellY } from '../core/ids.ts'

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
 */
export function relayBox(set: ColliderSet, grid: readonly CellKind[], cell: SiteCell, penCentre: Vec2 | null, m: number): Vec2 {
  const centre = cellCentreWorld(cell, m)
  const away = (p: Pad): number => (penCentre === null ? 0 : dot(sub(p.at, centre), sub(penCentre, centre)) < 0 ? 1 : 0)
  const best = padsOf(cell, m)
    .filter((p) => padClear(set, p.at))
    .map((p, i) => ({ p, i, away: away(p), open: openness(grid, cell, p) }))
    .sort((a, b) => b.away - a.away || b.open - a.open || a.i - b.i)[0]
  return best?.p.at ?? centre
}

/**
 * R95(a): the lead relay's cell and box. Among the clear corners of walk cells, of open cells beside a
 * walk and of the door's own cell, not in a cell `taken` (a viewing point, a relay) nor within
 * `RELAY_PAD.pairClearMetres` of where the opening's pair feeds (`bite`), those within
 * `RELAY_PAD.leadReachMetres` of the map's spot that it sees: the first of those in front of the player
 * as the map is picked up (within `leadFrontDegrees` of `outward`, the line from the door through the
 * map's spot), outside the door's cell, on a walk, toward open ground, nearest; with none in front, the
 * one nearest that line. With none in reach, the nearest seen corner; with none seen, the
 * nearest. Null on a site with no such cell.
 */
export function leadPlace(
  set: ColliderSet,
  grid: readonly CellKind[],
  besideWalk: (cell: SiteCell) => boolean,
  reachable: (cell: SiteCell) => boolean,
  taken: ReadonlySet<SiteCell>,
  door: SiteCell,
  map: Vec2,
  bite: Vec2,
  outward: number,
  m: number,
): { readonly cell: SiteCell; readonly box: Vec2 } | null {
  const ahead = forward(outward)
  const cosFront = Math.cos((RELAY_PAD.leadFrontDegrees * Math.PI) / 180)
  const spots: { cell: SiteCell; box: Vec2; d: number; seen: boolean; front: boolean; ahead: number; walk: boolean; open: number; order: number }[] = []
  grid.forEach((kind, i) => {
    const cell = i as SiteCell
    if (taken.has(cell) || !reachable(cell)) return
    const walk = kind === 'path' && cell !== door
    // Never a station's cell: a station is its whole cell (rule 99), so a relay there was held from inside a refuge, unseen.
    if (!walk && cell !== door && !(kind === 'open' && besideWalk(cell))) return
    for (const p of padsOf(cell, m)) {
      const d = distance(map, p.at)
      if (d > RELAY_PAD.leadReachMetres * 3 || distance(bite, p.at) < RELAY_PAD.pairClearMetres || !padClear(set, p.at)) continue
      const to = sub(p.at, map)
      const along = d > 0 ? dot(to, ahead) / d : -1
      const front = cell !== door && along >= cosFront
      spots.push({ cell, box: p.at, d, seen: lineOfSight(set, map, p.at), front, ahead: along, walk, open: openness(grid, cell, p), order: spots.length })
    }
  })
  const inReach = (s: (typeof spots)[number]): boolean => s.seen && s.d <= RELAY_PAD.leadReachMetres
  const rank = (s: (typeof spots)[number]): number[] => {
    const near = inReach(s)
    return [near ? 0 : 1, near && s.front ? 0 : 1, near && !s.front ? -s.ahead : 0, near && s.cell !== door ? 0 : 1, near && s.walk ? 0 : 1, near ? -s.open : 0, s.seen ? 0 : 1, s.d, s.order]
  }
  const best = spots
    .map((s) => ({ s, r: rank(s) }))
    .sort((a, b) => {
      for (let k = 0; k < a.r.length; k++) if ((a.r[k] as number) !== (b.r[k] as number)) return (a.r[k] as number) - (b.r[k] as number)
      return 0
    })[0]
  return best ? { cell: best.s.cell, box: best.s.box } : null
}

/** A point of the relay's own frame (LevelRelay.facing) in the world. */
function caseToWorld(relay: Pick<LevelRelay, 'box' | 'facing'>, x: number, z: number): Vec2 {
  const f = relay.facing ?? 0
  return { x: relay.box.x + x * Math.cos(f) + z * Math.sin(f), z: relay.box.z - x * Math.sin(f) + z * Math.cos(f) }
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
  const lx = dx * Math.cos(f) - dz * Math.sin(f)
  const lz = dx * Math.sin(f) + dz * Math.cos(f)
  const { halfX, halfZ } = LEVEL_WORLD.relayBox
  return Math.hypot(Math.max(0, Math.abs(lx) - halfX), Math.max(0, Math.abs(lz) - halfZ))
}

/** The yaw of a relay's front (LevelRelay.facing): toward the middle of the first lamp's cell, else its own cell's. */
export function relayFacing(box: Vec2, toward: Vec2): number {
  return Math.atan2(toward.x - box.x, toward.z - box.z)
}
