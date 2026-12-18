/**
 * Unit `park-screens`. The builder's view model: the site, everything placed as entities for the
 * top-down rig, the ghost under the cursor with its refusals, the walk and its moments, the
 * regulation overlay, the ratings panel with the two gaps to the next gate, the palette, and the
 * command centers with the one the player occupies and what it watches (R39).
 */
import { handRisk, opsDaysAhead, WHOLE_WEEK, weekRisk, type DaysAhead } from '../ops/weekRisk.ts'
import type { AssetName } from '../../contract/asset-names.ts'
import type { BuildingKind, BuildRound, BuilderCommand, PlacedRef, Refusal } from '../../contract/builder.ts'
import type { BuildAct, GameEvent, OperationsAct, SeedAct } from '../../contract/game.ts'
import type { PenId, SiteCell } from '../../contract/ids.ts'
import type { FenceTier, ParkState, RiskRecord, SpeciesId } from '../../contract/park.ts'
import type { Gate, GateReport, ValueChange, ValueGauge } from '../../contract/ratings.ts'
import { shownValue, type ShownValue } from '../ratings/shown.ts'
import type { BuilderCursor, BuilderTool, BuilderView, CommandCenterView, EntityView, ExhibitRecord, GhostView, GroundOutline, MeadowView, PaletteEntry, WalkRun, PenPlan, RatingsPanel, SeatReach, SoundCue, Vec3, WalkMarker } from '../../contract/view.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { REACTION_LINES } from '../data/advisor.ts'
import { FUNDING, MONEY } from '../data/economy.ts'
import { BUILDING_PART, FENCES, PARTS } from '../data/parts.ts'
import { DEFECTS, SEAT } from '../data/risk.ts'
import { CELL_WORLD_METRES, SITE } from '../data/scale.ts'
import { SPECIES, SPECIES_IDS } from '../data/species.ts'
import { cellAt, cellCentreWorld, cellX, cellY } from '../ids.ts'
import { applyCommand, buildingRefusals, checkCommand, describeRefusal, spurTo } from '../park/commands.ts'
import { allPenFacts, commandCenterCorners, defectRoll, gapBetween, networkCells, serviceRoads, walkCheck, watchedPens } from '../park/facts.ts'
import { buildingCells, cashOf, neighbours, penCells, penSide } from '../park/footprint.ts'
import { regulationOverlay } from '../park/regulation.ts'
import { demoDay, gateReport, seriesBToSpend } from '../ratings/funding.ts'
import { ratePark } from '../ratings/rate.ts'
import { valueChange } from '../ratings/valueChange.ts'
import { createRng } from '../rng.ts'
import { PLAN_LOOK } from '../data/planLook.ts'
import { builderAdvice, introduced, pensOnWalk } from './advisor.ts'
import { allStationStaff } from './staff.ts'
import { soundsFor } from './sounds.ts'

const M = CELL_WORLD_METRES

// ---------------------------------------------------------------- entities

const v3 = (x: number, y: number, z: number): Vec3 => ({ x, y, z })

function entity(key: string, asset: AssetName, at: Vec3, extra: Partial<EntityView> = {}): EntityView {
  return { key, asset, at, facing: 0, clip: null, clipTime: 0, scale: 1, length: null, tint: 'none', ...extra }
}

/** The centre of a block of cells in world metres, on the ground. */
function centreOf(cells: readonly SiteCell[], y = 0): Vec3 {
  let x = 0
  let z = 0
  for (const c of cells) {
    const w = cellCentreWorld(c, M)
    x += w.x
    z += w.z
  }
  const n = Math.max(1, cells.length)
  return v3(x / n, y, z / n)
}

/** Facing that turns an asset's +Z front from `from` toward `to`. */
const facingToward = (from: Vec3, to: Vec3): number => Math.atan2(to.x - from.x, to.z - from.z)

/** Tiles sit just above one another so they never fight for depth. */
const LAYER = { terrain: 0.01, pen: 0.02, road: 0.03, path: 0.04 } as const

const TERRAIN_TILE = { ridge: 'ground.ridge', water: 'ground.water' } as const satisfies Record<string, AssetName>

const buildingAsset = (kind: BuildingKind): AssetName => PARTS[BUILDING_PART[kind]].assets[0] as AssetName

const BUILDING_CLIP = { visitorCenter: null, lab: null, bunker: 'closed', strongpoint: 'closed' } as const

/** The pen's number as its gate and ground print it, 1 to 99: its id counted from one (the breach's gate shows the same). */
export const penNumber = (pen: PenId): number => (pen % 99) + 1
/** The pen's number as the map prints it, two digits: 03. */
export const penLabel = (pen: PenId): string => String(penNumber(pen)).padStart(2, '0')

/** The side of a pen its gate stands on, and which cell along that side (counted from the low corner) the gate cell faces. */
export interface GateSide {
  readonly side: Side
  readonly along: number
}

type Side = 'north' | 'east' | 'south' | 'west'

/** Where the gate cell `gate` touches the pen: the side it is on and the pen cell it faces along that side. */
export function gateSide(pen: ParkState['pens'][number], gate: SiteCell): GateSide | null {
  const n = penSide(pen)
  const dx = cellX(gate) - cellX(pen.corner)
  const dy = cellY(gate) - cellY(pen.corner)
  if (dy === -1 && dx >= 0 && dx < n) return { side: 'north', along: dx }
  if (dy === n && dx >= 0 && dx < n) return { side: 'south', along: dx }
  if (dx === -1 && dy >= 0 && dy < n) return { side: 'west', along: dy }
  if (dx === n && dy >= 0 && dy < n) return { side: 'east', along: dy }
  return null
}

/** Each side's outward facing (an asset's +Z front turned out of the pen) and how to walk along it from the low corner. */
const SIDE_LAY: Readonly<Record<Side, { readonly facing: number; readonly start: (x0: number, z0: number, span: number) => readonly [number, number]; readonly along: readonly [number, number] }>> = {
  north: { facing: Math.PI, start: (x0, z0) => [x0, z0], along: [1, 0] },
  south: { facing: 0, start: (x0, z0, span) => [x0, z0 + span], along: [1, 0] },
  west: { facing: -Math.PI / 2, start: (x0, z0) => [x0, z0], along: [0, 1] },
  east: { facing: Math.PI / 2, start: (x0, z0, span) => [x0 + span, z0], along: [0, 1] },
}

/**
 * A pen as the picked look lays one (brochure.md, "Grid conventions"): its paddock ground stretched
 * over the square, fences in bays along each side (r12, r13), and on the side that faces the walk the
 * gate in place of the middle bay of the cell the gate cell touches; gate and ground print the pen's number.
 */
function penEntities(pen: ParkState['pens'][number], gate: SiteCell, tint: EntityView['tint']): EntityView[] {
  const side = penSide(pen)
  const x0 = cellX(pen.corner) * M
  const z0 = cellY(pen.corner) * M
  const span = side * M
  const fence = FENCES[pen.tier].asset
  const bay = assetSpec(fence).size[0]
  const baysPerCell = Math.round(M / bay)
  const number = penNumber(pen.id)
  const out: EntityView[] = []
  const mid = centreOf(penCells(pen))
  const gd = assetSpec('ground.pen').size[2]
  out.push(entity(`pen:${pen.id}:ground`, 'ground.pen', v3(mid.x, LAYER.pen, mid.z), { length: span, scale: span / gd, tint, variant: number }))
  const door = gateSide(pen, gate)
  for (const name of ['north', 'east', 'south', 'west'] as const) {
    const lay = SIDE_LAY[name]
    const [sx, sz] = lay.start(x0, z0, span)
    const [ax, az] = lay.along
    const at = (metres: number) => v3(sx + ax * metres, 0, sz + az * metres)
    // A run of bays from `a` to `b` metres along the side, still, so its bays are laid whole and shared.
    const run = (key: string, a: number, b: number) => {
      if (b - a < bay / 2) return
      out.push(entity(`pen:${pen.id}:fence:${name}${key}`, fence, at((a + b) / 2), { facing: lay.facing, length: b - a, tint }))
    }
    if (door?.side !== name) {
      run('', 0, span)
      continue
    }
    const gateBay = door.along * baysPerCell + Math.floor(baysPerCell / 2)
    run(':a', 0, gateBay * bay)
    run(':b', (gateBay + 1) * bay, span)
    out.push(entity(`pen:${pen.id}:gate`, 'gate.pen', at((gateBay + 0.5) * bay), { facing: lay.facing, clip: 'closed', tint, variant: number }))
  }
  // Life size: the plan grows it with the view, as it does the guests, so it reads at every zoom.
  out.push(entity(`pen:${pen.id}:animal`, SPECIES[pen.species].asset, mid, { clip: 'idle', tint }))
  return out
}

/** A thing standing on `cells` cells across, drawn to fill PLAN_LOOK.buildingFill of them from above. */
function fill(asset: AssetName, cells: number): number {
  const [w, , d] = assetSpec(asset).size
  return Math.max(1, (cells * M * PLAN_LOOK.buildingFill) / Math.max(w, d))
}

/** Each pen as the plan draws it. */
/** R50: the deck where guests feed `pen`'s animal by hand (PLAN_LOOK.handFed), its middle in world metres. */
function feedingAt(park: ParkState, pen: ParkState['pens'][number]): PenPlan['feeding'] {
  if (!(PLAN_LOOK.handFed.species as readonly string[]).includes(pen.species)) return null
  const deck = park.views.find((v) => v.pen === pen.id && v.kind === 'deck')
  const cell = deck?.cells[0]
  return cell === undefined ? null : { x: (cellX(cell) + 0.5) * M, z: (cellY(cell) + 0.5) * M }
}

export function penPlans(park: ParkState, risk: RiskRecord, ahead: DaysAhead = WHOLE_WEEK): PenPlan[] {
  const facts = allPenFacts(park, risk)
  const seen = new Set(ratePark(park, risk).moments.map((m) => m.pen))
  const week = new Map(weekRisk(park, risk, ahead).map((r) => [r.pen, r]))
  return park.pens.map((pen) => ({
    pen: pen.id,
    species: pen.species,
    x: cellX(pen.corner) * M,
    z: cellY(pen.corner) * M,
    span: penSide(pen) * M,
    tier: pen.tier,
    hungry: facts.get(pen.id)?.hungry ?? false,
    watched: facts.get(pen.id)?.watched ?? false,
    defectFound: (facts.get(pen.id)?.watched ?? false) && defectRoll(park.mapSeed, pen.id) < DEFECTS.chance,
    unseen: !seen.has(pen.id),
    animal: `pen:${pen.id}:animal`,
    feeding: feedingAt(park, pen),
    weekChance: week.get(pen.id)?.chance ?? 0,
    breakoutCostM: week.get(pen.id)?.breakoutCostM ?? 0,
  }))
}

/** Each pen's exhibit record, for the paper map and the breach to lay the same exhibit the builder does (brochure.md "Inside the fence"). */
export function exhibitRecords(park: ParkState): ExhibitRecord[] {
  return park.pens.map((pen) => ({ pen: pen.id, species: pen.species, x: cellX(pen.corner) * M, z: cellY(pen.corner) * M, span: penSide(pen) * M, feeding: feedingAt(park, pen) }))
}

/** R94: the opening days a park being built or rebuilt still has ahead of it. */
function daysAheadOf(state: SeedAct | BuildAct | OperationsAct): DaysAhead {
  if (state.act === 'operations') return opsDaysAhead(state)
  return state.act === 'build' && state.round === 'bridge' ? { days: FUNDING.bridgeDays, forced: false } : WHOLE_WEEK
}

const FOREST_TREES = ['plant.sea-almond', 'plant.areca', 'plant.sea-almond', 'plant.heliconia'] as const satisfies readonly AssetName[]
/** One size range for every tree on the plan (PLAN_LOOK.treeScale), from a roll in [0, 1). */
const treeSize = (roll: number): number => PLAN_LOOK.treeScale[0] + (PLAN_LOOK.treeScale[1] - PLAN_LOOK.treeScale[0]) * roll
/** A tree's colourway: green in turn, and now and then the look's orange crown (variant 2) as an accent. */
const treeVariant = (roll: number, i: number): number => (roll < PLAN_LOOK.orangeTreeShare ? 2 : i % 2)

/** The woods beyond the site: canopy only. */
const CANOPY = ['plant.sea-almond', 'plant.sea-almond', 'plant.areca'] as const satisfies readonly AssetName[]

/** Trees on a forest cell, placed by a stream named by the cell, so the same seed grows the same forest. */
function forestTrees(seed: number, cell: SiteCell, tint: EntityView['tint'], count: number): EntityView[] {
  const rng = createRng(seed).fork(`builder-trees:${cell}`)
  return Array.from({ length: count }, (_, i) => {
    const x = (cellX(cell) + 0.12 + 0.76 * rng.next()) * M
    const z = (cellY(cell) + 0.12 + 0.76 * rng.next()) * M
    return entity(`terrain:${cell}:tree:${i}`, FOREST_TREES[i % FOREST_TREES.length]!, v3(x, 0, z), { facing: rng.next() * 2 * Math.PI, scale: treeSize(rng.next()), tint, variant: treeVariant(rng.next(), i) })
  })
}

/** The look's walk tile masks (brochure.md, "Grid conventions"): an 8 m walk joining north 1, east 2, south 4, west 8. */
const MASK = { north: 1, east: 2, south: 4, west: 8 } as const
const STEP_OF: Readonly<Record<keyof typeof MASK, readonly [number, number]>> = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] }

/**
 * Each walk cell's tile mask: the sides on which it joins more walk, the visitor center (where the
 * walk starts and ends), a viewing point or a station. A cell that joins nothing is a whole paved square (0).
 */
export function walkMasks(park: ParkState): Map<SiteCell, number> {
  const joins = new Set<SiteCell>([...park.walk, ...buildingCells('visitorCenter', park.visitorCenter), ...park.stations])
  for (const v of park.views) if (v.kind !== 'glass') for (const c of v.cells) joins.add(c)
  return new Map(park.walk.map((c) => [c, joinMask(c, joins)]))
}

/** The sides on which `c` meets a cell of `joins`, as the look's tiles take them (north 1, east 2, south 4, west 8). */
function joinMask(c: SiteCell, joins: ReadonlySet<SiteCell>): number {
  let mask = 0
  for (const side of ['north', 'east', 'south', 'west'] as const) {
    const n = cellAt(cellX(c) + STEP_OF[side][0], cellY(c) + STEP_OF[side][1])
    if (n !== null && joins.has(n)) mask |= MASK[side]
  }
  return mask
}

/** Each water and ridge cell's tile mask: the sides on which it meets more of the same, so a run reads as one river or one bluff. */
export function terrainMasks(park: ParkState): Map<SiteCell, number> {
  const of = { water: new Set<SiteCell>(), ridge: new Set<SiteCell>() }
  park.terrain.forEach((t, i) => {
    if (t === 'water' || t === 'ridge') of[t].add(i as SiteCell)
  })
  const out = new Map<SiteCell, number>()
  for (const cells of Object.values(of)) for (const c of cells) out.set(c, joinMask(c, cells))
  return out
}

/**
 * What the look plants along a walk (drawn only, seeded by the map): a lamp beside each straight
 * run, flowers at the paving's edge, and now and then a tree on the open ground beside it. A tree
 * stands only on a cell that is open ground now, so building there clears it.
 */
function walkDressing(park: ParkState, masks: ReadonlyMap<SiteCell, number>, tint: EntityView['tint']): EntityView[] {
  const out: EntityView[] = []
  const d = PLAN_LOOK.walkDressing
  const taken = new Set<SiteCell>([...park.walk, ...park.stations, ...park.pens.flatMap(penCells), ...park.views.flatMap((v) => v.cells)])
  for (const kind of ['visitorCenter', 'lab', 'bunker', 'strongpoint'] as const) {
    const corner = park[kind]
    if (corner !== null) for (const c of buildingCells(kind, corner)) taken.add(c)
  }
  for (const [cell, mask] of masks) {
    const rng = createRng(park.mapSeed).fork(`walk-dress:${cell}`)
    const c = cellCentreWorld(cell, M)
    const alongX = mask === (MASK.east | MASK.west)
    const alongZ = mask === (MASK.north | MASK.south)
    if (alongX || alongZ) {
      // Lamps alternate sides down a straight run; flowers line both edges.
      const side = (cellX(cell) + cellY(cell)) % 2 === 0 ? 1 : -1
      const [lx, lz] = alongX ? [0, side * d.lampOffset] : [side * d.lampOffset, 0]
      out.push(entity(`walk:${cell}:lamp`, 'prop.lamp', v3(c.x + lx, 0, c.z + lz), { facing: alongX ? (side > 0 ? Math.PI : 0) : side > 0 ? -Math.PI / 2 : Math.PI / 2, tint }))
      for (const edge of [-1, 1]) {
        for (let k = 0; k < d.flowersPerEdge; k++) {
          const t = (k + 0.5) / d.flowersPerEdge - 0.5 + (rng.next() - 0.5) * 0.08
          const [fx, fz] = alongX ? [t * M, edge * d.flowerOffset] : [edge * d.flowerOffset, t * M]
          out.push(entity(`walk:${cell}:flower:${edge}:${k}`, 'plant.rosette', v3(c.x + fx, 0, c.z + fz), { facing: rng.next() * 2 * Math.PI, scale: d.flowerScale, tint, variant: 1 + (k % 3) }))
        }
      }
    }
    // A tree on the open ground beside the walk, near its edge.
    for (const side of ['north', 'east', 'south', 'west'] as const) {
      if ((mask & MASK[side]) !== 0 || rng.next() > d.treeChance) continue
      const n = cellAt(cellX(cell) + STEP_OF[side][0], cellY(cell) + STEP_OF[side][1])
      if (n === null || taken.has(n) || park.terrain[n] !== 'open') continue
      const [sx, sz] = STEP_OF[side]
      const out_ = M / 2 + d.treeBeyond[0] + rng.next() * (d.treeBeyond[1] - d.treeBeyond[0])
      const across = (rng.next() - 0.5) * M * 0.7
      const x = c.x + sx * out_ + (sz !== 0 ? across : 0)
      const z = c.z + sz * out_ + (sx !== 0 ? across : 0)
      const palm = rng.next() < d.palmShare
      const scale = treeSize(rng.next())
      out.push(entity(`walk:${cell}:tree:${side}`, palm ? 'plant.areca' : 'plant.sea-almond', v3(x, 0, z), { facing: rng.next() * 2 * Math.PI, scale, tint, variant: treeVariant(rng.next(), cellX(cell)) }))
      out.push(entity(`walk:${cell}:tree:${side}:foot`, 'plant.rosette', v3(x + 0.87 * scale, 0, z + 0.46 * scale), { scale, tint, variant: Math.floor(rng.next() * 4) }))
    }
  }
  return out
}

/** Every cell something is built on: pens, the walk, viewing points, stations, buildings, service roads and keeper tunnels' two ends. */
function builtCells(park: ParkState): Set<SiteCell> {
  const taken = new Set<SiteCell>([...park.walk, ...park.stations, ...park.pens.flatMap(penCells), ...park.views.flatMap((v) => v.cells), ...park.keeperTunnels.flatMap((t) => [t.cells[0], t.cells[t.cells.length - 1]].filter((c) => c !== undefined)), ...park.otherCenters.flatMap((c) => buildingCells('bunker', c))])
  for (const kind of ['visitorCenter', 'lab', 'bunker', 'strongpoint'] as const) {
    const corner = park[kind]
    if (corner !== null) for (const c of buildingCells(kind, corner)) taken.add(c)
  }
  for (const road of serviceRoads(park).values()) for (const c of road) taken.add(c)
  return taken
}

/**
 * The open meadow the island's flowers may grow on (art/land's `meadowPieces`, laid by the screens):
 * open ground with nothing built on it, and the map's seed that lays them.
 */
export function meadowOf(park: ParkState): MeadowView {
  const taken = builtCells(park)
  const masks = walkMasks(park)
  return {
    seed: park.mapSeed,
    clear: park.terrain.flatMap((t, i) => (t === 'open' && !taken.has(i as SiteCell) ? [i as SiteCell] : [])),
    walks: walkRuns(park),
    keepFree: [...junctionsOf(park, masks).map((c) => ({ ...xz(cellCentreWorld(c, M)), r: PLAN_LOOK.walkLife.junctionFree })), ...walkDressing(park, masks, 'none').flatMap((e) => (e.asset === 'prop.lamp' ? [{ ...xz(e.at), r: assetSpec('prop.lamp').size[0] / 2 }] : []))],
  }
}

const xz = (p: { readonly x: number; readonly z: number }) => ({ x: p.x, z: p.z })

/**
 * The public walk as ordered runs for art's walk helpers: the walk in its own order, each edge
 * between two cells once (a walk out and back to a viewing point lays its spur once), a new run
 * where the walk jumps, comes back over an edge it has walked, or meets water or a service road.
 */
export function walkRuns(park: ParkState): WalkRun[] {
  const roads = new Set([...serviceRoads(park).values()].flat())
  const broken = (c: SiteCell) => park.terrain[c] === 'water' || roads.has(c)
  const walked = new Set<string>()
  const runs: SiteCell[][] = []
  let run: SiteCell[] = []
  const close = () => {
    if (run.length > 1) runs.push(run)
    run = []
  }
  park.walk.forEach((c, i) => {
    const prev = park.walk[i - 1]
    if (broken(c)) return close()
    const edge = prev === undefined ? '' : prev < c ? `${prev}-${c}` : `${c}-${prev}`
    const joined = prev !== undefined && !broken(prev) && Math.abs(cellX(prev) - cellX(c)) + Math.abs(cellY(prev) - cellY(c)) === 1 && !walked.has(edge)
    if (!joined) {
      close()
      run = [c]
      return
    }
    walked.add(edge)
    if (run.length === 0) run.push(prev)
    run.push(c)
  })
  close()
  const top = LAYER.path + assetSpec('ground.path').size[1]
  return runs.map((r) => ({ key: `${r[0]}-${r[1]}`, points: r.map((c) => ({ ...cellCentreWorld(c, M), y: top })) }))
}

/** Walk cells where the walk forks or meets a stop (a viewing point, a station, the visitor center): their first metres stay clear. */
function junctionsOf(park: ParkState, masks: ReadonlyMap<SiteCell, number>): SiteCell[] {
  const walk = new Set(park.walk)
  return [...masks].flatMap(([c, mask]) => {
    let walkSides = 0
    let sides = 0
    for (const side of ['north', 'east', 'south', 'west'] as const) {
      if ((mask & MASK[side]) === 0) continue
      sides++
      const n = cellAt(cellX(c) + STEP_OF[side][0], cellY(c) + STEP_OF[side][1])
      if (n !== null && walk.has(n)) walkSides++
    }
    return sides > 2 || sides > walkSides ? [c] : []
  })
}

/**
 * The open meadow, dressed (drawn only, seeded by the map): now and then a clump of trees on a cell
 * of open ground with nothing built on or beside it, so the lawn between things is a meadow and not
 * an empty plane (round six: the far zoom was mostly bare lawn). The flowers at their feet are the
 * island's meadow now (art/land). Building on or beside a clump's cell clears it.
 */
function meadowDressing(park: ParkState, tint: EntityView['tint']): EntityView[] {
  const { chance, trees, palmShare } = PLAN_LOOK.meadowDressing
  const taken = builtCells(park)
  const out: EntityView[] = []
  park.terrain.forEach((t, i) => {
    const cell = i as SiteCell
    const x0 = cellX(cell)
    const y0 = cellY(cell)
    // Not on the site's edge, where the verge's hedge stands.
    if (t !== 'open' || x0 === 0 || y0 === 0 || x0 === SITE.width - 1 || y0 === SITE.height - 1) return
    const rng = createRng(park.mapSeed).fork(`meadow:${cell}`)
    if (rng.next() > chance) return
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const n = cellAt(x0 + dx, y0 + dy)
      if (n !== null && taken.has(n)) return
    }
    const c = cellCentreWorld(cell, M)
    const count = trees[0] + Math.floor(rng.next() * (trees[1] - trees[0] + 1))
    for (let k = 0; k < count; k++) {
      const x = c.x + (rng.next() - 0.5) * M * 0.7
      const z = c.z + (rng.next() - 0.5) * M * 0.7
      const scale = treeSize(rng.next())
      out.push(entity(`meadow:${cell}:tree:${k}`, rng.next() < palmShare ? 'plant.areca' : 'plant.sea-almond', v3(x, 0, z), { facing: rng.next() * 2 * Math.PI, scale, tint, variant: treeVariant(rng.next(), k) }))
    }
  })
  return out
}

/**
 * Everything placed in the park, keyed stably: the ground, terrain, pens with fences by tier and
 * gates, the walk, viewing points and glass, stations, buildings, service roads and keeper tunnels.
 * Shared by the builder and the console's small map.
 */
export function parkEntities(park: ParkState, risk: RiskRecord, tint: EntityView['tint'] = 'none'): EntityView[] {
  const out: EntityView[] = []
  const width = SITE.width * M
  const height = SITE.height * M
  // The meadow covers the site exactly: `length` stretches it along x, `scale` along z.
  out.push(entity('ground', 'ground.park', v3(width / 2, 0, height / 2), { length: width, scale: height / assetSpec('ground.park').size[2], tint }))
  const penOfCell = new Map(park.pens.flatMap((p) => penCells(p).map((c) => [c, p] as const)))
  const penned = new Set(penOfCell.keys())
  const terrainMask = terrainMasks(park)
  park.terrain.forEach((t, i) => {
    if (t === 'open') return
    const c = i as SiteCell
    const w = cellCentreWorld(c, M)
    if (t !== 'forest') {
      out.push(entity(`terrain:${c}`, TERRAIN_TILE[t], v3(w.x, LAYER.terrain, w.z), { tint, variant: terrainMask.get(c) ?? 0 }))
      return
    }
    // A forest is its floor (shade, as the look draws it) and its trees; inside a pen the paddock's ground and one tree.
    if (!penned.has(c)) out.push(entity(`terrain:${c}`, 'ground.forest', v3(w.x, LAYER.terrain, w.z), { tint }))
    const pen = penOfCell.get(c)
    const trees = forestTrees(park.mapSeed, c, tint, pen ? PLAN_LOOK.treesPerPenForestCell : PLAN_LOOK.treesPerForestCell)
    // A pen's tree stands on its dry ground, never in the pool the paddock prints across its north.
    out.push(...(pen ? trees.filter((e) => e.at.z - cellY(pen.corner) * M > penSide(pen) * M * PLAN_LOOK.pondReach) : trees))
  })

  const facts = allPenFacts(park, risk)
  for (const pen of park.pens) out.push(...penEntities(pen, facts.get(pen.id)?.gate ?? pen.corner, tint))

  const walk = new Set(park.walk)
  const masks = walkMasks(park)
  for (const c of walk) {
    const w = cellCentreWorld(c, M)
    out.push(entity(`walk:${c}`, 'ground.path', v3(w.x, LAYER.path, w.z), { tint, variant: masks.get(c) ?? 0 }))
  }
  out.push(...walkDressing(park, masks, tint))
  out.push(...meadowDressing(park, tint))

  // A service road strip runs along its own z: turned to lie along the road through each cell.
  const roads = new Map<SiteCell, number>()
  for (const road of serviceRoads(park).values()) {
    road.forEach((c, i) => {
      const next = road[i + 1] ?? road[i - 1] ?? c
      if (!walk.has(c) && !roads.has(c)) roads.set(c, cellX(next) !== cellX(c) ? Math.PI / 2 : 0)
    })
  }
  for (const [c, facing] of roads) {
    const w = cellCentreWorld(c, M)
    out.push(entity(`road:${c}`, 'ground.service-road', v3(w.x, LAYER.road, w.z), { tint, facing }))
  }

  for (const view of park.views) {
    const pen = park.pens.find((p) => p.id === view.pen)
    const target = pen ? centreOf(penCells(pen)) : null
    if (view.kind === 'glass') {
      view.cells.forEach((c, i) => {
        const w = cellCentreWorld(c, M)
        const next = view.cells[i + 1] ?? view.cells[i - 1] ?? c
        const facing = cellY(next) !== cellY(c) ? Math.PI / 2 : 0
        out.push(entity(`view:${view.id}:${i}`, 'tunnel.glass', v3(w.x, 0, w.z), { facing, length: M, tint }))
      })
      continue
    }
    const at = centreOf(view.cells)
    const asset = view.kind === 'deck' ? 'platform.deck' : 'platform.viewing'
    out.push(entity(`view:${view.id}`, asset, at, { facing: target ? facingToward(at, target) : 0, tint, scale: fill(asset, 1) }))
  }

  for (const s of park.stations) {
    const w = cellCentreWorld(s, M)
    const scale = fill('station.security', 1)
    out.push(entity(`station:${s}`, 'station.security', v3(w.x + 0.06 * M, 0, w.z), { tint, scale: scale * 0.8, variant: PLAN_LOOK.stationByDay }))
    out.push(entity(`jeep:${s}`, 'prop.jeep', v3(w.x - .34 * M, 0, w.z), { tint, scale: scale * 0.8 }))
  }

  for (const kind of ['visitorCenter', 'lab', 'bunker', 'strongpoint'] as const) {
    const corner = park[kind]
    if (corner === null) continue
    const footprint = PARTS[BUILDING_PART[kind]].footprint ?? { w: 1, h: 1 }
    const asset = buildingAsset(kind)
    out.push(entity(`building:${kind}`, asset, centreOf(buildingCells(kind, corner)), { clip: BUILDING_CLIP[kind], tint, scale: fill(asset, Math.min(footprint.w, footprint.h)) }))
  }
  // R39: the command centers the player built and does not sit in.
  for (const corner of park.otherCenters) {
    const footprint = PARTS[BUILDING_PART.bunker].footprint ?? { w: 1, h: 1 }
    const asset = buildingAsset('bunker')
    out.push(entity(`center:${corner}`, asset, centreOf(buildingCells('bunker', corner)), { clip: BUILDING_CLIP.bunker, tint, scale: fill(asset, Math.min(footprint.w, footprint.h)) }))
  }

  for (const tunnel of park.keeperTunnels) {
    tunnel.cells.forEach((c, i) => {
      const w = cellCentreWorld(c, M)
      const next = tunnel.cells[i + 1] ?? tunnel.cells[i - 1] ?? c
      const facing = cellY(next) !== cellY(c) ? Math.PI / 2 : 0
      out.push(entity(`tunnel:${tunnel.pen}:${i}`, 'tunnel.keeper', v3(w.x, -1, w.z), { facing, length: M, tint }))
    })
    const hatch = tunnel.cells[tunnel.cells.length - 1]
    if (hatch !== undefined) {
      const w = cellCentreWorld(hatch, M)
      out.push(entity(`tunnel:${tunnel.pen}:hatch`, 'tunnel.keeper.hatch', v3(w.x, 0, w.z), { clip: 'closed', tint }))
    }
  }
  return out
}

/**
 * The ground the view opens on: the outline round every cell something stands on (buildings, pens,
 * the walk, viewing points, stations) with PLAN_LOOK.openingRoomCells of ground round each, kept on
 * the site. An outline, not a box: an L of a park framed by its box leaves the frame half lawn.
 */
export function openingGround(park: ParkState): GroundOutline {
  const cells: SiteCell[] = [...park.walk, ...park.stations, ...park.views.flatMap((v) => v.cells), ...park.pens.flatMap(penCells), ...park.otherCenters.flatMap((c) => buildingCells('bunker', c))]
  for (const kind of ['visitorCenter', 'lab', 'bunker', 'strongpoint'] as const) {
    const corner = park[kind]
    if (corner !== null) cells.push(...buildingCells(kind, corner))
  }
  const site = { x: SITE.width * M, z: SITE.height * M }
  if (cells.length === 0) return [{ x: 0, z: 0 }, { x: site.x, z: 0 }, site, { x: 0, z: site.z }]
  const room = park.pens.length === 0 ? PLAN_LOOK.openingRoomCells.beforePens : PLAN_LOOK.openingRoomCells.withPens
  const cornersOf = (x: number, y: number, below = 0) =>
    [-room, 1 + room].flatMap((dx) => [-room, 1 + room].map((dz) => ({ x: Math.min(site.x, Math.max(0, (x + dx) * M)), z: Math.min(site.z + below, Math.max(0, (y + dz) * M)) })))
  const corners = cells.flatMap((c) => cornersOf(cellX(c), cellY(c)))
  // The way in: the verge's opening and the gate in the cell beyond the hall's south edge (brochure.md "The way in").
  if (park.visitorCenter !== null) corners.push(...buildingCells('visitorCenter', park.visitorCenter).flatMap((c) => cornersOf(cellX(c), cellY(c) + 1, M)))
  return convexHull(corners)
}

/** The corners of the smallest convex polygon round `points`, anticlockwise from the lowest x (Andrew's monotone chain). */
function convexHull(points: readonly { x: number; z: number }[]): GroundOutline {
  const sorted = [...points].sort((a, b) => a.x - b.x || a.z - b.z)
  const turn = (o: { x: number; z: number }, a: { x: number; z: number }, b: { x: number; z: number }) => (a.x - o.x) * (b.z - o.z) - (a.z - o.z) * (b.x - o.x)
  const half = (from: readonly { x: number; z: number }[]) => {
    const out: { x: number; z: number }[] = []
    for (const p of from) {
      while (out.length >= 2 && turn(out[out.length - 2]!, out[out.length - 1]!, p) <= 0) out.pop()
      out.push(p)
    }
    return out.slice(0, -1)
  }
  return [...half(sorted), ...half([...sorted].reverse())]
}

/** R39: the park's command centers, the one the player sits in first, and how far each would watch. */
export function commandCenters(park: ParkState): CommandCenterView[] {
  return commandCenterCorners(park).map((corner) => ({ ...centerAt(corner), corner, occupied: corner === park.bunker }))
}

/** A command center at `corner`: its middle and side, and how far it watches, in world metres. */
function centerAt(corner: SiteCell): SeatReach['center'] {
  const footprint = PARTS[BUILDING_PART.bunker].footprint ?? { w: 1, h: 1 }
  const span = Math.max(footprint.w, footprint.h) * M
  const at = centreOf(buildingCells('bunker', corner))
  return { x: at.x, z: at.z, span, watchMetres: SEAT.watchCells * M + span / 2 }
}

/** R39: what a command center placed or moved into by `command` would watch, for its reach on the plan; null for any other part. */
function seatOf(park: ParkState, command: BuilderCommand): SeatReach | null {
  const corner = command.kind === 'occupy' ? command.corner : command.kind === 'placeBuilding' && command.building === 'bunker' ? command.corner : null
  if (corner === null) return null
  const watched = watchedPens({ bunker: corner, pens: park.pens }, corner)
  return { center: centerAt(corner), watched: watched.map((p) => ({ x: cellX(p.corner) * M, z: cellY(p.corner) * M, span: penSide(p) * M })) }
}

// ---------------------------------------------------------------- rounds, the palette and the ghost

export function roundOf(state: SeedAct | BuildAct | OperationsAct): BuildRound {
  switch (state.act) {
    case 'seed':
      return 'seed'
    case 'build':
      return state.round
    case 'operations':
      return 'betweenDays'
  }
}

/** R34: the game places the visitor center and the lab; these are the player's. */
const LATER_BUILDINGS = ['bunker', 'strongpoint'] as const

const pricePerSide = (side: 3 | 4 | 5): number => {
  const cost = PARTS.pen.cost
  return cost.per === 'side' ? cost.costM[side] : cost.costM
}
const partCost = (kind: keyof typeof PARTS): number => {
  const cost = PARTS[kind].cost
  return cost.per === 'side' ? 0 : cost.costM
}

/** r10, r11: the side's price, the animal's price, and the delivery. */
export const penPrice = (species: SpeciesId): number => pricePerSide(SPECIES[species].builder.side) + SPECIES[species].builder.priceM + MONEY.deliveryM

/** Why a palette entry is shut in this round, in a few words. */
const LATER_ONLY = 'From Series A'

function palette(park: ParkState, round: BuildRound): PaletteEntry[] {
  const cash = cashOf(park)
  const seed = round === 'seed'
  const entry = (tool: BuilderTool, group: PaletteEntry['group'], label: string, costM: number, why: string | null, warning: string | null = null): PaletteEntry => ({
    tool,
    group,
    label,
    costM,
    affordable: costM <= cash,
    allowed: why === null,
    why,
    warning,
    shown: false,
  })
  const later = seed ? LATER_ONLY : null
  const out: PaletteEntry[] = []
  // R34: the visitor center and the lab stand from the start; the palette offers the two placed later.
  for (const building of LATER_BUILDINGS) {
    // R39: as many command centers as the player likes; one strongpoint.
    const why = building === 'strongpoint' && park.strongpoint !== null ? 'Already placed' : later
    out.push(entry({ tool: 'building', building }, 'buildings', PARTS[BUILDING_PART[building]].name, partCost(BUILDING_PART[building]), why))
  }
  for (const species of SPECIES_IDS) {
    const spec = SPECIES[species]
    out.push(entry({ tool: 'pen', species }, 'pens', `${spec.name} pen (${spec.builder.side}x${spec.builder.side})`, penPrice(species), !seed || spec.builder.starter ? null : 'Not a starter: from Series A'))
  }
  for (const tier of [1, 2, 3] as const satisfies readonly FenceTier[]) {
    out.push(entry({ tool: 'tier', tier }, 'fences', `${FENCES[tier].name} fence (per fence cell)`, FENCES[tier].costPerFenceCellM, null))
  }
  out.push(entry({ tool: 'walk' }, 'walk', `${PARTS.path.name} (per cell)`, partCost('path'), later))
  // The seed round takes one viewing point, on the demo pen.
  const view = seed && park.views.length > 0 ? 'The demo has its viewing point' : null
  out.push(entry({ tool: 'view', kind: 'platform' }, 'walk', PARTS.platform.name, partCost('platform'), view))
  out.push(entry({ tool: 'view', kind: 'deck' }, 'walk', PARTS.deck.name, partCost('deck'), view))
  out.push(entry({ tool: 'glass' }, 'walk', `${PARTS.glass.name} (per cell)`, partCost('glass'), later))
  out.push(entry({ tool: 'station' }, 'security', PARTS.station.name, partCost('station'), later))
  out.push(entry({ tool: 'tunnel' }, 'security', `${PARTS.keeperTunnel.name} (per cell)`, partCost('keeperTunnel'), later))
  out.push(entry({ tool: 'remove' }, 'tools', 'Remove', 0, null))
  return out
}

/**
 * Where a held part would go, so its rule is seen before a click is refused. Round five play: the
 * strongpoint and the command center keep their distance from each other and the strongpoint stays
 * near the walk (six probes to find that band). A station fits on any open cell, but the probes in
 * round five were on the walk itself ("The walk in the way"): its wash is the open cells beside the
 * walk and the service roads, where it covers most (its own road is free, and coverage counts along it).
 */
function fitsFor(park: ParkState, risk: RiskRecord, round: BuildRound, tool: BuilderTool): readonly SiteCell[] {
  const building = tool.tool === 'building' && (tool.building === 'strongpoint' || tool.building === 'bunker') ? tool.building : null
  if (building === null && tool.tool !== 'station') return []
  // A sweep of the site costs about 100 ms, so it is made once per park, round and part, not per pointer move.
  const key = `${round} ${building ?? 'station'}`
  const known = fitsMemo.get(park)?.get(key)
  if (known) return known
  const out: SiteCell[] = []
  // The money is the tip's to say; the map shows where the part would stand.
  const fits = (command: BuilderCommand) => {
    const check = checkCommand(park, risk, command, round)
    return check.ok || check.refusals.every((r) => r.code === 'cannotAfford')
  }
  if (building !== null) {
    for (let y = 0; y < SITE.height; y++) for (let x = 0; x < SITE.width; x++) {
      const corner = cellAt(x, y)
      if (corner === null || buildingRefusals(park, building, corner).length > 0) continue
      if (fits({ kind: 'placeBuilding', building, corner })) out.push(corner)
    }
  } else {
    // Before there is a walk, the walk starts at the visitor center.
    const walked = networkCells(park)
    const network = walked.size > 0 ? walked : new Set(buildingCells('visitorCenter', park.visitorCenter))
    const beside = new Set([...network].flatMap(neighbours).filter((c) => !network.has(c)))
    for (const cell of beside) if (fits({ kind: 'placeStation', cell })) out.push(cell)
  }
  fitsMemo.set(park, (fitsMemo.get(park) ?? new Map()).set(key, out))
  return out
}
const fitsMemo = new WeakMap<ParkState, Map<string, readonly SiteCell[]>>()

const penAt = (park: ParkState, cell: SiteCell) => park.pens.find((p) => penCells(p).includes(cell))

/**
 * The pen a viewing point at `cell` faces: the nearest; between two at the same distance, one nobody
 * sees yet (found by play: a deck between the raptors and the unseen diplodocus went to the raptors).
 */
function nearestPen(park: ParkState, cell: SiteCell) {
  const seen = new Set(park.views.map((v) => v.pen))
  let best: { pen: ParkState['pens'][number]; gap: number } | null = null
  for (const pen of park.pens) {
    const gap = gapBetween([cell], penCells(pen))
    if (!best || gap < best.gap || (gap === best.gap && seen.has(best.pen.id) && !seen.has(pen.id))) best = { pen, gap }
  }
  return best?.pen ?? null
}

/** The straight run of cells from the walk's end to `to` (end excluded) when they share a row or column, else just `to`. */
export function runTo(walk: readonly SiteCell[], to: SiteCell): SiteCell[] {
  const from = walk[walk.length - 1]
  if (from === undefined || from === to) return [to]
  const dx = cellX(to) - cellX(from)
  const dy = cellY(to) - cellY(from)
  if (dx !== 0 && dy !== 0) return [to]
  const steps = Math.abs(dx) + Math.abs(dy)
  const out: SiteCell[] = []
  for (let k = 1; k <= steps; k++) {
    const c = cellAt(cellX(from) + Math.sign(dx) * k, cellY(from) + Math.sign(dy) * k)
    if (c !== null) out.push(c)
  }
  return out
}

/**
 * The glass tunnel a click on `cell` of `pen` lays: right across the pen through that cell, from the
 * side nearest the walk's end (or the visitor center) to the far side (second first-timer, 2026-12-17:
 * a click on the pen "in line with the walk" was refused as not crossing a pen).
 */
export function glassAcross(park: ParkState, pen: ParkState['pens'][number], cell: SiteCell): SiteCell[] {
  const inside = penCells(pen)
  const xs = inside.map(cellX)
  const ys = inside.map(cellY)
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const from = park.walk[park.walk.length - 1] ?? buildingCells('visitorCenter', park.visitorCenter)[0]
  const fx = from === undefined ? x0 : cellX(from)
  const fy = from === undefined ? y0 : cellY(from)
  // Across the axis on which the walk lies outside the pen; along a row when it is off to a side.
  const outX = fx < x0 ? x0 - fx : fx > x1 ? fx - x1 : 0
  const outY = fy < y0 ? y0 - fy : fy > y1 ? fy - y1 : 0
  const row = outX >= outY
  const line = row ? xs.filter((_, i) => ys[i] === cellY(cell)).map((x) => cellAt(x, cellY(cell))) : ys.filter((_, i) => xs[i] === cellX(cell)).map((y) => cellAt(cellX(cell), y))
  const cells = line.filter((c): c is SiteCell => c !== null).sort((a, b) => (row ? cellX(a) - cellX(b) : cellY(a) - cellY(b)))
  const nearLow = row ? fx <= (x0 + x1) / 2 : fy <= (y0 + y1) / 2
  return nearLow ? cells : cells.reverse()
}

function placedAt(park: ParkState, cell: SiteCell): PlacedRef | null {
  const view = park.views.find((v) => v.cells.includes(cell))
  if (view) return { kind: 'view', view: view.id }
  if (park.stations.includes(cell)) return { kind: 'station', cell }
  for (const building of LATER_BUILDINGS) {
    const corner = park[building]
    if (corner !== null && buildingCells(building, corner).includes(cell)) return { kind: 'building', building }
  }
  const center = spareCenterAt(park, cell)
  if (center !== null) return { kind: 'center', corner: center }
  const tunnel = park.keeperTunnels.find((t) => t.cells.includes(cell))
  if (tunnel) return { kind: 'tunnel', pen: tunnel.pen }
  const pen = penAt(park, cell)
  return pen ? { kind: 'pen', pen: pen.id } : null
}

/** R39: the command center the player does not sit in that stands on `cell`, by its corner. */
const spareCenterAt = (park: ParkState, cell: SiteCell): SiteCell | null => park.otherCenters.find((c) => buildingCells('bunker', c).includes(cell)) ?? null

const TERRAIN_NAME = { forest: 'Forest', ridge: 'Ridge', water: 'River' } as const

/** What stands on `cell`, in a word or two, for the pointer's tip when no part is in hand. */
export function nameAt(park: ParkState, cell: SiteCell): string | null {
  const view = park.views.find((v) => v.cells.includes(cell))
  if (view) return view.kind === 'deck' ? PARTS.deck.name : view.kind === 'glass' ? PARTS.glass.name : PARTS.platform.name
  if (park.stations.includes(cell)) return PARTS.station.name
  if (spareCenterAt(park, cell) !== null) return PARTS.bunker.name
  for (const building of ['visitorCenter', 'lab', ...LATER_BUILDINGS] as const) {
    const corner = park[building]
    if (corner !== null && buildingCells(building, corner).includes(cell)) return PARTS[BUILDING_PART[building]].name
  }
  const pen = penAt(park, cell)
  // A pen says its animal and its number (second first-timer, 2026-12-17: two orange theropods, and no name on hover).
  if (pen) return `${SPECIES[pen.species].name} ${penLabel(pen.id)}`
  if (park.walk.includes(cell)) return PARTS.path.name
  const terrain = park.terrain[cell]
  return terrain === undefined || terrain === 'open' ? null : TERRAIN_NAME[terrain]
}

/**
 * R85: the cells a drag with the walk tool lays: what it crossed, less the walk it started on and the
 * walk it came back to. Its first cell is beside the walk it left; its last, beside the walk it joins.
 */
export function drawnWalk(walk: readonly SiteCell[], crossed: readonly SiteCell[]): SiteCell[] {
  const on = new Set(walk)
  let from = 0
  let to = crossed.length
  while (from < to && on.has(crossed[from]!)) from++
  while (to > from && on.has(crossed[to - 1]!)) to--
  return crossed.slice(from, to)
}

/** The command the held tool makes at the hovered cell, and the cells it covers; null when it has no target. */
export function commandAt(park: ParkState, cursor: BuilderCursor): { readonly command: BuilderCommand; readonly cells: readonly SiteCell[] } | null {
  const cell = cursor.hover
  if (cell === null) return null
  const tool = cursor.tool
  switch (tool.tool) {
    case 'inspect': {
      // R39: with nothing in hand, a click on another command center moves the player into it.
      const corner = spareCenterAt(park, cell)
      return corner === null ? null : { command: { kind: 'occupy', corner }, cells: buildingCells('bunker', corner) }
    }
    case 'building':
      return { command: { kind: 'placeBuilding', building: tool.building, corner: cell }, cells: buildingCells(tool.building, cell) }
    case 'pen':
      return { command: { kind: 'placePen', species: tool.species, corner: cell }, cells: penCells({ species: tool.species, corner: cell }) }
    case 'tier': {
      const pen = penAt(park, cell)
      return pen ? { command: { kind: 'setTier', pen: pen.id, tier: tool.tier }, cells: penCells(pen) } : null
    }
    case 'walk': {
      // A click on the walk behind its end takes the walk back to there, to turn somewhere new
      // (first-timer, 2026-12-17: a closed walk could not reach a new pen without undoing cell by cell).
      const at = park.walk.lastIndexOf(cell)
      if (cursor.drag.length === 0 && at >= 0 && at < park.walk.length - 1) return { command: { kind: 'trimWalk', count: park.walk.length - 1 - at }, cells: park.walk.slice(at + 1) }
      const cells = cursor.drag.length > 0 ? cursor.drag : runTo(park.walk, cell)
      return { command: { kind: 'extendWalk', cells }, cells }
    }
    case 'view': {
      const pen = nearestPen(park, cell)
      return pen ? { command: { kind: 'placeView', view: tool.kind, pen: pen.id, cell }, cells: [cell] } : null
    }
    case 'glass': {
      const pen = penAt(park, cell)
      if (!pen) return null
      const cells = cursor.drag.length > 0 ? cursor.drag : glassAcross(park, pen, cell)
      return { command: { kind: 'placeGlass', pen: pen.id, cells }, cells }
    }
    case 'station':
      return { command: { kind: 'placeStation', cell }, cells: [cell] }
    case 'tunnel': {
      const pen = penAt(park, cell)
      return pen ? { command: { kind: 'placeTunnel', pen: pen.id }, cells: penCells(pen) } : null
    }
    case 'remove': {
      const target = placedAt(park, cell)
      return target ? { command: { kind: 'remove', target }, cells: [cell] } : null
    }
  }
}

/**
 * The ghost with the command a click would send. `GhostView` has no command field, so the screen
 * reads it through this type (reported to the integrator as a contract gap).
 */
export type BuilderGhost = GhostView & { readonly command: BuilderCommand }

/** The walk is a loop once it has left the visitor center and come back to it. */
export function walkStateOf(park: ParkState): BuilderView['walkState'] {
  if (park.walk.length === 0) return 'none'
  const vc = buildingCells('visitorCenter', park.visitorCenter)
  const last = park.walk[park.walk.length - 1] as SiteCell
  const back = park.walk.length > 1 && vc.some((c) => gapBetween([c], [last]) === 1 && (cellX(c) === cellX(last) || cellY(c) === cellY(last)))
  return back ? 'closed' : 'open'
}

export const ghostCommand = (ghost: GhostView | null): BuilderCommand | null =>
  ghost !== null && 'command' in ghost ? (ghost as BuilderGhost).command : null

/** The park's valuation, thrill and fear after `command`; in the seed round the demo's thrill stands for thrill. */
function forecast(park: ParkState, risk: RiskRecord, command: BuilderCommand, round: BuildRound): GhostView['after'] {
  const applied = applyCommand(park, risk, command, round)
  if (!('park' in applied)) return null
  const r = ratePark(applied.park, applied.risk)
  const thrill = round === 'seed' ? demoDay(applied.park, applied.risk).demoThrill : r.thrill
  return { valuationM: r.valuationM, thrill, fear: r.fear }
}

/** R66: what the command would do to the value, and why; null in the seed round, where the demo's thrill stands for value. */
function valueOf(park: ParkState, risk: RiskRecord, command: BuilderCommand, round: BuildRound): ValueChange | null {
  if (round === 'seed') return null
  const applied = applyCommand(park, risk, command, round)
  return 'park' in applied ? valueChange(park, risk, command, applied.park, applied.risk) : null
}

/** R94: what the command risks this week, and the chance for the pen it is about; null in the seed round. */
function riskOf(park: ParkState, risk: RiskRecord, command: BuilderCommand, round: BuildRound): GhostView['risk'] {
  if (round === 'seed') return null
  const applied = applyCommand(park, risk, command, round)
  if (!('park' in applied)) return null
  const pen = command.kind === 'placePen' ? (applied.park.pens.find((p) => !park.pens.some((q) => q.id === p.id))?.id ?? null) : 'pen' in command ? command.pen : null
  return handRisk(park, risk, pen, applied.park, applied.risk)
}

function ghostOf(park: ParkState, risk: RiskRecord, round: BuildRound, cursor: BuilderCursor): BuilderGhost | null {
  const at = commandAt(park, cursor)
  if (!at) return null
  const check = checkCommand(park, risk, at.command, round)
  const spur = at.command.kind === 'placeView' && round !== 'seed' ? (spurTo(park, at.command.cell)?.cells ?? []) : []
  if (check.ok) return { cells: at.cells, ok: true, costM: check.costM, why: [], refusals: [], command: at.command, after: forecast(park, risk, at.command, round), value: valueOf(park, risk, at.command, round), risk: riskOf(park, risk, at.command, round), spur, seat: seatOf(park, at.command) }
  const short = check.refusals.find((r) => r.code === 'cannotAfford')
  return {
    cells: at.cells,
    ok: false,
    costM: short?.code === 'cannotAfford' ? short.costM : 0,
    why: check.refusals.map(describeRefusal),
    refusals: check.refusals,
    command: at.command,
    after: null,
    value: null,
  }
}

/**
 * R66: the value against the gate, as one figure: the demo's Series A in the seed round, the IPO's
 * valuation after, held still while the walk is edited and with unseen animals at cost (R76, `shownValue`).
 */
export function gaugeOf(report: GateReport, shown: ShownValue | null = null): ValueGauge {
  const valueM = shown?.valueM ?? report.valuationM
  return {
    valueM,
    targetM: report.targetM,
    share: report.targetM > 0 ? Math.max(0, valueM / report.targetM) : 0,
    gate: report.gate,
    pendingM: shown?.pendingM ?? null,
    outOfSightM: shown?.outOfSightM ?? 0,
  }
}

// ---------------------------------------------------------------- the walk, ratings and the main button

function ratingsPanel(park: ParkState, risk: RiskRecord, gate: Gate): RatingsPanel {
  const r = ratePark(park, risk)
  return {
    thrill: r.thrill,
    fear: r.fear,
    fearBand: r.fearBand,
    guestQuote: r.guestQuote,
    appeal: r.appeal,
    guestsPerDay: r.guestsPerDay,
    ticketDollars: r.ticketDollars,
    revenueM: r.revenueM,
    multiple: r.multiple,
    valuationM: r.valuationM,
    lines: r.breakdown,
    moments: r.moments,
    gate: gateReport(park, risk, gate),
  }
}

function stopMarkers(park: ParkState, risk: RiskRecord, ratings: RatingsPanel): WalkMarker[] {
  const check = walkCheck(park)
  const reached = new Map(check.ok ? check.stops.map((s) => [s.view, s.at]) : [])
  const facts = allPenFacts(park, risk)
  const out: WalkMarker[] = []
  park.stops.forEach((id, order) => {
    const view = park.views.find((v) => v.id === id)
    if (!view) return
    const at = reached.get(id)
    const cell = (at === undefined ? undefined : park.walk[at]) ?? view.cells[0]
    if (cell === undefined) return
    const moment = ratings.moments.find((m) => m.view === id)
    const pen = facts.get(view.pen)
    const tags: WalkMarker['tags'][number][] = []
    if (moment?.reveal) tags.push('reveal')
    if (moment?.finale) tags.push('finale')
    if (pen?.hungry) tags.push('hungry')
    if (view.kind === 'deck') tags.push('deck')
    if (view.kind === 'glass') tags.push('glass')
    if (park.terrain[cell] === 'ridge') tags.push('ridge')
    if (pen?.watched) tags.push('sweetSpot')
    out.push({ view: id, cell, order, thrill: moment?.thrill ?? 0, fear: moment?.fear ?? 0, tags })
  })
  return out
}

const MISSING_WORD: Readonly<Record<Extract<Refusal, { code: 'missing' }>['what'], string>> = {
  bunker: 'a command center',
  strongpoint: 'a strongpoint',
  demoPen: 'a demo pen',
  demoMoment: 'a viewing point on the demo pen',
  walk: 'a guest walk',
  view: 'a viewing point',
}

/**
 * R78: why the main button is shut, in a few words, naming the pen when a pen is the reason ("no
 * state exists in which the park cannot open without the screen naming the pen and the reason").
 */
export function advanceWhy(park: ParkState, refusal: Refusal): string {
  switch (refusal.code) {
    case 'missing':
      return `Needs ${MISSING_WORD[refusal.what]}`
    case 'stopNotReached': {
      const view = park.views.find((v) => v.id === refusal.view)
      const pen = view ? park.pens.find((p) => p.id === view.pen) : undefined
      return pen ? `The walk misses the ${SPECIES[pen.species].name.toLowerCase()} ${penLabel(pen.id)}'s viewing point` : describeRefusal(refusal)
    }
    default:
      return describeRefusal(refusal)
  }
}

/** R98: the part in the palette that answers a refusal of the main button, or null when none does (the walk lays itself). */
function lacksFor(refusal: Refusal | undefined, palette: readonly PaletteEntry[]): BuilderTool | null {
  if (!refusal) return null
  // The demo waits for an animal: the first one the palette shows is the one it lights (the seed's palette is the demo's animals).
  if (refusal.code === 'missing' && refusal.what === 'demoPen') return palette.find((e) => e.shown && e.tool.tool === 'pen')?.tool ?? null
  if (refusal.code === 'regulation') return { tool: 'station' }
  if (refusal.code !== 'missing') return null
  switch (refusal.what) {
    case 'bunker':
    case 'strongpoint':
      return { tool: 'building', building: refusal.what }
    case 'demoMoment':
    case 'view':
      return { tool: 'view', kind: 'platform' }
    default:
      return null
  }
}

function advanceOf(park: ParkState, risk: RiskRecord, round: BuildRound): { label: string; refusals: readonly Refusal[] } {
  if (round === 'betweenDays') return { label: 'Back to the console', refusals: [] }
  const command: BuilderCommand = round === 'seed' ? { kind: 'presentDemo' } : { kind: 'openPark' }
  const check = checkCommand(park, risk, command, round)
  return { label: round === 'seed' ? 'Present the demo' : 'Open the park', refusals: check.ok ? [] : check.refusals }
}

function demoOf(park: ParkState, risk: RiskRecord): BuilderView['demo'] {
  const demo = demoDay(park, risk)
  return { thrill: demo.demoThrill, needed: demo.gate, raiseM: gateReport(park, risk, 'seriesA').valuationM }
}

const GATE_OF: Readonly<Record<BuildRound, Gate>> = { seed: 'seriesA', seriesA: 'ipo', bridge: 'ipo', betweenDays: 'ipo' }

/** The top bar's name for each round; R75: the rebuild after Series B's day, when Series B has just been paid, is 'Series B'. */
const ROUND_TITLES: Readonly<Record<BuildRound, string>> = { seed: 'Seed round', seriesA: 'Series A', bridge: 'Bridge round', betweenDays: 'Rebuild' }
const roundTitle = (state: SeedAct | BuildAct | OperationsAct, round: BuildRound): string => (state.act === 'operations' && seriesBToSpend(state) ? 'Series B' : ROUND_TITLES[round])

export const soundsOf = (events: readonly GameEvent[]): SoundCue[] => (events.length > 0 ? soundsFor(events) : [])

/** Operations between days shows the builder for r56's rebuild. */
export function builderView(state: SeedAct | BuildAct | OperationsAct, cursor: BuilderCursor, events: readonly GameEvent[]): BuilderView {
  const { park, risk } = state
  const round = roundOf(state)
  const ratings = ratingsPanel(park, risk, GATE_OF[round])
  const demo = round === 'seed' ? demoOf(park, risk) : null
  const checked = advanceOf(park, risk, round)
  const advance = checked
  const shownPalette = palette(park, round).map((e) => ({ ...e, shown: introduced(e, park, round === 'seed') }))
  return {
    act: state.act,
    round,
    roundName: roundTitle(state, round),
    site: { width: SITE.width, height: SITE.height, terrain: park.terrain, cellWorldMetres: M },
    entities: parkEntities(park, risk),
    pens: penPlans(park, risk, daysAheadOf(state)),
    opening: openingGround(park),
    meadow: meadowOf(park),
    plaza: buildingCells('lab', park.lab),
    commandCenters: commandCenters(park),
    staff: allStationStaff(park),
    cashM: cashOf(park),
    palette: shownPalette,
    ghost: ghostOf(park, risk, round, cursor),
    route: park.walk,
    walkState: walkStateOf(park),
    stops: stopMarkers(park, risk, ratings),
    // A station in hand shows the coverage it is for (round five play: a stranger never pressed R); R hides it again.
    regulation: cursor.showRegulation !== (cursor.tool.tool === 'station') ? regulationOverlay(park) : null,
    fits: fitsFor(park, risk, round, cursor.tool),
    ratings,
    gauge: gaugeOf(ratings.gate, round === 'seed' ? null : shownValue(park, risk)),
    demo,
    advance: { label: advance.label, refusals: advance.refusals.map((r) => advanceWhy(park, r)), lacks: lacksFor(advance.refusals[0], shownPalette) },
    advice: builderAdvice(state, advance.refusals, demo),
    hoverName: cursor.tool.tool === 'inspect' && cursor.hover !== null ? nameAt(park, cursor.hover) : null,
    pensOnWalk: pensOnWalk(park),
    lighting: 'builderDay',
    sounds: soundsOf(events),
  }
}
