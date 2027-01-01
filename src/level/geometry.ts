/**
 * Unit `level`. The world layer of a level: colliders and the nav grid at `cellWorldMetres` a cell,
 * and the indexes the breach builds from them (memoised per level object, rebuilt after a JSON
 * round trip, never stored in state). Also the few cell facts both layers must agree on: where a
 * building's door is, and where a glass tunnel opens.
 */
import { assetSpec } from '../contract/asset-names.ts'
import type { BuildingKind } from '../contract/builder.ts'
import type { BlockerKind } from '../contract/breach.ts'
import type { SiteCell } from '../contract/ids.ts'
import type { BreachLevel, CellKind, LevelGeometry } from '../contract/level.ts'
import type { ParkState, PublicPark, ViewState } from '../contract/park.ts'
import { GROUND, PLAYER } from '../core/data/breach.ts'
import { HEIGHTS } from '../core/data/ground.ts'
import { groundAt } from '../core/ground/world.ts'
import { inArea } from './built.ts'
import { shapeBounds } from '../core/geom/shapes.ts'
import { LEVEL, LEVEL_WORLD, NIGHT_BODIES } from '../core/data/level.ts'
import { FOOTPRINTS } from '../core/data/footprints.ts'
import { onRectangle } from '../core/land/bodies.ts'
import { OPENING_PLAN } from '../core/data/opening.ts'
import { CELL_WORLD_METRES, SITE } from '../core/data/scale.ts'
import { createColliderSet, type ColliderSet } from '../core/geom/colliders.ts'
import { buildNavGrid, type NavGrid } from '../core/geom/nav.ts'
import type { Collider } from '../core/geom/shapes.ts'
import type { Bounds, Vec2 } from '../core/geom/vec2.ts'
import { hutBox, hutStep, onHut } from './hutTurn.ts'
import { cellAt, cellCentreWorld, cellX, cellY } from '../core/ids.ts'
import { gapBetween, networkCells, occupancy, penFacts } from '../core/park/facts.ts'
import { buildingCells, neighbours, penCells } from '../core/park/footprint.ts'
import * as exact from '../core/geom/exactMath.ts'

// ---------------------------------------------------------------- cell facts shared with the generator

/**
 * Where a viewing point's exhibit sign stands, in the view's own frame (local +Z toward the pen's middle, turned by
 * `facing` as the platform is): at the viewing platform's end along its local X, moved toward the pen as little as keeps
 * its board (R212's body) off the walk's line. A feeding deck stands where the walk runs through its cell along the pen's
 * side, so at the platform's end, on its axis, the sign stood on the walk's line and its board closed the step (648
 * steps of a walk or a road over the 63 way parks' 126 nights; `src/core/frontback/night.test.ts`). The walk's
 * lines run through a cell's middle along the axes; the board keeps a walker's radius and `EXHIBIT_OFF_LINE` clear of
 * both. On the 63 way parks every deck's sign stands 1 m toward the pen or, turned 11 degrees, where it stood. Shared by
 * the night's picture (firstPersonView.ts viewEntities) and the board's body (buildGeometry) so the two stand together.
 */
export function exhibitSignSpot(facing: number): { readonly x: number; readonly z: number } {
  const x = (assetSpec('platform.viewing').size[0] as number) / 2
  const { half, depth } = NIGHT_BODIES.exhibit
  const [c, s] = [exact.cos(facing), exact.sin(facing)]
  // The board's two ends (its capsule's), as offsets from the cell's middle, and how far it keeps from each axis.
  const clearOfLines = (z: number): number => {
    const ends = [x - half + depth / 2, x + half - depth / 2].map((ex) => ({ x: ex * c + z * s, z: -ex * s + z * c }))
    const off = (k: 'x' | 'z'): number => (Math.sign(ends[0]![k]) === Math.sign(ends[1]![k]) ? Math.min(Math.abs(ends[0]![k]), Math.abs(ends[1]![k])) : 0)
    return Math.min(off('x'), off('z')) - depth / 2
  }
  for (let k = 0; k <= 200; k++) if (clearOfLines(k * 0.05) >= LEVEL.agentRadius + EXHIBIT_OFF_LINE - 1e-9) return { x, z: k * 0.05 }
  return { x, z: 0 }
}

/** Where the bench beside a viewing deck stands, from the deck's middle (`facing` as the platform is): drawn there, and kept free by whoever lays the land round it. */
export function viewBenchSpot(facing: number): { readonly x: number; readonly z: number } {
  const off = (assetSpec('platform.viewing').size[0] as number) / 2 + 1.2
  return { x: -exact.cos(facing) * off, z: exact.sin(facing) * off }
}

/** Metres past a walker's radius an exhibit sign's board keeps from the walk's line (exhibitSignSpot). */
const EXHIBIT_OFF_LINE = 0.2


/** A building's doorway: the footprint cell you stand in, and the cell outside it you step to. */
export interface Door {
  readonly inside: SiteCell
  readonly outside: SiteCell
}

/** Metres round the middle of the town's gate that stay free of the dome of the room you wake in and of its tunnel's bank. */
const GATE_CLEAR = 11

/**
 * Whether the tunnel and the dome that lie behind the door of the command center you wake in (R126 (c)) would lie on the ground before the town's gate: 40 m of them, on a young zoo the
 * gate itself, and the night could not be finished (2026-12-23, optimiser 10).
 */
export function domeOnGate(gate: SiteCell, door: Door): boolean {
  const [g, i, o] = [gate, door.inside, door.outside].map((c) => cellCentreWorld(c, CELL_WORLD_METRES)) as [Vec2, Vec2, Vec2]
  const { tunnel, domeRadiusMetres } = OPENING_PLAN
  const to = { x: Math.sign(i.x - o.x), z: Math.sign(i.z - o.z) }
  // From the middle of the doorway: how far in the gate lies, and how far off the axis.
  const [dx, dz] = [g.x - (i.x + o.x) / 2, g.z - (i.z + o.z) / 2]
  const [along, off] = [dx * to.x + dz * to.z, Math.abs(dx * to.z - dz * to.x)]
  return exact.hypot2(along - tunnel.lengthMetres - domeRadiusMetres, off) < domeRadiusMetres + GATE_CLEAR || (along > 0 && along < tunnel.lengthMetres && off < GATE_CLEAR)
}

/**
 * Whether one walks from a square to where the guests' walk begins, round what stands there and by a hut, as a service road goes: what has its door so is joined to all else that has. A service road is reckoned without an area's own houses
 * and may lie through one: on island 1109 a resort's ran from the yard through a pocket and into the hotel, the door of the room the night begins in opened on it, and the night could not be cut (2026-12-31).
 */
function leadsToWalk(park: ParkState, walls: ReadonlySet<SiteCell>, taken: ReturnType<typeof occupancy>): (from: SiteCell) => boolean {
  const walk = new Set(park.walk), open = (c: SiteCell): boolean => !walls.has(c) && park.terrain[c] !== 'water' && (walk.has(c) || !taken.has(c) || taken.get(c) === 'station')
  const seen = new Set(park.walk.slice(0, 1).filter(open)), queue = [...seen]
  for (const at of queue) for (const n of neighbours(at)) if (!seen.has(n) && open(n)) { seen.add(n); queue.push(n) }
  return (from) => seen.has(from)
}

/**
 * Section 4 step 3: a building is blocked except its door cell. The door faces the walk or service
 * road the building joins (r38); with none beside it, the first dry free cell, then any dry cell
 * (lowest cell index first). R95(e): the strongpoint's door faces the public walk where the walk passes
 * it, the walk the route arrives by, before a service road. The visitor center's is never on a hut's square while there is another: the town's gate, or an area's own, stands
 * there, and one stood in a hut's walls and let nobody out (R374; island 5, the stables: the night's own hut beside the center). The room you wake in has it on a side from which its dome leaves the town's gate free (domeOnGate), while it has one.
 */
export function buildingDoor(park: ParkState, kind: BuildingKind, corner: SiteCell): Door {
  const cells = buildingCells(kind, corner)
  const own = new Set(cells)
  const net = networkCells(park)
  for (const s of park.stations) net.add(s)
  const taken = occupancy(park), houses = new Set<SiteCell>()
  // Nor into a house of an area: the airfield's step lay inside his hotel, and no night could be cut (island 10).
  for (const h of park.stands ?? []) if (h.walls === 'solid' || h.walls === 'rooms') for (const c of h.cells) houses.add(c as SiteCell)
  for (const h of park.laid?.houses ?? []) for (const c of h.cells) if (!own.has(c)) houses.add(c)
  const ring: Door[] = []
  for (const inside of cells) {
    for (const outside of neighbours(inside)) {
      if (!own.has(outside) && park.terrain[outside] !== 'water' && !houses.has(outside)) ring.push({ inside, outside })
    }
  }
  ring.sort((a, b) => a.outside - b.outside || a.inside - b.inside)
  const huts = new Set<SiteCell>(kind === 'visitorCenter' ? park.stations : [])
  const walk = new Set(kind === 'strongpoint' ? park.walk : [])
  const first = (of: readonly Door[]): Door | undefined => of.find((d) => walk.has(d.outside)) ?? of.find((d) => net.has(d.outside)) ?? of.find((d) => !taken.has(d.outside))
  const gate = kind === 'bunker' && corner === park.bunker && park.visitorCenter !== null ? buildingDoor(park, 'visitorCenter', park.visitorCenter).outside : null
  const among = (of: readonly Door[]): Door | undefined => (gate === null ? undefined : first(of.filter((d) => !domeOnGate(gate, d)))) ?? first(of.filter((d) => !huts.has(d.outside))) ?? first(of)
  // Where the night begins and where it ends, of those from which one comes to the walk, while there is such a one: the night goes from the one to the other. The rest may stand behind a rock, as they do.
  const leads = kind === 'bunker' || kind === 'strongpoint' ? leadsToWalk(park, new Set([...own, ...houses]), taken) : () => true, door = among(ring.filter((d) => leads(d.outside))) ?? among(ring) ?? ring[0]
  if (!door) throw new Error(`level: the ${kind} at cell ${corner} has no dry cell beside it`)
  return door
}

/** The building doors of a public park, by kind. */
export function buildingDoors(park: PublicPark): Readonly<Record<BuildingKind, Door>> {
  return {
    visitorCenter: buildingDoor(park, 'visitorCenter', park.visitorCenter),
    lab: buildingDoor(park, 'lab', park.lab),
    bunker: buildingDoor(park, 'bunker', park.bunker),
    strongpoint: buildingDoor(park, 'strongpoint', park.strongpoint),
  }
}

const pairKey = (a: SiteCell, b: SiteCell): number => Math.min(a, b) * SITE.width * SITE.height + Math.max(a, b)

/**
 * Consecutive walk cells, as unordered pairs. A glass tunnel is a tube: it opens only where the walk
 * steps into or out of it.
 */
export function walkSteps(park: ParkState): ReadonlySet<number> {
  const out = new Set<number>()
  park.walk.forEach((c, i) => {
    const next = park.walk[i + 1]
    if (next !== undefined && next !== c) out.add(pairKey(c, next))
  })
  return out
}

export const isWalkStep = (steps: ReadonlySet<number>, a: SiteCell, b: SiteCell): boolean => steps.has(pairKey(a, b))

/**
 * Section 4 step 7: a relay stands on a view's cell. R29: no relay stands inside a pen, so a glass
 * tunnel's moment (its last cell) stands at the tunnel's mouth, the walk cell where the walk leaves it.
 */
export const relayCellOf = (view: Pick<ViewState, 'kind' | 'cells'>, walk: readonly SiteCell[]): SiteCell => {
  const cell = view.kind === 'glass' ? walk[walk.indexOf(view.cells[view.cells.length - 1] as SiteCell) + 1] : view.cells[0]
  if (cell === undefined) throw new Error('level: a view with no cells, or a glass tunnel the walk does not leave')
  return cell
}

/**
 * The gate as a step through the fence: the pen cell just inside it and the cell outside (r13 puts
 * the gate on the fence, facing the walk). A gate cannot open into a glass tunnel, which is a closed
 * tube; then the gate moves to the nearest fence step that does not.
 */
export function gateInside(park: ParkState, pen: ParkState['pens'][number]): Door {
  const gate = penFacts(park, { acts: [] }, pen).gate
  const cells = penCells(pen)
  const own = new Set(cells)
  const glass = new Set(park.views.flatMap((v) => (v.kind === 'glass' ? v.cells : [])))
  const steps: Door[] = []
  for (const inside of cells) {
    if (glass.has(inside)) continue
    for (const outside of neighbours(inside)) if (!own.has(outside)) steps.push({ inside, outside })
  }
  const far = (d: Door): number => gapBetween([d.outside], [gate])
  const door = steps.sort((a, b) => far(a) - far(b) || a.outside - b.outside || a.inside - b.inside)[0]
  if (!door) throw new Error(`level: pen ${pen.id} has no fence cell for a gate`)
  return door
}

// ---------------------------------------------------------------- the world layer

/** Held pens' fences with a gate gap, buildings with a door, water edges, glass tunnel walls, trunks in forest cells. */
/**
 * `fences`: the night's fence of a ground where it differs from the park's (R149): the ground's cells beside which
 * its fence stands broken open (none: it holds whole); a ground not in it is fenced as the park reads it.
 */
/** Metres of paving round a building of an area's heart, inside its cells. */
const STAND_PAVING = 6

export function buildGeometry(park: PublicPark, grid: readonly CellKind[], cellWorldMetres: number, fences: ReadonlyMap<number, ReadonlySet<SiteCell>> = new Map(), doors = buildingDoors(park)): LevelGeometry {
  const m = cellWorldMetres
  const W = LEVEL_WORLD
  const colliders: Collider[] = []
  const wall = (id: string, a: Vec2, b: Vec2, thickness: number, blocksSight: boolean): void => {
    colliders.push({ id, shape: { kind: 'wall', a, b, thickness }, blocksMove: true, blocksSight })
  }
  const box = (id: string, min: Vec2, max: Vec2, blocksSight: boolean): void => {
    colliders.push({ id, shape: { kind: 'box', min, max }, blocksMove: true, blocksSight })
  }
  const cellBounds = (c: SiteCell): Bounds => ({ min: { x: cellX(c) * m, z: cellY(c) * m }, max: { x: (cellX(c) + 1) * m, z: (cellY(c) + 1) * m } })
  /** The edge a cell shares with its neighbour `n`, as two world points. */
  const edge = (c: SiteCell, n: SiteCell): readonly [Vec2, Vec2] => {
    const x = cellX(c)
    const y = cellY(c)
    const dx = cellX(n) - x
    const dy = cellY(n) - y
    if (dx !== 0) {
      const ex = (dx > 0 ? x + 1 : x) * m
      return [{ x: ex, z: y * m }, { x: ex, z: (y + 1) * m }]
    }
    const ez = (dy > 0 ? y + 1 : y) * m
    return [{ x: x * m, z: ez }, { x: (x + 1) * m, z: ez }]
  }
  /** An edge with a centred gap of `gap` metres, as two walls. */
  const wallWithGap = (id: string, [a, b]: readonly [Vec2, Vec2], gap: number, thickness: number, blocksSight: boolean): void => {
    const len = exact.hypot2(b.x - a.x, b.z - a.z)
    const t = Math.max(0, (len - gap) / 2 / len)
    wall(`${id}:a`, a, { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }, thickness, blocksSight)
    wall(`${id}:b`, { x: b.x - (b.x - a.x) * t, z: b.z - (b.z - a.z) * t }, b, thickness, blocksSight)
  }
  /** The four edge-neighbour cells of `c`, off-site ones as null, with the edge they share. */
  const sides = (c: SiteCell): { n: SiteCell | null; e: readonly [Vec2, Vec2] }[] => {
    const x = cellX(c)
    const y = cellY(c)
    const at = (dx: number, dy: number): { n: SiteCell | null; e: readonly [Vec2, Vec2] } => {
      const n = cellAt(x + dx, y + dy)
      if (n !== null) return { n, e: edge(c, n) }
      const b = cellBounds(c)
      const e: readonly [Vec2, Vec2] =
        dx > 0 ? [{ x: b.max.x, z: b.min.z }, b.max] : dx < 0 ? [b.min, { x: b.min.x, z: b.max.z }] : dy > 0 ? [{ x: b.min.x, z: b.max.z }, b.max] : [b.min, { x: b.max.x, z: b.min.z }]
      return { n: null, e }
    }
    return [at(1, 0), at(-1, 0), at(0, 1), at(0, -1)]
  }

  // The site's edge.
  const w = SITE.width * m
  const h = SITE.height * m
  const bounds: Bounds = { min: { x: 0, z: 0 }, max: { x: w, z: h } }
  wall('site:n', { x: 0, z: 0 }, { x: w, z: 0 }, W.wallThickness, true)
  wall('site:s', { x: 0, z: h }, { x: w, z: h }, W.wallThickness, true)
  wall('site:w', { x: 0, z: 0 }, { x: 0, z: h }, W.wallThickness, true)
  wall('site:e', { x: w, z: 0 }, { x: w, z: h }, W.wallThickness, true)

  // r74: water blocks, one box per run of water along a row.
  for (let y = 0; y < SITE.height; y++) {
    let start = -1
    for (let x = 0; x <= SITE.width; x++) {
      const wet = x < SITE.width && park.terrain[y * SITE.width + x] === 'water'
      if (wet && start < 0) start = x
      if (!wet && start >= 0) {
        box(`water:${y}:${start}`, { x: start * m, z: y * m }, { x: x * m, z: (y + 1) * m }, false)
        start = -1
      }
    }
  }

  /** The unit step from a door's inside cell to its outside cell, in world axes. */
  const outward = (door: Door): Vec2 => ({ x: cellX(door.outside) - cellX(door.inside), z: cellY(door.outside) - cellY(door.inside) })
  /** A dome of radius `r` at the middle of the door cell, in straight pieces, open |X| < centerDoorHalfWidth toward the door. */
  const domeWalls = (kind: string, door: Door, r: number): void => {
    const c = cellCentreWorld(door.inside, m)
    const out = outward(door)
    const toDoor = exact.atan2(out.z, out.x)
    const gap = exact.asin(Math.min(1, W.centerDoorHalfWidth / r))
    const n = W.domeSegments
    const span = (2 * Math.PI - 2 * gap) / n
    const point = (a: number): Vec2 => ({ x: c.x + r * exact.cos(a), z: c.z + r * exact.sin(a) })
    for (let k = 0; k < n; k++) wall(`${kind}:dome:${k}`, point(toDoor + gap + k * span), point(toDoor + gap + (k + 1) * span), W.wallThickness, true)
  }
  /** A square of half side `h` at the middle of the door cell, its doorway toward the door; each side keyed by the cell beyond it. */
  const squareWalls = (kind: string, door: Door, h: number): void => {
    const c = cellCentreWorld(door.inside, m)
    for (const { n } of sides(door.inside)) {
      const dx = n === null ? 0 : cellX(n) - cellX(door.inside)
      const dz = n === null ? 0 : cellY(n) - cellY(door.inside)
      if (n === null) continue
      const a = dx !== 0 ? { x: c.x + dx * h, z: c.z - h } : { x: c.x - h, z: c.z + dz * h }
      const b = dx !== 0 ? { x: c.x + dx * h, z: c.z + h } : { x: c.x + h, z: c.z + dz * h }
      if (n === door.outside) wallWithGap(`${kind}:door`, [a, b], W.doorWidth, W.wallThickness, true)
      else wall(`${kind}:wall:${n}`, a, b, W.wallThickness, true)
    }
  }
  // home/areas (R253): a building of an area's heart, or a resort, is solid where it is drawn: its cells less the paving round it.
  for (const s of park.stands ?? []) {
    if (s.walls !== 'solid' && s.walls !== 'rooms') continue
    const inset = STAND_PAVING
    box(`stand:${s.key}`, { x: s.x * m + inset, z: s.y * m + inset }, { x: (s.x + s.w) * m - inset, z: (s.y + s.d) * m - inset }, true)
  }

  // r74: buildings block, all but the door cell, which is walled with a doorway toward its door. R39:
  // the command centers you did not sit in are buildings as the one you did.
  const buildings = [
    ...(['visitorCenter', 'lab', 'bunker', 'strongpoint'] as const).map((kind) => ({ kind: kind as string, door: doors[kind], cells: buildingCells(kind, park[kind]) })),
    ...park.otherCenters.map((corner) => ({ kind: `center:${corner}`, door: buildingDoor(park, 'bunker', corner), cells: buildingCells('bunker', corner) })),
  ]
  /** The middle of a building's cells, where the night draws it (breachScenery's cellsCentre). */
  const middle = (cells: readonly SiteCell[]): Vec2 => {
    const at = cells.map((c) => cellCentreWorld(c, m))
    return { x: at.reduce((t, p) => t + p.x, 0) / at.length, z: at.reduce((t, p) => t + p.z, 0) / at.length }
  }
  for (const { kind, door, cells } of buildings) {
    const own = new Set(cells)
    // R126 (c) (2026-12-18, "nothing that cannot be seen stops a walk"): the shut visitor center and the
    // lab are solid where they are drawn, their asset's footprint at the middle of their cells. (Their
    // whole cells were boxed: up to 12 m of open ground round each that stopped you with nothing there.)
    if (kind === 'visitorCenter' || kind === 'lab') {
      const [sx, , sz] = assetSpec(kind === 'lab' ? 'building.lab' : 'building.visitor-center').size
      const c = middle(cells)
      box(`${kind}:drawn`, { x: c.x - sx / 2, z: c.z - sz / 2 }, { x: c.x + sx / 2, z: c.z + sz / 2 }, true)
      continue
    }
    // R126 (c): the command center you sat in is the opening's set, which nobody goes back into: its
    // tunnel's berm from the door inward and its dome beyond (OPENING_PLAN, opening.tunnel and the torn
    // building.bunker the night draws there). Its cell's walls stood up to 12 m out from the tunnel and
    // left the dome, which stands past the cell, open to walk into (strangers E and F: "an invisible
    // block in the dark", "I walked into the wall and slid inside it").
    if (kind === 'bunker') {
      const out = outward(door)
      const edgeAt = { x: (cellX(door.inside) + 0.5 + out.x / 2) * m, z: (cellY(door.inside) + 0.5 + out.z / 2) * m }
      const inward = (v: number, u: number): Vec2 => ({ x: edgeAt.x - out.x * v + out.z * u, z: edgeAt.z - out.z * v + out.x * u })
      const half = (assetSpec('opening.tunnel').size[0] as number) / 2
      const a = inward(0, -half)
      const b = inward(OPENING_PLAN.tunnel.lengthMetres, half)
      box('bunker:tunnel', { x: Math.min(a.x, b.x), z: Math.min(a.z, b.z) }, { x: Math.max(a.x, b.x), z: Math.max(a.z, b.z) }, true)
      // As it is drawn, flat on eight sides with its door's posts out from the berm: a round one left the corners to walk into, and he stood in the wall and saw the room (2027-01-01); into the door as well, and there his hand was behind it.
      const drawn = (id: string, print: string, at: Vec2): void => (FOOTPRINTS[print] ?? []).forEach(([x0, x1, z0, z1], i) => onRectangle([x0, x1, z0, z1], at, exact.atan2(out.x, out.z), 1).forEach((shape, k) => void colliders.push({ id: `bunker:${id}${i === 0 && k === 0 ? '' : `:${i}.${k}`}`, shape, blocksMove: true, blocksSight: true })))
      drawn('dome', 'building.bunker:breached', inward(OPENING_PLAN.tunnel.lengthMetres + OPENING_PLAN.domeRadiusMetres, 0))
      drawn('door', 'opening.door:closed', inward(0, 0))
      continue
    }
    // Walls where the building is drawn: a spare command center's dome, the strongpoint's square.
    if (cells.length === 1 && kind.startsWith('center:')) {
      domeWalls(kind, door, (assetSpec('building.bunker').size[0] as number) / 2)
      continue
    }
    if (cells.length === 1 && kind === 'strongpoint') {
      squareWalls(kind, door, (assetSpec('building.strongpoint').size[0] as number) / 2)
      continue
    }
    for (const c of cells) {
      // The visitor center is shut at night: its door cell is as solid as the rest (look, 05:15Z).
      if (c !== door.inside || kind === 'visitorCenter') {
        const b = cellBounds(c)
        box(`${kind}:${c}`, b.min, b.max, true)
        continue
      }
      for (const { n, e } of sides(c)) {
        if (n !== null && own.has(n)) continue
        if (n === door.outside) wallWithGap(`${kind}:door`, e, W.doorWidth, W.wallThickness, true)
        else wall(`${kind}:wall:${n ?? 'edge'}`, e[0], e[1], W.wallThickness, true)
      }
    }
  }

  // Park vehicles and stores are solid cover. The breach draws them at the centre of these boxes.
  const cover = (asset: 'prop.jeep' | 'prop.crate', cell: SiteCell, dx: number, dz: number): void => {
    const at = cellCentreWorld(cell, m)
    const [w, , d] = assetSpec(asset).size
    const x = at.x + dx * m, z = at.z + dz * m
    box(`${asset}:${cell}`, { x: x - w/2, z: z - d/2 }, { x: x + w/2, z: z + d/2 }, true)
  }
  for (const station of park.stations) {
    cover('prop.jeep', station, -.28, 0)
    cover('prop.crate', station, .23, -.19)
  }
  // A station can occupy the lab approach. Its case already supplies that cell.
  if (!park.stations.includes(doors.lab.outside)) cover('prop.crate', doors.lab.outside, .29, .29)

  // Glass tunnels are tubes open only where the walk steps through them; r69: held pens are fenced
  // except at the gate.
  const steps = walkSteps(park)
  const isGlass = (c: SiteCell | null): boolean => c !== null && grid[c] === 'glass'
  for (let i = 0; i < grid.length; i++) {
    const c = i as SiteCell
    if (!isGlass(c)) continue
    for (const { n, e } of sides(c)) {
      if (n !== null && isWalkStep(steps, c, n)) continue
      wall(`glass:${c}:${n ?? 'edge'}`, e[0], e[1], W.glassThickness, false)
    }
  }
  for (const pen of park.pens) {
    const cells = penCells(pen)
    if (!cells.some((c) => grid[c] === 'heldPen' || grid[c] === 'gate')) {
      // An open gate (a pen whose animal is out): its leaves and hanging arm stand either side of the passage.
      const gate = gateInside(park, pen)
      const [a, b] = edge(gate.inside, gate.outside)
      const out = outward(gate)
      const mid = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }
      const half = (assetSpec('gate.pen').size[0] as number) / 2
      const along = { x: Math.abs(out.z), z: Math.abs(out.x) }
      const g = W.openGate
      const p = (t: number, d: number): Vec2 => ({ x: mid.x + along.x * t + out.x * d, z: mid.z + along.z * t + out.z * d })
      for (const s of [-1, 1]) {
        const side = s < 0 ? 'a' : 'b'
        wall(`gate:${pen.id}:${side}:pier`, p(s * g.hingeAlong, 0), p(s * half, 0), g.pierThickness, false)
        const tip = p(s * (g.hingeAlong - g.leafMetres * exact.cos(g.swingRadians)), g.hingeOut + g.leafMetres * exact.sin(g.swingRadians))
        wall(`gate:${pen.id}:${side}:leaf`, p(s * g.hingeAlong, g.hingeOut), tip, g.leafThickness, false)
      }
      continue
    }
    const inside = new Set(cells)
    const gate = gateInside(park, pen)
    for (const c of cells) {
      if (isGlass(c)) continue
      for (const { n, e } of sides(c)) {
        if (n !== null && inside.has(n)) continue
        if (isGlass(n)) continue
        // Round nineteen (stranger U, generate.ts `crossOk`): the gate is shut at night where it is drawn shut, so its
        // span collides with the fence either side of it (`gate:<pen>:shut`).
        if (c === gate.inside && n === gate.outside) {
          wallWithGap(`fence:${pen.id}:gate`, e, W.gateWidth, W.fenceThickness, false)
          const mid = { x: (e[0].x + e[1].x) / 2, z: (e[0].z + e[1].z) / 2 }
          const len = exact.hypot2(e[1].x - e[0].x, e[1].z - e[0].z)
          const u = { x: (e[1].x - e[0].x) / len, z: (e[1].z - e[0].z) / len }
          const h = W.gateWidth / 2
          wall(`gate:${pen.id}:shut`, { x: mid.x - u.x * h, z: mid.z - u.z * h }, { x: mid.x + u.x * h, z: mid.z + u.z * h }, W.fenceThickness, false)
        } else wall(`fence:${pen.id}:${c}:${n ?? 'edge'}`, e[0], e[1], W.fenceThickness, false)
      }
    }
  }

  // Core round nine (its ask 5): a ground's fence, on the edge between its cells and the rest, with a gate at its front
  // and its keeper's back gate; open where its animals are out (as a pen's whose animal is out: no fence stands), or as
  // the night has it (R149: whole, or broken open on the side its packs left by).
  for (const g of park.grounds ?? []) {
    const broken = fences.get(g.id)
    if (broken === undefined && g.out) continue
    const inside = new Set(g.cells)
    // Each gate opens from the ground's cell nearest it (as the night's walk graph reads it, ./band.ts).
    const apart = (a: SiteCell, b: SiteCell): number => Math.max(Math.abs((a % SITE.width) - (b % SITE.width)), Math.abs(Math.floor(a / SITE.width) - Math.floor(b / SITE.width)))
    const gates = [g.front, g.back].flatMap((out) => (out === null ? [] : [{ out, in: [...g.cells].sort((x, y) => apart(x, out) - apart(y, out) || x - y)[0] }]))
    for (const c of g.cells) {
      for (const { n, e } of sides(c)) {
        if ((n !== null && inside.has(n)) || broken?.has(c)) continue
        if (n !== null && gates.some((x) => x.in === c && x.out === n)) wallWithGap(`groundFence:${g.id}:gate:${n}`, e, W.gateWidth, W.fenceThickness, false)
        else wall(`groundFence:${g.id}:${c}:${n ?? 'edge'}`, e[0], e[1], W.fenceThickness, false)
      }
    }
  }

  // Look's ask of 2026-12-18 01:06Z: a viewing platform's legs and stairs, as drawn.
  for (const view of park.views) {
    if (view.kind === 'glass') continue
    const pen = park.pens.find((p) => p.id === view.pen)
    const cell = view.cells[0]
    if (!pen || cell === undefined) continue
    const at = cellCentreWorld(cell, m)
    const pc = penCells(pen)
    const xs = pc.map(cellX)
    const ys = pc.map(cellY)
    const towards = { x: ((Math.min(...xs) + Math.max(...xs) + 1) / 2) * m - at.x, z: ((Math.min(...ys) + Math.max(...ys) + 1) / 2) * m - at.z }
    const f = exact.atan2(towards.x, towards.z)
    // The view's frame: local +Z turned toward +X by the facing.
    const world = (lx: number, lz: number): Vec2 => ({ x: at.x + lx * exact.cos(f) + lz * exact.sin(f), z: at.z - lx * exact.sin(f) + lz * exact.cos(f) })
    const p = view.kind === 'deck' ? W.platforms.deck : W.platforms.viewing
    for (const s of [-1, 1])
      for (const x of p.legXs)
        for (const z of p.legZs) {
          if (view.kind === 'deck' && s > 0 && z < 0) continue
          colliders.push({ id: `view:${view.id}:leg:${s * x}:${z}`, shape: { kind: 'circle', center: world(s * x, z), radius: p.legRadius }, blocksMove: true, blocksSight: false })
        }
    const st = p.stairs
    if (st) for (const s of [-1, 1]) wall(`view:${view.id}:stairs:${s}`, world(s * st.x, st.fromZ), world(s * st.x, st.toZ), st.width, false)
    // R212 (ruling S): its exhibit sign's board.
    if (NIGHT_BODIES.on) {
      const e = NIGHT_BODIES.exhibit
      const spot = exhibitSignSpot(f)
      wall(`signBoard:view:${view.id}`, world(spot.x - e.half + e.depth / 2, spot.z), world(spot.x + e.half - e.depth / 2, spot.z), e.depth, false)
    }
  }

  // The coordinating session's ruling S (2026-12-21, R212; NIGHT_BODIES): what a park's stations and viewing decks stand
  // with is solid where the night draws it, laid here with the park's own buildings so a job's pad keeps clear of it: each
  // station's walls and counter (station.security at its cell's middle, its front +Z), the regulation sign beside it
  // (its middle at the station's width east and half that south, as breachScenery stands it), and each deck's exhibit
  // sign (on the platform's local X at half the platform's width, as viewEntities stands it).
  if (NIGHT_BODIES.on) {
    for (const s of park.stations) {
      const c = cellCentreWorld(s, m), turn = park.hutTurns?.[s]
      NIGHT_BODIES.station.forEach(([x0, x1, z0, z1, sight], i) =>
        colliders.push({ id: `stationBody:${s}#${i}`, shape: { kind: 'box', ...hutBox(c, turn, x0, x1, z0, z1) }, blocksMove: true, blocksSight: sight }))
      // R217: the counter beside the door stops a walk; one sees and shoots over it.
      const counter = NIGHT_BODIES.counter
      if (counter !== null) {
        const [x0, x1, z0, z1] = counter
        colliders.push({ id: counterId(s), shape: { kind: 'box', ...hutBox(c, turn, x0, x1, z0, z1) }, blocksMove: true, blocksSight: false })
      }
      colliders.push({ id: `stationBody:${s}#desk`, shape: { kind: 'box', ...hutBox(c, turn, ...NIGHT_BODIES.desk.box) }, blocksMove: true, blocksSight: false })
      const w = assetSpec('station.security').size[0] as number
      const r = NIGHT_BODIES.regulation
      // Summed in the order it always was, so that a night whose huts look south is the same to the bit (tools/level-pins.test.ts).
      const at = onHut(c, turn, w, w / 2), by = hutStep(turn, 1, 0)
      wall(`signBoard:station:${s}`, { x: at.x - r.half * by.x + (r.depth / 2) * by.x, z: at.z - r.half * by.z + (r.depth / 2) * by.z }, { x: at.x + r.half * by.x - (r.depth / 2) * by.x, z: at.z + r.half * by.z - (r.depth / 2) * by.z }, r.depth, false)
    }
  }

  // r74: trunks in forest cells.
  grid.forEach((kind, i) => {
    if (kind !== 'forest') return
    const c = i as SiteCell
    W.trunkSpots.forEach(([fx, fz], k) => {
      colliders.push({
        id: `trunk:${c}:${k}`,
        shape: { kind: 'circle', center: { x: (cellX(c) + fx) * m, z: (cellY(c) + fz) * m }, radius: W.trunkRadius },
        blocksMove: true,
        blocksSight: true,
      })
    })
  })

  // r73, r83, r91: where nothing attacks.
  const safeZones: LevelGeometry['safeZones'][number][] = []
  for (const s of park.stations) safeZones.push({ kind: 'station', cell: s, bounds: cellBounds(s) })
  // Inside a building is inside its walls as drawn: the strongpoint's square, the square within a dome.
  const around = (c: SiteCell, h: number): Bounds => {
    const at = cellCentreWorld(c, m)
    return { min: { x: at.x - h, z: at.z - h }, max: { x: at.x + h, z: at.z + h } }
  }
  safeZones.push({ kind: 'strongpoint', cell: doors.strongpoint.inside, bounds: around(doors.strongpoint.inside, (assetSpec('building.strongpoint').size[0] as number) / 2) })
  for (const corner of park.otherCenters) {
    const inside = buildingDoor(park, 'bunker', corner).inside
    safeZones.push({ kind: 'center', cell: inside, bounds: around(inside, (assetSpec('building.bunker').size[0] as number) / 2 / Math.SQRT2) })
  }
  for (const t of park.keeperTunnels) for (const c of t.cells) safeZones.push({ kind: 'underground', cell: c, bounds: cellBounds(c) })

  return { bounds, colliders, navCellSize: LEVEL.navCellSize, agentRadius: LEVEL.agentRadius, safeZones, groundSpeed: groundSpeedOf(park, grid) }
}

/** The ground's kinds that slow you at night (r74, R21); every other walkable kind is firm. */
const NIGHT_GROUND: Partial<Record<CellKind, keyof typeof GROUND>> = { open: 'meadow', emptyPen: 'meadow', heldPen: 'meadow', forest: 'forest' }

/**
 * r74, R21: at night the walk, the service roads, glass, gates and buildings are firm, and so are
 * viewing points and the ground beside a station, its door; meadow and pen ground slow you to 70%
 * and forest to 50%.
 */
export function groundSpeedOf(park: Pick<ParkState, 'views' | 'stations'>, grid: readonly CellKind[]): number[] {
  const speed = grid.map((kind) => GROUND[NIGHT_GROUND[kind] ?? 'firm'])
  const firm = [...park.views.flatMap((v) => v.cells), ...park.stations.flatMap((s) => neighbours(s))]
  for (const c of firm) if (grid[c] !== 'blocked') speed[c] = GROUND.firm
  return speed
}

/** In the bunker, facing out of its door. Yaw follows `forward` in src/core/geom/vec2.ts (0 faces -z). */
export function spawnOf(door: Door, cellWorldMetres: number): BreachLevel['spawn'] {
  const at = cellCentreWorld(door.inside, cellWorldMetres)
  const out = cellCentreWorld(door.outside, cellWorldMetres)
  // `+ 0` turns atan2's -0 (a door straight north) into 0, which a save keeps.
  return { at, yaw: exact.atan2(-(out.x - at.x), -(out.z - at.z)) + 0 }
}

// ---------------------------------------------------------------- indexes

// Indexes are built once per level object. A level is immutable, so the memo is invisible.
const colliderMemo = new WeakMap<BreachLevel, ColliderSet>()
const navMemo = new WeakMap<BreachLevel, NavGrid>()

export function levelColliders(level: BreachLevel): ColliderSet {
  let set = colliderMemo.get(level)
  if (!set) {
    // On a night with heights, what a walker on the ground meets; what is asked by height is src/core/ground's.
    set = createColliderSet(level.heights === undefined ? level.geometry.colliders : level.geometry.colliders.flatMap((c) => atGround(level, c)))
    colliderMemo.set(level, set)
  }
  return set
}

/** A collider as one on the ground there meets it: none that is stepped over, walked through or stands overhead; one lower than your eyes is seen over. */
function atGround(level: BreachLevel, c: Collider): readonly Collider[] {
  if (c.band === undefined) return [c]
  const { min, max } = shapeBounds(c.shape)
  const foot = groundAt(level, { x: (min.x + max.x) / 2, z: (min.z + max.z) / 2 })
  if (!c.blocksMove || c.band.to <= foot + HEIGHTS.step || c.band.from >= foot + HEIGHTS.you.stand) return []
  return [c.blocksSight && c.band.to < foot + PLAYER.eyeHeight ? { ...c, blocksSight: false } : c]
}

/**
 * The heart's ground, less its pens, once the night's rounds are laid: what walks this grid then is the big one and the plant-eaters, too
 * big for its doors (the hunters and you walk the net, src/core/ground/ways.ts).
 */
function shutGround(level: BreachLevel): Bounds[] {
  if (level.houses === undefined || level.prowl === undefined) return []
  const m = level.cellWorldMetres
  return level.grid.flatMap((kind, c): Bounds[] => {
    const at = cellCentreWorld(c as SiteCell, m)
    return kind !== 'path' || !inArea(level, at) ? [] : [{ min: { x: at.x - m / 2, z: at.z - m / 2 }, max: { x: at.x + m / 2, z: at.z + m / 2 } }]
  })
}

export function levelNav(level: BreachLevel): NavGrid {
  let nav = navMemo.get(level)
  if (!nav) {
    const g = level.geometry
    nav = buildNavGrid(levelColliders(level), g.bounds, g.navCellSize, g.agentRadius, [...hutFootprints(level), ...shutGround(level)])
    navMemo.set(level, nav)
  }
  return nav
}

/** The walking grid as the worker that laid the night made it (src/core/ground/made.ts). */
export function navMade(level: BreachLevel, nav: NavGrid, set: ColliderSet): void {
  colliderMemo.set(level, set)
  navMemo.set(level, nav)
}

/** R217: the id of a station's counter's body. */
export const counterId = (station: SiteCell): string => `stationBody:${station}#counter`

/**
 * R217 (NIGHT_BODIES.hut): the footprint of each station whose counter has its body, solid to the walking grid. Its door
 * is narrower than the grid passes, so the hut's middle would be a pocket no way reaches, and a way to the station is
 * sought from its middle; the grid's way to the station ends at its front, and you walk in through the door.
 */
export function hutFootprints(level: BreachLevel): readonly Bounds[] {
  return hutsOf(level).map((h) => h.footprint)
}

interface Hut {
  readonly footprint: Bounds
  /** The doorway's middle (NIGHT_BODIES.door): inside behind the door, and out in front of it. */
  readonly behind: Vec2
  readonly out: Vec2
  /** Its front runs north and south. */
  readonly across: boolean
}
const hutMemo = new WeakMap<BreachLevel, readonly Hut[]>()

function hutsOf(level: BreachLevel): readonly Hut[] {
  let huts = hutMemo.get(level)
  if (!huts) {
    const ids = new Set(level.geometry.colliders.filter((c) => c.id.endsWith('#counter')).map((c) => c.id))
    const [x0, x1, z0, z1] = NIGHT_BODIES.hut
    const { x, behind, out } = NIGHT_BODIES.door
    huts = level.stations.filter((s) => ids.has(counterId(s.cell))).map((s) => {
      const c = cellCentreWorld(s.cell, level.cellWorldMetres)
      return { footprint: hutBox(c, s.turn, x0, x1, z0, z1), behind: onHut(c, s.turn, x, behind), out: onHut(c, s.turn, x, out), across: s.turn === 1 || s.turn === 3 }
    })
    hutMemo.set(level, huts)
  }
  return huts
}

/**
 * R217: where a walker of the walking grid standing in a station's hut heads first: out by its door (behind the door,
 * then out in front of it), as the grid counts the hut solid and finds no way from inside it. Null outside every hut.
 */
export function outOfHut(level: BreachLevel, at: Vec2): Vec2 | null {
  const hut = hutAt(level, at)
  if (hut === undefined) return null
  return Math.abs(hut.across ? at.z - hut.behind.z : at.x - hut.behind.x) <= NIGHT_BODIES.door.half ? hut.out : hut.behind
}

/** R217: out in front of the door of the hut `at` stands in, where the grid's way from inside it begins; null outside every hut. */
export const doorstepOf = (level: BreachLevel, at: Vec2): Vec2 | null => hutAt(level, at)?.out ?? null

const hutAt = (level: BreachLevel, at: Vec2): Hut | undefined =>
  hutsOf(level).find((h) => at.x >= h.footprint.min.x && at.x <= h.footprint.max.x && at.z >= h.footprint.min.z && at.z <= h.footprint.max.z)

/** The world point at the centre of a site cell of this level. */
export const cellCentre = (level: BreachLevel, cell: SiteCell): { readonly x: number; readonly z: number } =>
  cellCentreWorld(cell, level.cellWorldMetres)

/**
 * What stops a walker at night, by kind (look's ask of 2026-12-19 14:25Z, stranger U: "fences at night are invisible
 * walls"): each collider that blocks movement, read from its id as buildGeometry and pads.ts write it. `reads`: how a
 * person should take it, a `line` met along its length (a rail, a fence, a gate, glass, the site's edge, water's edge)
 * or a `solid` thing (a building, its walls, a vehicle or crate, a platform's legs, a trunk, a relay's case). The first
 * pattern that matches is the kind; a collider none matches is null (none today: walls.test checks every one).
 */
export type { BlockerKind }
export const BLOCKERS: readonly { readonly id: RegExp; readonly kind: BlockerKind; readonly reads: 'line' | 'solid' }[] = [
  { id: /^site:/, kind: 'siteEdge', reads: 'line' },
  { id: /^water:/, kind: 'water', reads: 'line' },
  // A held pen's gate, shut at night: its span in the fence (the posts stand at its two ends).
  { id: /^gate:\d+:shut$/, kind: 'penGate', reads: 'line' },
  // An open gate's piers and leaves (a pen whose animal is out).
  { id: /^gate:\d+:[ab]:/, kind: 'openGate', reads: 'line' },
  { id: /^fence:\d+:/, kind: 'penFence', reads: 'line' },
  // A ground's fence either side of one of its gates (`groundFence:<ground>:gate:<outside cell>:a|b`): the gap between is the way in.
  { id: /^groundFence:\d+:gate:/, kind: 'groundGate', reads: 'line' },
  { id: /^groundFence:/, kind: 'groundFence', reads: 'line' },
  { id: /^glass:/, kind: 'glass', reads: 'line' },
  { id: /^prop\.(jeep|crate):/, kind: 'cover', reads: 'solid' },
  { id: /^view:\d+:(leg|stairs):/, kind: 'platform', reads: 'solid' },
  { id: /^trunk:/, kind: 'trunk', reads: 'solid' },
  { id: /^relay:\d+:case:/, kind: 'relayCase', reads: 'solid' },
  // home/rooms (src/core/breach/zones.ts): the foot of a keeper room's mast, and the block a hatch stands on.
  { id: /^mast:/, kind: 'post', reads: 'solid' },
  { id: /^hatch:/, kind: 'cover', reads: 'solid' },
  // What a torn fence leaves standing (src/core/breach/heights.ts).
  { id: /^torn:/, kind: 'penFence', reads: 'solid' },
  { id: /^(visitorCenter|lab|yard|bunker|strongpoint|center:\d+)[:]/, kind: 'building', reads: 'solid' },
  // R199 (F), under the map's night only (src/core/breach/wayBodies.ts): the checkpoint's booth, a wrecked helicopter, the town's gate.
  { id: /^way:booth:/, kind: 'booth', reads: 'solid' },
  { id: /^way:wreck:/, kind: 'wreck', reads: 'solid' },
  { id: /^way:gate:/, kind: 'townGate', reads: 'line' },
  { id: /^way:wall:/, kind: 'building', reads: 'line' },
  // R194 (A): the posts of the airfield's sign.
  { id: /^way:sign:/, kind: 'sign', reads: 'solid' },
  // R212 (S), every night (src/core/breach/bodies.ts): a kiosk, a parasol's table and stools, a lamp's, a banner's or a
  // flag's post, a signpost or sign, a palm's trunk, a station's walls and counter.
  { id: /^body:stall:/, kind: 'stall', reads: 'solid' },
  { id: /^body:table:/, kind: 'table', reads: 'solid' },
  { id: /^body:(post|pole):/, kind: 'post', reads: 'solid' },
  { id: /^body:signpost:/, kind: 'signpost', reads: 'solid' },
  { id: /^body:trunk:/, kind: 'trunk', reads: 'solid' },
  { id: /^stationBody:/, kind: 'station', reads: 'solid' },
  { id: /^signBoard:/, kind: 'signpost', reads: 'solid' },
  // The houses and what stands in them (built.ts builtColliders); the land's walls, its bridges' rails, and what stands on it.
  { id: /^built:[^:]+:rail:/, kind: 'platform', reads: 'line' },
  { id: /^built:/, kind: 'building', reads: 'solid' },
  { id: /^(edge|pipe):/, kind: 'building', reads: 'solid' },
  { id: /^deck:/, kind: 'platform', reads: 'line' },
  { id: /^land:/, kind: 'building', reads: 'solid' },
  // What the player set out by day (src/core/breach/ownScenery.ts).
  { id: /^own:stall:/, kind: 'stall', reads: 'solid' },
  { id: /^own:(lamp|roof):/, kind: 'post', reads: 'solid' },
  { id: /^own:(trees|shade|post):/, kind: 'trunk', reads: 'solid' },
  { id: /^own:bench:/, kind: 'table', reads: 'solid' },
  { id: /^own:/, kind: 'building', reads: 'solid' },
  { id: /^line:\d+:\d+:rail/, kind: 'platform', reads: 'line' },
  { id: /^line:/, kind: 'platform', reads: 'solid' },
]

export function blockerKindOf(collider: Pick<Collider, 'id' | 'blocksMove'>): (typeof BLOCKERS)[number] | null {
  if (!collider.blocksMove) return null
  return BLOCKERS.find((b) => b.id.test(collider.id)) ?? null
}
