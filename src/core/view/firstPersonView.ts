/**
 * Unit `fp-view`. The first-person view model of the breach, the only first person in the game
 * (R31). The still scenery is built once per level; the frame view carries what moves.
 *
 * Every rule number comes from the data tables. The numbers in `LOOK` are presentation only (how
 * many trees a forest cell shows, how long a hit's member stays on screen), never rules.
 */
import type { ClipName } from '../../contract/asset-names.ts'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import type { Actor, ActorAttention, ActorMode, BreachEvent, BreachState, Hit } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { MemberId, RelayId, SiteCell } from '../../contract/ids.ts'
import type { BreachLevel, CellKind } from '../../contract/level.ts'
import type { ParkState, PenState, RiskRecord } from '../../contract/park.ts'
import type { EntityView, FirstPersonView, Glint, HudView, LampView, MapGround, MapMarker, MapView, OpeningMoment, Prompt, SceneryView, SoundCue, Vec3 } from '../../contract/view.ts'
import { AMMO, COMPANION, HOLDS, PLAYER } from '../data/breach.ts'
import { CABLE, EYES, FEEDING, FOOTFALLS, HAND_LAMP, HANDS, MAN_ROUTE, MAP_FACE, NIGHT_PLANTS, NIGHT_RAIL, PEN_GATE, RELAY_LOOK, SPARE_CENTER, STAMP, STATION_ROOM, STRONGPOINT_DOOR, WARNING } from '../data/look.ts'
import { FLARE, FODDER, HUNTER_SIGHT, LARGE, REACH, TRUCE } from '../data/animals.ts'
import { FENCES } from '../data/parts.ts'
import { CELL_WORLD_METRES, SITE, TICK_HZ } from '../data/scale.ts'
import { PACKS, SPECIES } from '../data/species.ts'
import { boardNumberOf, doorOpen, doorRelaysOf, holdSecondsOf, refugeDark, relayInReach } from '../breach/power.ts'
import { forward, type Vec2 } from '../geom/vec2.ts'
import { cellAt, cellX, cellY } from '../ids.ts'
import { buildingCells, penCells, penSide } from '../park/footprint.ts'
import { createRng } from '../rng.ts'
import { meadowOf, parkEntities, penNumber } from './builderView.ts'
import { bannerPosts, dressLevel, lampSpot, pavedLayout } from './dressing.ts'
import { openingFrame, openingScenery, standsOnTheSet } from './opening.ts'
import { soundsFor } from './sounds.ts'
import { nightFacts } from '../breach/ending.ts'
import { containStakes } from '../ratings/stakes.ts'

/** Presentation numbers: how things look, never what the rules decide. */
export const LOOK = {
  fovDegrees: 70,
  /** Seconds a hit shakes the camera and the member who took it stays in view. */
  hitShowSeconds: 1.6,
  /** Metres ahead of the eye where a member appears to take a hit. */
  memberAhead: 1.4,
  /** Metres ahead of the eye of the muzzle flash. */
  muzzleAhead: 0.9,
  /** Height of the rifle's line of fire for tracers and blood, metres. */
  shotHeight: 1.4,
  treesPerForestCell: 3,
  /** Shares of a cell: where a walk lamp stands off the cell centre. */
  lampOffset: 0.3,
  /** Every n-th walk cell (by x + y parity) carries a lamp. */
  lampEvery: 2,
  lampColour: 0xffd7a0,
  stationLampColour: 0x9fd8ff,
  flareColour: 0xff3b2a,
  /** An alpha headline is one larger animal (r61). */
  alphaScale: 1.4,
  /** Metres between members waiting side by side at a station. */
  memberSpacing: 1.2,
  /** A member of the party nearer you than this is at your shoulder, out of the frame: not drawn over the eye. */
  memberClearMetres: 0.9,
  /** The hands' interact pose while they hold the map up (the opening's, src/core/view/opening.ts). */
  mapHandsTime: 0.6,
  /** A member with you stands still once this close to the trail point they walk to (R55). */
  partyStillMetres: 0.3,
  /** Height of a burning flare's light, metres. */
  flareLightHeight: 1,
  /** Seconds the hands show a flare's throw (fp.hands' throw clip). */
  throwSeconds: 0.93,
  /** Metres from a station's side to its ammunition locker. */
  lockerBeside: 0.9,
  /** Height of the strongpoint's flight deck (building.strongpoint exports STRONGPOINT_DECK_HEIGHT = 8.01). */
  strongpointDeck: 8.01,
  /** A feeding pack's carcass lies this far from its cell centre, metres. */
  carcassOffset: 3,
} as const

// ---------------------------------------------------------------- small builders

const v3 = (x: number, y: number, z: number): Vec3 => ({ x, y, z })
const on = (p: Vec2, y = 0): Vec3 => ({ x: p.x, y, z: p.z })

function entity(key: string, asset: AssetName, at: Vec3, more: Partial<Omit<EntityView, 'key' | 'asset' | 'at'>> = {}): EntityView {
  return { key, asset, at, facing: 0, clip: null, clipTime: 0, scale: 1, length: null, tint: 'none', ...more }
}

/** Entity facing (0 leaves the front at +Z) that turns an asset's front toward `dir`. */
const facingToward = (dir: Vec2): number => Math.atan2(dir.x, dir.z)
/** Entity facing for a heading given as a yaw (0 faces -z, as `forward`). */
const facingOfYaw = (yaw: number): number => facingToward(forward(yaw))

const centreOf = (cell: SiteCell, m: number): Vec2 => ({ x: (cellX(cell) + 0.5) * m, z: (cellY(cell) + 0.5) * m })
const cellsCentre = (cells: readonly SiteCell[], m: number): Vec2 => {
  const xs = cells.map(cellX)
  const ys = cells.map(cellY)
  return { x: ((Math.min(...xs) + Math.max(...xs) + 1) / 2) * m, z: ((Math.min(...ys) + Math.max(...ys) + 1) / 2) * m }
}
const chebyshev = (a: SiteCell, b: SiteCell): number => Math.max(Math.abs(cellX(a) - cellX(b)), Math.abs(cellY(a) - cellY(b)))

/** The clip an asset offers from a preference list, or null when it offers none of them. */
function clipOf(asset: AssetName, ...wanted: ClipName[]): ClipName | null {
  const offered = assetSpec(asset).clips as readonly ClipName[]
  return wanted.find((c) => offered.includes(c)) ?? null
}

// ---------------------------------------------------------------- pens

type Edge = 'north' | 'south' | 'west' | 'east'
/** Entity facing that turns a span's front outward through each edge. */
const EDGE_FACING: Readonly<Record<Edge, number>> = { south: 0, north: Math.PI, west: -Math.PI / 2, east: Math.PI / 2 }

/** The edge of a pen square a cell of its ring lies on, south first (the walk usually runs south). */
function edgeOf(pen: PenState, cell: SiteCell): Edge {
  const side = penSide(pen)
  const x = cellX(cell) - cellX(pen.corner)
  const y = cellY(cell) - cellY(pen.corner)
  if (y === side - 1) return 'south'
  if (y === 0) return 'north'
  if (x === 0) return 'west'
  return 'east'
}

/**
 * The fence of one pen: spans along its four outer edges, the gate in the middle of the gate
 * cell's edge. A held pen's fence stands; a loose one (r69) leaves broken bays and an open gate.
 */
function penEntities(pen: PenState, gate: SiteCell, state: 'held' | 'loose', m: number, fenceClip: ClipName | null = null): EntityView[] {
  const side = penSide(pen)
  const x0 = cellX(pen.corner) * m
  const z0 = cellY(pen.corner) * m
  const s = side * m
  const out: EntityView[] = []
  const centre = { x: x0 + s / 2, z: z0 + s / 2 }
  const groundSize = assetSpec('ground.pen').size
  // The number painted on the pen by day is the number on its gate at night (the builder's penNumber).
  out.push(entity(`pen:${pen.id}:ground`, 'ground.pen', on(centre), { length: s, scale: s / groundSize[2], variant: penNumber(pen.id) }))
  const gateEdge = edgeOf(pen, gate)
  const gateAlong = gateEdge === 'north' || gateEdge === 'south' ? (cellX(gate) + 0.5) * m : (cellY(gate) + 0.5) * m
  const gateWidth = assetSpec('gate.pen').size[0]
  const edges: readonly { edge: Edge; from: number; fixed: number; alongX: boolean }[] = [
    { edge: 'north', from: x0, fixed: z0, alongX: true },
    { edge: 'south', from: x0, fixed: z0 + s, alongX: true },
    { edge: 'west', from: z0, fixed: x0, alongX: false },
    { edge: 'east', from: z0, fixed: x0 + s, alongX: false },
  ]
  const point = (alongX: boolean, along: number, fixed: number): Vec3 => (alongX ? v3(along, 0, fixed) : v3(fixed, 0, along))
  const fence = FENCES[pen.tier].asset
  for (const { edge, from, fixed, alongX } of edges) {
    const facing = EDGE_FACING[edge]
    if (state === 'loose') {
      if (edge === gateEdge) {
        out.push(entity(`pen:${pen.id}:debris`, 'prop.debris', point(alongX, gateAlong + gateWidth / 2, fixed), { facing }))
      }
      // Each cell of the edge keeps a displaced bay with its alarm lamp; the rest is down. No collider stands here (r69).
      // art/doors: not the bay across the open gate, which hid it (the stranger's frame 08, a lone post with a hanging red arm).
      for (let i = 0; i < side; i++) {
        if (edge === gateEdge && Math.abs(from + (i + 0.5) * m - gateAlong) < gateWidth / 2) continue
        out.push(entity(`pen:${pen.id}:broken:${edge}:${i}`, 'fence.broken', point(alongX, from + (i + 0.5) * m, fixed), { facing }))
      }
      continue
    }
    const pieces: [number, number][] = edge === gateEdge
      ? [[from, gateAlong - gateWidth / 2], [gateAlong + gateWidth / 2, from + s]]
      : [[from, from + s]]
    pieces.forEach(([a, b], i) => {
      if (b - a <= 0) return
      out.push(entity(`pen:${pen.id}:fence:${edge}:${i}`, fence, point(alongX, (a + b) / 2, fixed), { facing, length: b - a, clip: fenceClip }))
      if (pen.tier === 3) out.push(entity(`pen:${pen.id}:moat:${edge}:${i}`, 'ground.moat', point(alongX, (a + b) / 2, fixed), { facing, length: b - a }))
    })
  }
  const gateFixed = edges.find((e) => e.edge === gateEdge)!
  out.push(entity(`pen:${pen.id}:gate`, 'gate.pen', point(gateFixed.alongX, gateAlong, gateFixed.fixed), {
    facing: EDGE_FACING[gateEdge],
    clip: state === 'held' ? 'closed' : 'open',
    variant: PEN_GATE.nightVariant + penNumber(pen.id),
  }))
  return out
}

/** The gate cell: the level's `gate` cell in the pen, else the pen cell nearest the walk, else the south middle. */
function gateCell(pen: PenState, grid: readonly CellKind[] | null, walk: readonly SiteCell[]): SiteCell {
  const cells = penCells(pen)
  const marked = grid && cells.find((c) => grid[c] === 'gate')
  if (marked !== undefined && marked !== null) return marked
  const side = penSide(pen)
  const ring = cells.filter((c) => {
    const x = cellX(c) - cellX(pen.corner)
    const y = cellY(c) - cellY(pen.corner)
    return x === 0 || y === 0 || x === side - 1 || y === side - 1
  })
  let best: SiteCell | null = null
  let bestD = Infinity
  for (const c of ring) {
    for (const w of walk) {
      const d = chebyshev(c, w)
      if (d < bestD) [best, bestD] = [c, d]
    }
  }
  return best ?? (cellAt(cellX(pen.corner) + Math.floor(side / 2), cellY(pen.corner) + side - 1) as SiteCell)
}

function treesIn(cell: SiteCell, m: number, seed: number, trunks: readonly Vec2[]): EntityView[] {
  const kinds = ['plant.sea-almond', 'plant.areca', 'plant.heliconia'] as const satisfies readonly AssetName[]
  const rng = createRng(seed).fork(`trees:${cell}`)
  const spots = trunks.length > 0
    ? trunks
    : Array.from({ length: LOOK.treesPerForestCell }, () => ({ x: (cellX(cell) + 0.15 + 0.7 * rng.next()) * m, z: (cellY(cell) + 0.15 + 0.7 * rng.next()) * m }))
  return spots.map((p, i) => entity(`tree:${cell}:${i}`, kinds[(cell + i) % kinds.length]!, on(p), { facing: rng.next() * 2 * Math.PI }))
}

function siteGround(m: number): EntityView {
  const size = assetSpec('ground.park').size
  return entity('ground:site', 'ground.park', v3((SITE.width * m) / 2, 0, (SITE.height * m) / 2), { length: SITE.width * m, scale: (SITE.height * m) / size[2] })
}

function viewEntities(park: ParkState, m: number, near: (c: SiteCell) => boolean): EntityView[] {
  const out: EntityView[] = []
  for (const view of park.views) {
    const pen = park.pens.find((p) => p.id === view.pen)
    if (!pen) continue
    const penCentre = cellsCentre(penCells(pen), m)
    if (view.kind === 'glass') {
      view.cells.forEach((c, i) => {
        if (!near(c)) return
        const next = view.cells[i + 1] ?? view.cells[i - 1] ?? c
        const alongX = cellY(next) === cellY(c)
        out.push(entity(`glass:${view.id}:${i}`, 'tunnel.glass', on(centreOf(c, m)), { facing: alongX ? 0 : Math.PI / 2, length: m }))
      })
      continue
    }
    const cell = view.cells[0]
    if (cell === undefined || !near(cell)) continue
    const at = centreOf(cell, m)
    const facing = facingToward({ x: penCentre.x - at.x, z: penCentre.z - at.z })
    out.push(entity(`view:${view.id}`, view.kind === 'deck' ? 'platform.deck' : 'platform.viewing', on(at), { facing }))
    const sign = assetSpec('platform.viewing').size[0] / 2
    out.push(entity(`view:${view.id}:bench`, 'prop.bench', v3(at.x - Math.cos(facing) * (sign + 1.2), 0, at.z + Math.sin(facing) * (sign + 1.2)), { facing }))
    out.push(entity(`view:${view.id}:sign`, 'prop.sign.exhibit', v3(at.x + Math.cos(facing) * sign, 0, at.z - Math.sin(facing) * sign), { facing }))
  }
  return out
}

function boundsOf(entities: readonly EntityView[], m: number): SceneryView['bounds'] {
  const top = Math.max(0, ...entities.map((e) => e.at.y + assetSpec(e.asset).size[1] * e.scale))
  return { min: v3(0, 0, 0), max: v3(SITE.width * m, top, SITE.height * m) }
}

// ---------------------------------------------------------------- the breach: scenery

/** Walk lamps and the relay each belongs to, memoised per level (a level is immutable). */
interface WalkLamp {
  readonly key: string
  readonly at: Vec3
  /** The relay whose stretch of walk it lights, or null for a station's own lamp (lit while the station is staffed). */
  readonly relay: RelayId | null
  readonly colour: number
  /** A station's own lamp: its station. */
  readonly station?: SiteCell
  /** Its place in its relay's wave (LampView.lead). */
  readonly lead: number
}
const lampMemo = new WeakMap<BreachLevel, readonly WalkLamp[]>()

function walkLamps(level: BreachLevel, park: ParkState): readonly WalkLamp[] {
  const memo = lampMemo.get(level)
  if (memo) return memo
  const m = level.cellWorldMetres
  const lampTop = assetSpec('prop.lamp').size[1]
  const layout = pavedLayout(level, park)
  const lamps: WalkLamp[] = []
  // R57: the rules say which relay powers each cell's lamp (`relays[i].lamps`).
  const poweredBy = new Map<SiteCell, RelayId>(level.relays.flatMap((r) => r.lamps.map((c) => [c, r.id] as const)))
  for (const [cell, kind] of layout.kind) {
    // A lamp beside every walk cell; a service road's every other.
    if (kind === 'square' || (kind === 'road' && (cellX(cell) + cellY(cell)) % LOOK.lampEvery !== 0)) continue
    // A cell the rules list under no relay (a hand-built level's dressing) goes with the nearest one.
    let relay: RelayId | null = poweredBy.get(cell) ?? null
    let best = relay === null ? Infinity : 0
    for (const r of level.relays) {
      const d = chebyshev(cell, r.cell)
      if (d < best) [relay, best] = [r.id, d]
    }
    const at = lampSpot(layout, cell, m)
    lamps.push({ key: `lamp:${cell}`, at: v3(at.x, lampTop, at.z), relay, colour: LOOK.lampColour, lead: 0 })
  }
  // R60, R79: a dark station is a refuge with no light of its own; a lit one's post stands while it is staffed (stationStaffed).
  for (const s of level.stations) {
    if (s.dark) continue
    const c = centreOf(s.cell, m)
    // R74: a station waiting for a relay's power lights with that relay (gameplay lane); R79: only while staffed.
    lamps.push({ key: `lamp:station:${s.cell}`, at: v3(c.x - LOOK.lampOffset * m, lampTop, c.z + LOOK.lampOffset * m), relay: s.poweredBy ?? null, colour: LOOK.stationLampColour, station: s.cell, lead: 0 })
  }
  const led = withLeads(level, lamps)
  lampMemo.set(level, led)
  return led
}

/**
 * R95(c), light leads: each relay's lamps in the order they come on, the rules' own (`relay.lamps`, the
 * walk cells from the relay to the station it wakes first, from the relay end, then the rest nearest
 * first). The station's own lamp comes on with the walk lamp nearest it; a lamp the rules list under no
 * relay (a hand-built level's dressing) after the relay's own.
 */
function withLeads(level: BreachLevel, lamps: readonly WalkLamp[]): readonly WalkLamp[] {
  const lead = new Map<string, number>()
  for (const r of level.relays) {
    r.lamps.forEach((cell, i) => lead.set(`lamp:${cell}`, i))
    for (const s of level.stations) {
      if (s.poweredBy !== r.id || s.dark) continue
      const nearest = r.lamps.reduce((best, cell, i) => (best < 0 || chebyshev(cell, s.cell) < chebyshev(r.lamps[best]!, s.cell) ? i : best), -1)
      lead.set(`lamp:station:${s.cell}`, nearest + 0.5)
    }
  }
  return lamps.map((l) => ({ ...l, lead: lead.get(l.key) ?? level.grid.length }))
}

/**
 * R79: each relay's box and beacon turn their front (+Z) to the first lamp the relay powers, and a
 * lead runs on the ground from the box's shoe to that lamp's foot (src/game/scene/cable.ts).
 * Memoised per level.
 */
interface RelayRig {
  readonly facing: number
  readonly cable: readonly Vec3[] | null
}
const rigMemo = new WeakMap<BreachLevel, readonly RelayRig[]>()

function relayRigs(level: BreachLevel, park: ParkState): readonly RelayRig[] {
  const memo = rigMemo.get(level)
  if (memo) return memo
  const m = level.cellWorldMetres
  const lamps = walkLamps(level, park)
  const rigs = level.relays.map((r): RelayRig => {
    const box = r.box
    const first = lamps.find((l) => l.key === `lamp:${r.lamps[0]}`) ?? lamps.find((l) => l.relay === r.id)
    if (!first) return { facing: 0, cable: null }
    const dx = first.at.x - box.x
    const dz = first.at.z - box.z
    const facing = Math.atan2(dx, dz)
    // The box's frame into the world: three.js turns local +Z toward +X by `facing`.
    const [sx, sy, sz] = CABLE.shoe
    const c = Math.cos(facing)
    const sn = Math.sin(facing)
    const shoe = { x: box.x + sx * c + sz * sn, z: box.z - sx * sn + sz * c }
    // Out along the box's front, then across to the lamp's foot.
    const ahead = (first.at.x - shoe.x) * sn + (first.at.z - shoe.z) * c
    const bend = { x: shoe.x + sn * ahead, z: shoe.z + c * ahead }
    const left = Math.hypot(first.at.x - bend.x, first.at.z - bend.z)
    const end = left > CABLE.short ? { x: first.at.x + ((bend.x - first.at.x) * CABLE.short) / left, z: first.at.z + ((bend.z - first.at.z) * CABLE.short) / left } : bend
    return { facing, cable: [v3(shoe.x, sy, shoe.z), v3(bend.x, sy, bend.z), v3(end.x, sy, end.z)] }
  })
  rigMemo.set(level, rigs)
  return rigs
}

const penHold = (level: BreachLevel, pen: PenState): 'held' | 'loose' => {
  const animal = level.animals.find((a) => a.pen === pen.id)
  return animal && animal.state !== 'held' ? 'loose' : 'held'
}

/**
 * The cell a building's doorway opens onto: the one side of its door cell the rules' geometry leaves
 * unwalled (src/level/geometry.ts walls every other side as `${kind}:wall:${neighbour}`).
 */
function doorwayOf(level: BreachLevel, kind: string, door: SiteCell): SiteCell {
  const walled = new Set(level.geometry.colliders.filter((c) => c.id.startsWith(`${kind}:wall:`)).map((c) => c.id.slice(`${kind}:wall:`.length)))
  const x = cellX(door)
  const y = cellY(door)
  const sides = ([[0, 1], [1, 0], [0, -1], [-1, 0]] as const).map(([dx, dy]) => cellAt(x + dx, y + dy))
  return sides.find((n): n is SiteCell => n !== null && !walled.has(String(n))) ?? door
}

/**
 * Ground tiles by cell kind and terrain, fences of held pens with their gates, broken fences of
 * loose pens, buildings, stations with the regulation sign, glass tunnels, keeper hatches, trees in
 * forest cells, walk lamps, viewing points with exhibit signs. Things that change in the breach
 * (relays, the strongpoint door, animals, people) are in `breachView`.
 */
export function breachScenery(level: BreachLevel, park: ParkState, risk?: RiskRecord): SceneryView {
  const m = level.cellWorldMetres
  const out: EntityView[] = [siteGround(m)]
  for (const c of level.geometry.colliders) {
    if (c.shape.kind === 'box' && (c.id.startsWith('prop.jeep:') || c.id.startsWith('prop.crate:'))) {
      const { min, max } = c.shape
      const jeep = c.id.startsWith('prop.jeep:')
      // A jeep in the breach is a wreck (the clean carrier is the console's by day).
      out.push(entity(c.id, jeep ? 'prop.jeep' : 'prop.crate', v3((min.x + max.x) / 2, 0, (min.z + max.z) / 2), jeep ? { clip: 'wreck' } : {}))
    }
  }
  out.push(...dressLevel(level, park))
  // Where a pack feeds: its carcass, and at the lab's hatchery or an incident a keeper who did not get out.
  for (const p of level.packs) {
    if (p.behaviour !== 'feeding') continue
    const c = centreOf(p.cell, m)
    out.push(entity(`carcass:${p.id}`, 'prop.carcass', v3(c.x + LOOK.carcassOffset, 0, c.z), { facing: p.id * 1.3 }))
    if (p.cause.kind === 'feeding' && p.cause.site !== 'crowd') {
      out.push(entity(`keeper:${p.id}`, 'person.keeper', v3(c.x + LOOK.carcassOffset + 2, 0, c.z + 1), { facing: p.id * 2.1, clip: 'death', clipTime: 60 }))
    }
  }

  for (const pen of park.pens) {
    // An electric fence changes with its relay, so it is drawn with the breach's moving parts.
    out.push(...penEntities(pen, gateCell(pen, level.grid, park.walk), penHold(level, pen), m).filter((e) => e.asset !== 'fence.electric'))
  }

  out.push(...viewEntities(park, m, () => true))

  const building = (key: string, asset: AssetName, cells: readonly SiteCell[], more: Partial<EntityView> = {}) =>
    out.push(entity(key, asset, on(cellsCentre(cells, m)), more))
  if (park.visitorCenter !== null) building('building:visitorCenter', 'building.visitor-center', buildingCells('visitorCenter', park.visitorCenter))
  building('building:lab', 'building.lab', park.lab !== null ? buildingCells('lab', park.lab) : [level.lab])
  // The command center and its door are the opening's set (opening.ts), drawn in each frame.
  // R39: the command centers you did not sit in are drawn each frame (breachView), as their door opens.

  // The station itself is drawn each frame, staffed or empty (breachView, R79).
  for (const s of level.stations) {
    const at = centreOf(s.cell, m)
    const sign = assetSpec('station.security').size[0]
    out.push(entity(`station:${s.cell}:sign`, 'prop.sign.regulation', v3(at.x + sign, 0, at.z + sign / 2)))
  }

  for (const t of level.tunnels) {
    const clip = t.open ? 'open' : 'closed'
    out.push(entity(`hatch:pen:${t.pen}`, 'tunnel.keeper.hatch', on(centreOf(t.hatch, m)), { clip }))
    out.push(entity(`hatch:lab:${t.pen}`, 'tunnel.keeper.hatch', on(centreOf(t.labDoor, m)), { clip }))
  }

  // R102: battery-lit banners where the walk would run dark at the night's start (every relay off): a
  // gate's beacons or a station that is not dark count as a pool.
  const pools = [...out.filter((e) => e.asset === 'gate.pen').map((e) => e.at), ...level.stations.filter((s) => !s.dark).map((s) => centreOf(s.cell, m))]
  out.push(...bannerPosts(level, park, pools).posts)

  // R51: the command center is the opening's set; nothing of the park stands inside it.
  const kept = [...tornRails(out.filter((e) => !standsOnTheSet(level, e)), level, park).map(lowered), ...openingScenery(level)]
  // R42, R56: the map in your hands is the builder's picture of this park.
  // The builder's meadow (art/land) and walk runs, so the map and the night lay the day's flowers and walk life.
  const plan = risk && { site: { width: SITE.width, height: SITE.height, cellWorldMetres: m }, entities: parkEntities(park, risk), meadow: meadowOf(park) }
  const rigs = relayRigs(level, park)
  const cables = [...rigs.flatMap((r) => (r.cable ? [r.cable] : [])), ...feedCables(level, park, rigs)]
  // art/exhibits: the pens' records, for the night and the map to lay each pen's exhibit (the builder's day records when its scenery carries them).
  const pens = park.pens.map((p) => ({ pen: p.id, species: p.species, x: cellX(p.corner) * m, z: cellY(p.corner) * m, span: penSide(p) * m }))
  return { key: `breach:${level.seed}:${level.rulesVersion}`, entities: kept, bounds: boundsOf(kept, m), cables, pens, animals: level.animals, ...(plan ? { plan } : {}) }
}

/**
 * art/doors' cable: a station with people in it and no power (R74) has its feed run on the ground from
 * the inlet on its slab (CABLE.inlet), down off the step, along the man's way to the relay that powers
 * it (`routeLeg`) and back to that relay's shoe, so the dark station is seen to wait on that relay.
 */
function feedCables(level: BreachLevel, park: ParkState, rigs: readonly RelayRig[]): Vec3[][] {
  const m = level.cellWorldMetres
  const [ix, iy, iz] = CABLE.inlet
  return level.stations.flatMap((st) => {
    const i = level.relays.findIndex((r) => r.id === st.poweredBy)
    const relay = level.relays[i]
    if (st.dark || !relay) return []
    const c = centreOf(st.cell, m)
    const shoe = rigs[i]?.cable?.[0] ?? on(centreOf(relay.cell, m), CABLE.shoe[1])
    const way = routeLeg(level, park, st.cell, relay.cell).slice(1, -1).map((cell) => on(centreOf(cell, m), CABLE.ground))
    return [[v3(c.x + ix, iy, c.z + iz), v3(c.x + ix, CABLE.ground, c.z + iz + CABLE.offStep), ...way, shoe]]
  })
}

/**
 * art/doors' guest rail: where a loose animal got out, the guest rail nearest its pen's gate is torn
 * through (`fence.light` variant NIGHT_RAIL.torn, its centre clear), one bay, the rest whole; within
 * NIGHT_RAIL.nearGateCells of the gate, or none.
 */
export function tornRails(entities: readonly EntityView[], level: BreachLevel, park: ParkState): EntityView[] {
  const m = level.cellWorldMetres
  const torn = new Set<string>()
  for (const pen of park.pens) {
    if (penHold(level, pen) !== 'loose') continue
    const gate = centreOf(gateCell(pen, level.grid, park.walk), m)
    let best: EntityView | null = null
    for (const e of entities) {
      if (e.asset !== 'fence.light' || torn.has(e.key)) continue
      const d = Math.hypot(e.at.x - gate.x, e.at.z - gate.z)
      if (d <= NIGHT_RAIL.nearGateCells * m && (!best || d < Math.hypot(best.at.x - gate.x, best.at.z - gate.z))) best = e
    }
    if (best) torn.add(best.key)
  }
  return entities.map((e) => (torn.has(e.key) ? { ...e, variant: NIGHT_RAIL.torn } : e))
}

/**
 * art/doors' flowers: at night a heliconia on a verge, under palms or in a meadow clump is Astra's
 * lowered bed (NIGHT_PLANTS.heliconiaLow + its day variant), not the tall red-topped stem that read as
 * a person beside a kiosk (the fourth night). The forest's own trees (`tree:`) keep their high crowns.
 */
function lowered(e: EntityView): EntityView {
  if (e.asset !== 'plant.heliconia' || e.key.startsWith('tree:')) return e
  const day = e.variant ?? 0
  return day >= NIGHT_PLANTS.heliconiaLow ? e : { ...e, variant: NIGHT_PLANTS.heliconiaLow + day }
}

// ---------------------------------------------------------------- the breach: the frame

const MODE_CLIPS: Readonly<Record<ActorMode, readonly ClipName[]>> = {
  feeding: ['eat', 'idle'],
  alert: ['roar', 'idle'],
  stalk: ['walk'],
  crouch: ['attack', 'idle'],
  leap: ['leap', 'run'],
  dead: ['death'],
  wander: ['walk'],
  charge: ['charge', 'run'],
  swing: ['attack'],
  rest: ['idle'],
  home: ['walk'],
  flee: ['run'],
  lured: ['walk'],
  // R87 (gameplay): searching a relay's platform; look's to draw as a sniffing, head-down search.
  search: ['walk'],
}
/** Modes whose clip plays once from the mode's start, so the clip time is the mode's timer. Others loop on the tick. */
const ONCE: ReadonlySet<ActorMode> = new Set(['crouch', 'leap', 'dead', 'charge', 'swing'])

const actorAsset = (a: Actor): AssetName => (a.pack !== null || a.kind === 'compy' ? PACKS[a.kind as keyof typeof PACKS].asset : SPECIES[a.kind as keyof typeof SPECIES].asset)

/**
 * Seconds since this warning began, from the rules' clocks: its sight clock past the warning mark,
 * the countdown of the loud act that woke it, or the companion clock past its warning (which all of a companion warning
 * share, so a pack rises together).
 */
function warnedFor(att: ActorAttention, companion: number): number | null {
  if (att.state !== 'warning') return null
  if (att.by === 'sight') return Math.max(0, att.noticed - HUNTER_SIGHT.warnSeconds)
  // R73: any loud act wakes its nearest pack through the same warning a relay's did (R61).
  if (att.by === 'shot' || att.by === 'sprint' || att.by === 'flare' || att.by === 'relay') return Math.max(0, TRUCE.wakeWarnSeconds - att.seconds)
  if (att.by === 'companion') return Math.max(0, companion - COMPANION.warnSeconds)
  return null
}

/** Modes that are an attack under way or the end: they play their own clip, warned or not. */
const ATTACKS: ReadonlySet<ActorMode> = new Set(['crouch', 'leap', 'charge', 'swing', 'dead'])

/** Modes in which a warned animal stands its ground: it stops what it was doing and watches you. */
const STANDS: ReadonlySet<ActorMode> = new Set(['feeding', 'rest', 'alert'])

function actorEntity(a: Actor, seconds: number, attention: ActorAttention | undefined, player: Vec2, companion: number): EntityView {
  const asset = actorAsset(a)
  let clip = clipOf(asset, ...MODE_CLIPS[a.mode]) ?? clipOf(asset, 'idle')
  // Looping clips run on the breach clock, offset per actor so a pack does not move in step.
  let clipTime = ONCE.has(a.mode) ? Math.abs(a.timer) : seconds + a.id * 0.37
  const warning = attention?.state === 'warning' && !ATTACKS.has(a.mode)
  // R59: a hunter whose sight clock runs has looked up from its food: head up, watching you, before it warns.
  const looking = attention?.state === 'ignoring' && attention.noticed > 0 && a.mode === 'feeding'
  const warn = clipOf(asset, 'warn')
  if (warning && warn) {
    // R55, R59, R61: a warned animal shows its warning (art/truce) the whole time it warns, standing or
    // shadowing you, from the moment it began; its feet plant when it stops (src/game/render/entities.ts). No meter says so.
    clip = warn
    clipTime = warnedFor(attention, companion) ?? seconds + a.id * 0.37
  } else if (looking || (warning && STANDS.has(a.mode))) clip = clipOf(asset, 'idle')
  // R50: the gentle one's stamp lands as its swing ends: its attack is played across the whole stamp
  // (art/night-life), held at contact on the landing tick.
  if (a.mode === 'swing' && gentle(a)) clipTime = STAMP.clipSeconds * (1 - Math.max(0, a.timer) / LARGE.stampSeconds)
  // art/night-life: a hunter charging without a charge of its own (the tyrant, whose timer stays 0) runs on a moving clock.
  if (a.mode === 'charge' && clip === 'run') clipTime = seconds + a.id * 0.37
  // R54, R59: an animal that has noticed you keeps its eyes on you as it shadows you. One feeding
  // with its sight clock at rest keeps the heading it settled to its food with (the rules' own).
  const toYou = facingToward({ x: player.x - a.at.x, z: player.z - a.at.z })
  const facing = warning || looking ? toYou : facingOfYaw(a.facing)
  return entity(`actor:${a.id}`, asset, on(a.at), { facing, clip, clipTime })
}

const diff = (a: Vec2, b: Vec2): [number, number] => [a.x - b.x, a.z - b.z]

/** R50: an animal of a gentle species (the diplodocus). */
const gentle = (a: Actor): boolean => a.kind in SPECIES && SPECIES[a.kind as keyof typeof SPECIES].breach.role.kind === 'gentle'

/**
 * R50: what walks the night and is heard before it is seen: each footfall of an animal that has its
 * own (FOOTFALLS in src/core/data/look.ts), keyed per step of its walk, out to its reach.
 */
/**
 * R89, a night never empty: an animal eating near you is heard eating (the sound lane's `animal.feed`,
 * in its own size), every FEEDING.everySeconds while you are within FEEDING.metres, so a feeding pack
 * by the route is heard before it is seen, and its chewing stopping is its look up. A kind eating
 * together is one voice, its nearest animal's: six compies on a carcass chewing at once stacked
 * six cues in one moment (seed-2 thrill, relay 0).
 */
function feeding(entities: readonly EntityView[], player: Vec2, seconds: number): OpeningMoment[] {
  const k = Math.floor(seconds / FEEDING.everySeconds)
  if (seconds - k * FEEDING.everySeconds >= WARNING.momentWindow) return []
  const nearest = new Map<string, { e: EntityView; metres: number }>()
  for (const e of entities) {
    if (e.clip !== 'eat' || !e.key.startsWith('actor:')) continue
    const metres = Math.hypot(e.at.x - player.x, e.at.z - player.z)
    if (metres > FEEDING.metres) continue
    const best = nearest.get(e.asset)
    if (!best || metres < best.metres) nearest.set(e.asset, { e, metres })
  }
  return [...nearest.values()].map(({ e }) => ({ key: `feed:${e.asset}:${k}`, cue: { sound: 'animal.feed', at: e.at, volume: FEEDING.volume } }))
}

function footfalls(entities: readonly EntityView[], player: Vec2, seconds: number): OpeningMoment[] {
  const out: OpeningMoment[] = []
  for (const e of entities) {
    const steps = (FOOTFALLS as Readonly<Record<string, { everySeconds: number; metres: number; volume: number }>>)[e.asset]
    if (!steps || e.clip !== 'walk' || !e.key.startsWith('actor:')) continue
    if (Math.hypot(e.at.x - player.x, e.at.z - player.z) > steps.metres) continue
    const k = Math.floor(seconds / steps.everySeconds)
    if (seconds - k * steps.everySeconds < WARNING.momentWindow) out.push({ key: `step:${e.key}:${k}`, cue: { sound: 'animal.step', at: e.at, volume: steps.volume } })
  }
  return out
}

/**
 * R54, R55, R59: the eyes of an animal that looks at you, a pair at its head while it faces you
 * within EYES.facingDegrees: pale while a hunter's sight clock runs, red once it warns or comes for
 * you. Feeding with its head down or dead, it shows none. The renderer reads the pair from the
 * animal's own posed head (docs/art/looks/brochure.md, Night life), so the view names only whose.
 */
function eyesOf(e: EntityView, kind: Glint['kind'], player: Vec2): Glint[] {
  if (!(e.asset in EYES.assets) || e.clip === 'eat' || e.clip === 'death') return []
  const to = { x: player.x - e.at.x, z: player.z - e.at.z }
  const gap = Math.hypot(to.x, to.z)
  if (gap > 1e-6 && (Math.sin(e.facing) * to.x + Math.cos(e.facing) * to.z) / gap < Math.cos((EYES.facingDegrees * Math.PI) / 180)) return []
  return [{ key: e.key, kind }]
}

/** What an actor's attention shows in its eyes: none while it ignores you with its sight clock at rest. */
function eyeKind(att: ActorAttention | undefined): Glint['kind'] | null {
  if (!att) return null
  if (att.state !== 'ignoring') return 'marked'
  return att.noticed > 0 ? 'look' : null
}

/**
 * R55, R59: a warned animal hisses again and again while it shadows you, at its own moment of the
 * breach clock. A pack hisses as one, its warned animals in turn from where each stands, so eight
 * raptors round you are a hiss about every `packHissEverySeconds`, not a wall of them (the sound
 * lane's finding, 2026-12-17). R55: when the companion clock breaks, the nearest of the animals it
 * turned call one after another, from where each stands.
 */
function truceMoments(b: BreachState): OpeningMoment[] {
  const seconds = b.tick / TICK_HZ
  const out: OpeningMoment[] = []
  const groups = new Map<string, number[]>()
  b.actors.forEach((a, id) => {
    if (a.mode === 'dead' || b.attention[id]?.state !== 'warning') return
    const group = a.pack === null ? `actor:${id}` : `pack:${a.pack}`
    groups.set(group, [...(groups.get(group) ?? []), id])
  })
  for (const ids of groups.values()) {
    const every = ids.length > 1 ? WARNING.packHissEverySeconds : WARNING.hissEverySeconds
    const offset = ids[0]! * WARNING.hissStagger
    const k = Math.floor((seconds - offset) / every)
    const then = k * every + offset
    const id = ids[((k % ids.length) + ids.length) % ids.length]!
    if (seconds - then < WARNING.momentWindow) out.push({ key: `hiss:${id}:${k}`, cue: { sound: 'animal.hiss', at: on(b.actors[id]!.at, 0.5), volume: WARNING.hissVolume } })
  }
  const turned = b.actors
    .map((a, id) => ({ a, id, att: b.attention[id] }))
    .filter(({ a, att }) => a.mode !== 'dead' && att?.state === 'hostile' && att.by === 'companion' && COMPANION.hostileSeconds - att.seconds < WARNING.callsAtMost * WARNING.callStagger + WARNING.momentWindow)
    .sort((p, q) => Math.hypot(...diff(p.a.at, b.player.at)) - Math.hypot(...diff(q.a.at, b.player.at)))
    .slice(0, WARNING.callsAtMost)
  const since = (att: ActorAttention) => COMPANION.hostileSeconds - att.seconds
  turned.forEach(({ a, id, att }, i) => {
    const then = i * WARNING.callStagger
    const at = since(att!)
    const start = Math.round((seconds - at) * TICK_HZ)
    if (at >= then && at - then < WARNING.momentWindow) out.push({ key: `call:${id}:${start}`, cue: { sound: i === 0 ? 'animal.roar' : 'animal.call', at: on(a.at, 1), volume: i === 0 ? 0.8 : 0.6 } })
  })
  return out
}

const lastHit = (b: BreachState): Hit | null => b.hits.reduce<Hit | null>((last, h) => (h.tick <= b.tick && (!last || h.tick >= last.tick) ? h : last), null)

function hitSecondsAgo(b: BreachState): number | null {
  const hit = lastHit(b)
  if (!hit) return null
  const ago = (b.tick - hit.tick) / TICK_HZ
  return ago <= LOOK.hitShowSeconds ? ago : null
}

/**
 * art/night-life: the member falling for you now (the last hit, lethal, within its window) and the
 * animal whose blow it was. The rules keep no attacker on the hit, so it is told from what lies
 * there: the leaper a member kills lands dead within reach of where you stand, the nearest such.
 * Gameplay is asked for the hit's `by`; a large animal's blow is not told yet (null).
 */
function interceptOf(b: BreachState): FirstPersonView['intercept'] | null {
  const hit = lastHit(b)
  const ago = hitSecondsAgo(b)
  if (!hit || ago === null || hit.takenBy === 'player' || !hit.died) return null
  const reach = REACH.fodderMetres + FODDER.leapSpeed / TICK_HZ
  let by: string | null = null
  let best = reach
  for (const a of b.actors) {
    if (a.mode !== 'dead' || (a.pack === null && a.kind !== 'compy')) continue
    const gap = Math.hypot(a.at.x - b.player.at.x, a.at.z - b.player.at.z)
    if (gap <= best) [best, by] = [gap, `actor:${a.id}`]
  }
  return { member: `member:${hit.takenBy}`, by }
}

const nameOf = (park: ParkState, id: MemberId): string => park.detail.find((d) => d.id === id)?.name ?? `Member ${id}`

function detailRows(act: BreachAct): HudView['detail'] {
  const { breach: b, level, park } = act
  const waiting = new Set(b.waiting.flatMap((w) => w.members))
  return park.detail.map((d) => ({
    member: d.id,
    name: d.name,
    state: b.withYou.includes(d.id) ? 'withYou'
      : b.dead.includes(d.id) ? 'dead'
      : waiting.has(d.id) ? 'waiting'
      : level.detail.culled.includes(d.id) ? 'culled'
      : level.detail.injured.includes(d.id) ? 'injured'
      : 'dead',
  }))
}

function objectiveOf(act: BreachAct, relaysOn: number): string {
  const { breach: b, level } = act
  const total = level.relays.length
  switch (b.phase) {
    case 'bunker':
      return 'Get to the bunker door.'
    case 'crossing':
      return relaysOn < total
        ? `Restore the relays (${relaysOn} of ${total} on), then reach the strongpoint.`
        : 'Every relay is on: the strongpoint door is open. Get there.'
    case 'atStrongpoint':
      return level.ending.containOffered ? 'Choose: contain the park or escape by helicopter.' : 'Escape by helicopter.'
    case 'contain':
      return `Contain it: back to the ${SPECIES[level.headline.species].name} pen, throw a flare in, hold the gate.`
    case 'ended':
      return 'It is over.'
  }
}

export function promptOf(act: BreachAct): Prompt | null {
  const { breach: b, level } = act
  const m = level.cellWorldMetres
  const near = (cell: SiteCell) => {
    const c = centreOf(cell, m)
    return Math.hypot(c.x - b.player.at.x, c.z - b.player.at.z) <= PLAYER.useRangeMetres
  }
  if (b.phase === 'atStrongpoint') {
    const options = level.ending.containOffered ? (['contain', 'escape'] as const) : (['escape'] as const)
    const text = level.ending.containOffered ? 'Contain the park, or escape by helicopter' : 'Escape by helicopter'
    // R97: the stakes on the choice's card, as numbers.
    return level.ending.containOffered ? { text, key: 'choose', options, stakes: containStakes(act.park.ipo.valuationM, nightFacts(act)) } : { text, key: 'choose', options }
  }
  if (b.holding) {
    const target = b.holding.target
    const of = 'relay' in target ? holdSecondsOf(level.relays.find((r) => r.id === target.relay) ?? { kind: 'moment' }) : HOLDS.containSeconds
    const what = 'relay' in b.holding.target ? 'Restoring the relay' : 'Dropping the gate'
    // R115: a relay keeps every second held, so the count is its progress, not this hold's.
    const held = 'relay' in target ? (b.relayProgress[target.relay] ?? 0) : b.holding.seconds
    return { text: `${what}: ${Math.floor(held)} of ${of} s`, key: 'interact', options: [] }
  }
  // R87 (gameplay): the rules' own reach, the box in front of you.
  const relay = relayInReach(level, b)
  if (relay) return { text: 'Hold use to restore the relay', key: 'interact', options: [] }
  if (b.phase === 'contain' && near(level.ending.headlineGate)) return { text: 'Hold use to drop the gate', key: 'interact', options: [] }
  // R116: no detail waits at a station's door to be called out ('Wait here', 'Come with me' went with it).
  return null
}

/** How far the hold under way has gone, 0 to 1: a relay's progress over its hold (R115), or the gate's. */
function holdShare(level: BreachLevel, b: BreachState): number | null {
  if (b.holding === null) return null
  const target = b.holding.target
  if (!('relay' in target)) return Math.min(1, b.holding.seconds / HOLDS.containSeconds)
  const relay = level.relays.find((r) => r.id === target.relay)
  return relay ? Math.min(1, (b.relayProgress[relay.id] ?? 0) / holdSecondsOf(relay)) : null
}

const groundMemo = new WeakMap<BreachLevel, readonly MapGround[]>()

/** The map's ground: the walk and service roads as ways, pens, forest, the river, buildings. */
function mapGround(level: BreachLevel, park: ParkState): readonly MapGround[] {
  const memo = groundMemo.get(level)
  if (memo) return memo
  const layout = pavedLayout(level, park)
  const ground = level.grid.map((kind, i): MapGround => {
    const cell = i as SiteCell
    const paved = layout.kind.get(cell)
    if (paved === 'walk' || paved === 'square') return 'walk'
    if (paved === 'road') return 'road'
    if (kind === 'heldPen' || kind === 'emptyPen' || kind === 'gate') return 'pen'
    if (park.terrain[cell] === 'water') return 'water'
    if (kind === 'forest') return 'forest'
    if (kind === 'blocked') return 'building'
    return 'meadow'
  })
  groundMemo.set(level, ground)
  return ground
}

function mapOf(act: BreachAct): MapView | null {
  const { breach: b, level, park } = act
  if (b.map === null) return null
  const m = level.cellWorldMetres
  const at = (cell: SiteCell) => ({ x: cellX(cell) + 0.5, y: cellY(cell) + 0.5 })
  const markers: MapMarker[] = []
  for (const t of level.territories) for (const c of t.cells) markers.push({ kind: 'territory', ...at(c), label: '' })
  for (const t of level.tunnels) markers.push({ kind: 'tunnel', ...at(t.hatch), label: t.open ? 'Hatch' : 'Hatch (shut)' })
  // Packs are dots without names: the names are what crowded the old map.
  for (const p of level.packs) markers.push({ kind: 'pack', ...at(p.cell), label: '' })
  // R95(a): a relay's mark where its box stands, the thing you walk to (round eight: the dot reaches it at reach).
  const atBox = (r: BreachLevel['relays'][number]) => ({ x: r.box.x / m, y: r.box.z / m })
  level.relays.forEach((r, i) => {
    const done = b.relaysOn[i] ?? false
    // R114 (look's ask of 07:38Z): numbered as the strongpoint's board numbers it; the lead unnumbered.
    const board = boardNumberOf(level, r.id)
    markers.push({ kind: done ? 'relayOn' : 'relay', ...atBox(r), label: board === null ? '' : String(board), progress: done ? 1 : Math.min(1, (b.relayProgress[i] ?? 0) / holdSecondsOf(r)), ...(board === null ? {} : { board }) })
  })
  for (const s of level.stations) {
    const waiting = b.waiting.find((w) => w.station === s.cell)?.members ?? []
    markers.push({ kind: 'station', ...at(s.cell), label: waiting.map((id) => nameOf(park, id)).join(', '), flare: !b.flaredStations.includes(s.cell) })
  }
  markers.push({ kind: 'strongpoint', ...at(level.strongpoint), label: 'Strongpoint' })
  markers.push({ kind: 'player', x: b.player.at.x / m, y: b.player.at.z / m, label: 'You' })
  const pens = park.pens.map((pen) => {
    const animal = level.animals.find((a) => a.pen === pen.id)
    return { x: cellX(pen.corner), y: cellY(pen.corner), side: penSide(pen), name: SPECIES[pen.species].name, loose: animal !== undefined && animal.state !== 'held' }
  })
  const { circle, notes, raisedSeconds } = b.map
  return {
    ground: mapGround(level, park),
    pens,
    markers,
    facing: b.player.yaw,
    raisedSeconds,
    circle: circle && { x: circle.at.x / m, y: circle.at.z / m, radius: circle.radiusMetres / m },
    notes: notes.map((n) => ({ kind: n.kind, ...at(n.at) })),
    route: routeOf(level, park).map((stop) => ({ ...stop, done: stopDone(level, b, stop) })),
  }
}

/** Round eight: a relay of the route that is on, a station whose relay is on (woken), noted on the paper as it happens. */
function stopDone(level: BreachLevel, b: BreachState, stop: { readonly kind: 'relay' | 'station' | 'goal'; readonly cell: SiteCell }): boolean {
  if (stop.kind === 'relay') return level.relays.some((r) => r.cell === stop.cell && (b.relaysOn[r.id] ?? false))
  if (stop.kind === 'station') {
    const s = level.stations.find((s) => s.cell === stop.cell)
    return s !== undefined && !s.dark && (s.poweredBy === undefined || (b.relaysOn[s.poweredBy] ?? false))
  }
  return false
}

type RouteStop = Omit<MapView['route'][number], 'done'> & { readonly cell: SiteCell }
const routeMemo = new WeakMap<BreachLevel, readonly RouteStop[]>()

/** R88 and the careful park's death on the line: the man's route with each leg's bends and the packs it bends round, in site cells. */
function routeOf(level: BreachLevel, park: ParkState): readonly RouteStop[] {
  const memo = routeMemo.get(level)
  if (memo) return memo
  const centre = (cell: SiteCell) => ({ x: cellX(cell) + 0.5, y: cellY(cell) + 0.5 })
  const stops = manRoute(level)
  const route = stops.map((stop, i) => {
    const before = stops[i - 1]
    const way = before ? routeWay(level, park, before.cell, stop.cell) : null
    // A relay's stop is its box (R95 a), off its cell's middle.
    const box = stop.kind === 'relay' ? level.relays.find((r) => r.cell === stop.cell)?.box : undefined
    const place = box ? { x: box.x / level.cellWorldMetres, y: box.z / level.cellWorldMetres } : centre(stop.cell)
    return { kind: stop.kind, cell: stop.cell, ...place, via: way ? way.cells.slice(1, -1).map(centre) : [], shuns: way ? way.shuns.map(centre) : [] }
  })
  routeMemo.set(level, route)
  return route
}

/**
 * The careful park, round six: the man's line was straight and ran over a dilophosaurus pack feeding
 * between the command center and the station's panes. He plans as a careful person walks: along the
 * walk where there is one, across meadow or wood where there is not, never through a pen, a building
 * or water, and bending round where each pack lies when the night starts (`level.packs`) where the
 * way round is not much longer (MAN_ROUTE.detourMax). The cells of the cheapest such way from `from`
 * to `to` (MAN_ROUTE's costs), eight ways from each cell, a
 * diagonal step only between two cells it could also cross; kept to its corners, so the pen draws
 * straight lines that bend where the way bends. From the level alone, the same every time.
 */
export function routeLeg(level: BreachLevel, park: ParkState, from: SiteCell, to: SiteCell): readonly SiteCell[] {
  return routeWay(level, park, from, to).cells
}

/**
 * `routeLeg`'s way and the packs it bends round (round eight: "the line bends round the packs and
 * nothing says why"): each pack the plain way passes within MAN_ROUTE.packReach of that the drawn way
 * keeps farther from, at its cell.
 */
export function routeWay(level: BreachLevel, park: ParkState, from: SiteCell, to: SiteCell): { readonly cells: readonly SiteCell[]; readonly shuns: readonly SiteCell[] } {
  const R = MAN_ROUTE
  const width = SITE.width
  const height = level.grid.length / width
  const step = (c: number): number => {
    if (c === from || c === to) return R.walk
    const kind = level.grid[c]!
    if (kind === 'path' || kind === 'glass') return R.walk
    if (park.terrain[c] === 'water') return Infinity
    if (kind === 'open') return R.open
    if (kind === 'forest') return R.forest
    return Infinity
  }
  // Where the packs lie: their own cell and its ring cost the most, the next ring less. A feeding party
  // of compys is fodder, no danger to walk past (PACKS.compy); a hunting party is.
  const near = new Float64Array(level.grid.length)
  // R89: the truce pack on the way to the first rifle looks and lets you pass: the line goes by it, near enough to see it whole (gameplay, 03:02Z).
  const dangerous = level.packs.filter((p) => p.truce !== true && (p.species !== 'compy' || p.behaviour === 'hunting'))
  for (const p of dangerous) {
    const [px, py] = [cellX(p.cell), cellY(p.cell)]
    for (let dy = -R.packReach; dy <= R.packReach; dy++) {
      for (let dx = -R.packReach; dx <= R.packReach; dx++) {
        const [x, y] = [px + dx, py + dy]
        if (x < 0 || y < 0 || x >= width || y >= height) continue
        const ring = Math.max(Math.abs(dx), Math.abs(dy))
        near[y * width + x] = near[y * width + x]! + (ring <= 1 ? R.packNear : R.packRing)
      }
    }
  }
  /** The cells of the cheapest way, with the packs' cost or without it; null when there is none. */
  const cheapest = (shun: boolean): number[] | null => {
    const cost = new Float64Array(level.grid.length).fill(Infinity)
    const back = new Int32Array(level.grid.length).fill(-1)
    const done = new Uint8Array(level.grid.length)
    cost[from] = 0
    // A grid of a few thousand cells: the cheapest open cell by a plain scan is fast enough, twice per level.
    for (;;) {
      let c = -1
      for (let i = 0; i < cost.length; i++) if (!done[i] && cost[i]! < Infinity && (c < 0 || cost[i]! < cost[c]!)) c = i
      if (c < 0 || c === to) break
      done[c] = 1
      const [x, y] = [c % width, Math.floor(c / width)]
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue
          const [nx, ny] = [x + dx, y + dy]
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue
          const n = ny * width + nx
          const own = step(n)
          if (own === Infinity || done[n]) continue
          if (dx !== 0 && dy !== 0 && (step(y * width + nx) === Infinity || step(ny * width + x) === Infinity)) continue
          const next = cost[c]! + (own + (shun ? near[n]! : 0)) * (dx !== 0 && dy !== 0 ? Math.SQRT2 : 1)
          if (next < cost[n]!) {
            cost[n] = next
            back[n] = c
          }
        }
      }
    }
    if (cost[to] === Infinity) return null
    const cells: number[] = []
    for (let c: number = to; c >= 0; c = back[c]!) cells.unshift(c)
    return cells
  }
  const length = (cells: readonly number[]): number => cells.slice(1).reduce((sum, c, i) => sum + Math.hypot((c % width) - (cells[i]! % width), Math.floor(c / width) - Math.floor(cells[i]! / width)), 0)
  const plain = cheapest(false)
  if (!plain) return { cells: [from, to], shuns: [] }
  const round = cheapest(true)
  // The way round a pack, unless it is more than `detourMax` times as long as the plain way: then he
  // draws the plain way past it, as a careful person who has no other way walks it.
  const cells = round && length(round) <= R.detourMax * length(plain) ? round : plain
  const closest = (way: readonly number[], p: SiteCell) => Math.min(...way.map((c) => chebyshev(c as SiteCell, p)))
  const shuns = cells === plain ? [] : dangerous.filter((p) => closest(plain, p.cell) <= R.packReach && closest(cells, p.cell) > closest(plain, p.cell)).map((p) => p.cell)
  // Its corners: a cell is kept where the way turns.
  const corners = cells.filter((c, i) => {
    const a = cells[i - 1]
    const b = cells[i + 1]
    if (a === undefined || b === undefined) return true
    return (c % width) - (a % width) !== (b % width) - (c % width) || Math.floor(c / width) - Math.floor(a / width) !== Math.floor(b / width) - Math.floor(c / width)
  }) as SiteCell[]
  return { cells: corners, shuns }
}

/**
 * R88: the man's route, as he would plan it from the roster before the night: of the stations with
 * someone on shift, the one reached soonest from the command center's door by way of the relay that
 * powers it (R74), then on to the strongpoint. Each leg's way is `routeLeg`'s.
 */
export function manRoute(level: BreachLevel): readonly { readonly kind: 'relay' | 'station' | 'goal'; readonly cell: SiteCell }[] {
  const apart = (a: SiteCell, b: SiteCell) => Math.hypot(cellX(a) - cellX(b), cellY(a) - cellY(b))
  const legs = level.stations
    .filter((s) => !s.dark && s.waiting.length > 0)
    .map((s) => {
      const relay = s.poweredBy === undefined ? undefined : level.relays.find((r) => r.id === s.poweredBy)
      const stops = relay ? [{ kind: 'relay' as const, cell: relay.cell }, { kind: 'station' as const, cell: s.cell }] : [{ kind: 'station' as const, cell: s.cell }]
      const length = stops.reduce((sum, stop, i) => sum + apart(i === 0 ? level.door : stops[i - 1]!.cell, stop.cell), 0)
      return { stops, length }
    })
    .sort((a, b) => a.length - b.length)
  return [...(legs[0]?.stops ?? []), { kind: 'goal', cell: level.strongpoint }]
}

function captionOf(act: BreachAct, events: readonly BreachEvent[]): string | null {
  const { park } = act
  let caption: string | null = null
  for (const e of events) {
    if (e.kind === 'reloaded') return e.at === 'door' ? 'You died. Back outside the bunker door.' : 'You died. Reloading at the last station.'
    if (e.kind === 'hit' && e.hit.takenBy !== 'player') caption = e.hit.died ? `${nameOf(park, e.hit.takenBy)} died stopping it.` : `${nameOf(park, e.hit.takenBy)} stopped it.`
    else if (e.kind === 'memberJoined') caption ??= `${nameOf(park, e.member)} joins you.`
    else if (e.kind === 'saved') caption ??= 'Saved'
    else if (e.kind === 'refilled') caption ??= `Refilled: ${e.rounds} rounds`
    else if (e.kind === 'relayOn') caption ??= 'Relay restored'
  }
  return caption
}

const breachEvents = (events: readonly GameEvent[]): BreachEvent[] =>
  events.filter((e): e is BreachEvent => BREACH_EVENT_KINDS.has(e.kind))
const BREACH_EVENT_KINDS: ReadonlySet<string> = new Set<BreachEvent['kind']>([
  'shot', 'dryFire', 'actorDown', 'packAlerted', 'leap', 'charge', 'hit', 'memberJoined', 'reloaded', 'saved', 'refilled',
  'holdProgress', 'relayOn', 'doorOpen', 'rollCall', 'headlineCall', 'strikeStart', 'strikeEnd', 'flareThrown', 'footstep', 'ended',
  'doorBarred', 'stationDead', 'relayAlreadyOn', 'rackEmpty',
])

const sounds = (events: readonly GameEvent[], b: BreachState, level: BreachLevel): SoundCue[] => {
  if (events.length === 0) return []
  const near = (actors: readonly Actor[]): Vec2 | null =>
    actors.reduce<Actor | null>((best, a) => (best === null || Math.hypot(a.at.x - b.player.at.x, a.at.z - b.player.at.z) < Math.hypot(best.at.x - b.player.at.x, best.at.z - b.player.at.z) ? a : best), null)?.at ?? null
  return soundsFor(events, { actorAt: (id) => b.actors[id]?.at ?? null, packAt: (pack) => near(b.actors.filter((a) => a.pack === pack && a.mode !== 'dead')), armed: b.armed, relayAt: (id) => {
    const r = level.relays.find((x) => x.id === id)
    return r ? r.box : null
  } })
}

/** The hands and rifle, in camera space (pivot `eye`): the renderer hangs `eye` assets on the camera. */
function heldEntities(walked: number, sprinting: boolean, holdingSeconds: number | null, firing: number | null, rifle: boolean, flare: { carried: boolean; thrownAgo: number | null } = { carried: false, thrownAgo: null }, lowered = false): EntityView[] {
  const at = v3(0, lowered ? -HANDS.drop : 0, 0)
  const pace = sprinting ? PLAYER.sprint : PLAYER.walk
  const gait = { clip: (sprinting ? 'run' : 'walk') as ClipName, clipTime: walked / pace }
  // The hands play the rifle's clip at the same time, so they kick with the gun.
  const fire = rifle && firing !== null ? { clip: 'fire' as ClipName, clipTime: firing } : null
  const throwing = flare.thrownAgo !== null ? { clip: 'throw' as ClipName, clipTime: flare.thrownAgo } : null
  const hands = holdingSeconds !== null ? { clip: 'interact' as ClipName, clipTime: holdingSeconds } : (throwing ?? fire ?? gait)
  const out = [entity('held:hands', 'fp.hands', at, hands)]
  if (rifle) out.push(entity('held:rifle', 'fp.rifle', at, fire ?? gait))
  // The flare rides in the left hand while one is carried, and leaves it in the throw.
  if (throwing) out.push(entity('held:flare', 'fp.flare', at, throwing))
  else if (flare.carried && holdingSeconds === null) out.push(entity('held:flare', 'fp.flare', at, { clip: 'idle', clipTime: gait.clipTime }))
  return out
}

/** The breach's frame, with the opening scene drawn into it while it plays (src/core/view/opening.ts). */
export function breachView(act: BreachAct, events: readonly GameEvent[]): FirstPersonView {
  return openingFrame(act, parkFrame(act, events))
}

/**
 * R79: a staffed station has someone in it with a rifle to give: it has power (not dark, R74's relay
 * on) and a member waits there (gameplay lane's rule, 2026-12-17).
 */
export function stationStaffed(level: BreachLevel, b: BreachState, cell: SiteCell): boolean {
  // R74: a station waiting for a relay's power is dark until it is on (refugeDark).
  return !refugeDark(level, b.relaysOn, cell) && (b.waiting.find((w) => w.station === cell)?.members.length ?? 0) > 0
}

/**
 * R88: a station is `staffed` (power and someone in it: lit, a rifle to give), `waiting` (someone in it
 * and no power yet, R74: shut, a hand-lamp behind the shutters) or `empty` (nobody: shut and dark, R60).
 */
/**
 * R90, art/doors: the strongpoint's variant for the relays the way out needs (`on`, in the order the
 * level names them, at most STRONGPOINT.doorRelaysMax): a lamp each, white once its relay is on.
 */
export function strongpointDoor(on: readonly boolean[]): number {
  const n = Math.min(STRONGPOINT_DOOR.lamps, on.length)
  let mask = 0
  for (let k = 0; k < n; k++) if (on[k]) mask |= 1 << k
  return STRONGPOINT_DOOR.variantPerLamp * n + mask
}

/**
 * R79, R88, art/left: how a station's shell reads. Staffed: its lit room with its first waiting member
 * (the roster index is the variant). Waiting for power: shut, a face at the grille and a hand-lamp
 * moving behind it (`unpowered`, its 5 s cycle on the night's clock). Empty: shut and dark. While you
 * are still inside after the pickup, the room keeps its light and shows the hook you took the rifle
 * from and the portrait of who joined you (STATION_ROOM.afterPickup + index).
 */
function stationLook(st: BreachLevel['stations'][number], state: 'staffed' | 'waiting' | 'empty', b: BreachState): Partial<EntityView> {
  const waiting = b.waiting.find((w) => w.station === st.cell)?.members ?? []
  if (b.player.inside === st.cell) {
    const joined = st.waiting.find((id) => b.withYou.includes(id))
    if (joined !== undefined && (state !== 'staffed' || waiting.length === 0)) return { clip: 'staffed', variant: STATION_ROOM.afterPickup + joined }
  }
  if (state === 'staffed') return { clip: 'staffed', variant: waiting[0] ?? 0 }
  if (state === 'waiting') return { clip: 'unpowered', clipTime: b.tick / TICK_HZ }
  return { clip: 'empty' }
}

export function stationState(level: BreachLevel, b: BreachState, cell: SiteCell): 'staffed' | 'waiting' | 'empty' {
  if (stationStaffed(level, b, cell)) return 'staffed'
  const people = (b.waiting.find((w) => w.station === cell)?.members.length ?? 0) > 0
  const station = level.stations.find((s) => s.cell === cell)
  return people && station !== undefined && !station.dark ? 'waiting' : 'empty'
}

/** Camera at the player's eye, actors with clips, members, relays and lamps, flares, the HUD and roll call. */
function parkFrame(act: BreachAct, events: readonly GameEvent[]): FirstPersonView {
  const { breach: b, level, park } = act
  const m = level.cellWorldMetres
  const seconds = b.tick / TICK_HZ
  const happened = breachEvents(events)
  const eye = v3(b.player.at.x, PLAYER.eyeHeight, b.player.at.z)
  const look = forward(b.player.yaw)
  const ahead = (metres: number, y: number): Vec3 => v3(eye.x + look.x * metres, y, eye.z + look.z * metres)
  const entities: EntityView[] = []

  const glints: Glint[] = []
  for (const a of b.actors) {
    const e = actorEntity(a, seconds, b.attention[a.id], b.player.at, b.companion.seconds)
    entities.push(e)
    const kind = a.mode === 'dead' ? null : eyeKind(b.attention[a.id])
    if (kind) glints.push(...eyesOf(e, kind, b.player.at))
  }

  const hl = b.headline
  if (hl.phase === 'striking' || hl.phase === 'contain' || b.phase === 'bunker') {
    const asset = SPECIES[level.headline.species].asset
    const clip = b.phase === 'bunker' ? clipOf(asset, 'roar', 'attack') : hl.phase === 'striking' ? clipOf(asset, 'run') : clipOf(asset, 'walk')
    const e = entity('headline', asset, on(hl.at), { facing: facingOfYaw(hl.facing), clip, clipTime: seconds, scale: level.headline.alpha ? LOOK.alphaScale : 1 })
    entities.push(e)
    // Striking, it hunts you: its eyes are on you.
    if (hl.phase === 'striking') glints.push(...eyesOf(e, 'marked', b.player.at))
  }

  // Members waiting at stations stand by the door; at a staffed station the one inside is its figure (R79).
  for (const w of b.waiting) {
    if (stationStaffed(level, b, w.station)) continue
    const c = centreOf(w.station, m)
    w.members.forEach((id, i) => {
      const spot = { x: c.x + (i - (w.members.length - 1) / 2) * LOOK.memberSpacing, z: c.z + assetSpec('station.security').size[2] }
      entities.push(entity(`member:${id}`, 'person.detail', on(spot), { clip: 'wait', clipTime: seconds + i, variant: id }))
    })
  }
  // r84: the member who took the last hit appears in front of you, stops it, and may fall.
  const hit = lastHit(b)
  const ago = hitSecondsAgo(b)
  const stepping = hit && ago !== null && hit.takenBy !== 'player' ? hit.takenBy : null
  // R55: the members with you walk your trail behind you by themselves, walking while their next trail point is ahead of them.
  for (const p of b.party) {
    if (p.member === stepping) continue
    // Played from the IPO card (round six): the members who join you stand where you stand until your trail
    // leads them off, and drawn there they filled the frame with the inside of their bodies. One at your
    // shoulder is not drawn until they are a body's width away.
    if (Math.hypot(p.at.x - b.player.at.x, p.at.z - b.player.at.z) < LOOK.memberClearMetres) continue
    const next = b.trail.find((t) => t.seq === p.next)
    const walking = next !== undefined && Math.hypot(next.at.x - p.at.x, next.at.z - p.at.z) > LOOK.partyStillMetres
    entities.push(entity(`member:${p.member}`, 'person.detail', on(p.at), { facing: facingOfYaw(p.facing), clip: walking ? 'walk' : 'idle', clipTime: seconds + p.member * 0.41, variant: p.member }))
  }
  if (hit && ago !== null && hit.takenBy !== 'player' && !entities.some((e) => e.key === `member:${hit.takenBy}`)) {
    const large = hit.cause.kind === 'headline' || hit.cause.kind === 'fence' || hit.cause.kind === 'stun'
    // R77: the one who steps in at the first break falls where the rules put them, and lies there after.
    const steppedAt = b.companion.fallOn?.member === hit.takenBy ? on(b.companion.fallOn.at) : null
    // art/night-life: one who dies for you steps in COMPANION.stepInMetres in front of you, as at the first break.
    entities.push(entity(`member:${hit.takenBy}`, 'person.detail', steppedAt ?? ahead(hit.died ? COMPANION.stepInMetres : LOOK.memberAhead, 0), {
      facing: facingOfYaw(b.player.yaw + Math.PI),
      clip: hit.died ? 'death' : large ? 'tackle' : 'fire',
      clipTime: ago,
      variant: hit.takenBy,
    }))
  }

  // R77: the member who stepped in front of you at the first break, once r84 has shown them falling
  // in front of you, lies where they fell, the animals on them, for the rest of the breach.
  const fallOn = b.companion.fallOn
  if (fallOn) {
    const begun = b.tick - Math.round((COMPANION.fallOnSeconds - fallOn.seconds) * TICK_HZ)
    const fell = [...b.hits].reverse().find((h) => h.takenBy !== 'player' && (fallOn.seconds <= 0 || h.tick <= begun))
    if (fell && fell.takenBy !== 'player' && !entities.some((e) => e.key === `member:${fell.takenBy}`)) {
      entities.push(entity(`member:${fell.takenBy}`, 'person.detail', on(fallOn.at), {
        facing: facingToward({ x: fallOn.at.x - b.player.at.x, z: fallOn.at.z - b.player.at.z }),
        clip: 'death',
        clipTime: (b.tick - fell.tick) / TICK_HZ,
        variant: fell.takenBy,
      }))
    }
  }

  const rigs = relayRigs(level, park)
  level.relays.forEach((r, i) => {
    const lit = b.relaysOn[i] ?? false
    const at = on(r.box)
    const facing = rigs[i]?.facing ?? 0
    // R114: the beacon carries the relay's board number as its variant (0: the lead, on no board).
    const variant = boardNumberOf(level, r.id) ?? 0
    entities.push(entity(`relay:${r.id}`, 'relay.box', at, { clip: lit ? 'on' : 'dead', facing }))
    entities.push(entity(`beacon:${r.id}`, 'marker.relay', at, { clip: lit ? 'on' : 'dead', tint: lit ? 'highlight' : 'none', facing, variant }))
  })
  // An electric pen fence is dead until a relay of its pen is on (the scenery holds the other fences).
  for (const pen of park.pens) {
    if (FENCES[pen.tier].asset !== 'fence.electric' || penHold(level, pen) === 'loose') continue
    const live = level.relays.some((r, i) => r.pen === pen.id && (b.relaysOn[i] ?? false))
    entities.push(...penEntities(pen, gateCell(pen, level.grid, park.walk), 'held', m, live ? 'on' : 'dead').filter((e) => e.asset === 'fence.electric'))
  }
  // R39, art/doors: a command center you did not sit in stands shut and dark, its front toward its
  // door (a refuge that saves); its doors slide open while you are at them or inside, so the dark room
  // you walked into is a room round you (a stranger's park: inside one, the eye saw the open night
  // through its walls and walked into them).
  for (const c of level.closedCenters ?? []) {
    const cells = buildingCells('bunker', c.corner)
    const centre = cellsCentre(cells, m)
    const door = centreOf(c.step, m)
    const doorCell = centreOf(c.door, m)
    const gap = { x: (doorCell.x + door.x) / 2, z: (doorCell.z + door.z) / 2 }
    const inside = b.player.inside !== null && cells.includes(b.player.inside)
    const atDoor = Math.hypot(b.player.at.x - gap.x, b.player.at.z - gap.z) <= SPARE_CENTER.openMetres
    entities.push(entity(`building:closed:${c.corner}`, 'building.bunker', on(centre), { clip: inside || atDoor ? 'open' : 'closed', facing: Math.atan2(door.x - centre.x, door.z - centre.z) }))
  }
  // R90 (gameplay): the door opens when the relays the way out needs are on; a lamp for each of them,
  // red to white, and its bar, facing its doorway.
  const allOn = level.relays.length > 0 && doorOpen(level, b.relaysOn)
  const sp = centreOf(level.strongpoint, m)
  const spDoor = centreOf(doorwayOf(level, 'strongpoint', level.strongpoint), m)
  entities.push(entity('building:strongpoint', 'building.strongpoint', on(sp), {
    clip: allOn ? 'open' : 'closed',
    variant: strongpointDoor(doorRelaysOf(level).map((id) => b.relaysOn[id] ?? false)),
    facing: spDoor.x === sp.x && spDoor.z === sp.z ? 0 : facingToward({ x: spDoor.x - sp.x, z: spDoor.z - sp.z }),
  }))
  // On the strongpoint's flight deck, not inside its walls: at night it waits on the lit pad once every
  // relay is on (art/ingame; by day the pad is empty), and takes off in the escape.
  if (b.ending?.kind === 'escape' || allOn) {
    entities.push(entity('helicopter', 'vehicle.helicopter', on(centreOf(level.strongpoint, m), LOOK.strongpointDeck), b.ending?.kind === 'escape' ? { clip: 'takeoff', clipTime: 0 } : { clip: 'idle', clipTime: seconds }))
  }

  const glowHeight = assetSpec('fx.flare-glow').size[1] / 2
  for (const f of b.activeFlares) {
    const burnt = FLARE.burnSeconds - f.secondsLeft
    entities.push(entity(`flare:${f.id}`, 'prop.flare', on(f.at), { clip: 'burn', clipTime: burnt }))
    entities.push(entity(`flare:${f.id}:glow`, 'fx.flare-glow', on(f.at, glowHeight), { clip: 'burn', clipTime: burnt }))
  }

  happened.forEach((e, i) => {
    const key = `fx:${b.tick}:${i}`
    if (e.kind === 'shot') {
      entities.push(entity(`${key}:muzzle`, 'fx.muzzle', ahead(LOOK.muzzleAhead, LOOK.shotHeight), { facing: facingOfYaw(b.player.yaw), clip: 'fire' }))
      const dx = e.to.x - e.from.x
      const dz = e.to.z - e.from.z
      const along = Math.hypot(dx, dz)
      if (along > 0) {
        entities.push(entity(`${key}:tracer`, 'fx.tracer', v3((e.from.x + e.to.x) / 2, LOOK.shotHeight, (e.from.z + e.to.z) / 2), {
          facing: facingToward({ x: dx, z: dz }),
          clip: 'fire',
          scale: along / assetSpec('fx.tracer').size[2],
        }))
      }
      if (e.hit !== null) entities.push(entity(`${key}:blood`, 'fx.blood', on(e.to, LOOK.shotHeight), { clip: 'attack' }))
    } else if (e.kind === 'hit') {
      entities.push(entity(`${key}:blood`, 'fx.blood', ahead(LOOK.memberAhead, LOOK.shotHeight), { clip: 'attack' }))
    } else if (e.kind === 'relayOn') {
      const r = level.relays.find((x) => x.id === e.relay)
      if (r) entities.push(entity(`${key}:spark`, 'fx.spark', on(r.box, assetSpec('relay.box').size[1]), { clip: 'on' }))
    } else if (e.kind === 'charge') {
      const a = b.actors.find((x) => x.id === e.actor)
      if (a) entities.push(entity(`${key}:dust`, 'fx.dust', on(a.at, assetSpec('fx.dust').size[1] / 2), { clip: 'charge' }))
    }
  })

  const cooldownSeconds = b.player.cooldown / TICK_HZ
  const firing = b.player.cooldown > 0 ? AMMO.fireSeconds - cooldownSeconds : null
  // The newest flare's burn time is the time since it was thrown; the throw shows for the hands' clip length.
  const newest = b.activeFlares.reduce((least, f) => Math.min(least, FLARE.burnSeconds - f.secondsLeft), Infinity)
  const thrownAgo = newest < LOOK.throwSeconds ? newest : null
  const raised = b.map !== null && b.map.raisedSeconds > 0 ? b.map.raisedSeconds : null
  if (raised !== null) {
    // R42, R56: the map up in both hands; the rifle and the flare are put away while it is.
    entities.push(entity('held:hands', 'fp.hands', v3(0, 0, 0), { clip: 'interact', clipTime: LOOK.mapHandsTime }), entity('held:map', 'fp.map', v3(0, MAP_FACE.lift, 0), { clip: 'idle', clipTime: raised }))
  } else if (b.map?.knocked === true) {
    // R81: a warning near you knocked it down; it hangs at the bottom of the frame, in your hands, until you let go of the key.
    const down = v3(0, MAP_FACE.lift - MAP_FACE.knockedDrop, 0)
    entities.push(entity('held:hands', 'fp.hands', v3(0, -MAP_FACE.knockedDrop, 0), { clip: 'interact', clipTime: LOOK.mapHandsTime }), entity('held:map', 'fp.map', down, { clip: 'idle', clipTime: 0 }))
  } else {
    // Round eight: lowered on the long walk, so the frame is the park; up the moment something is near or you act.
    const near = (a: Actor) => a.mode !== 'dead' && !gentle(a) && Math.hypot(a.at.x - b.player.at.x, a.at.z - b.player.at.z) <= HANDS.nearMetres
    const ready = firing !== null || thrownAgo !== null || b.holding !== null || hl.phase === 'called' || hl.phase === 'striking' || b.attention.some((a) => a.state !== 'ignoring') || b.actors.some(near)
    entities.push(...heldEntities(b.player.walkedMetres, b.player.stance === 'sprint', b.holding?.seconds ?? null, firing, b.armed, { carried: b.flares > 0, thrownAgo }, !ready))
  }

  // R79: a station is staffed (lit panes, a figure inside, its post and its ammunition locker outside) while
  // someone waits there with a rifle to give, else empty (shutters, a bench, a dim bar over the door).
  // The locker stands open while you are in its reach.
  for (const st of level.stations) {
    const c = centreOf(st.cell, m)
    const staffed = stationStaffed(level, b, st.cell)
    const state = stationState(level, b, st.cell)
    entities.push(entity(`station:${st.cell}`, 'station.security', on(c), stationLook(st, state, b)))
    if (!staffed) continue
    const [w] = assetSpec('station.security').size
    const near = Math.hypot(c.x - b.player.at.x, c.z - b.player.at.z) <= PLAYER.useRangeMetres + w
    entities.push(entity(`station:${st.cell}:ammo`, 'station.ammo', v3(c.x - w / 2 - LOOK.lockerBeside, 0, c.z), { clip: near ? 'open' : 'closed', facing: Math.PI / 2 }))
  }

  const lamps: LampView[] = walkLamps(level, park)
    .filter((l) => l.station === undefined || stationStaffed(level, b, l.station))
    .map((l) => ({ key: l.key, at: l.at, colour: l.colour, on: l.relay === null || (b.relaysOn[l.relay] ?? false), lead: l.lead }))
  for (const lamp of lamps) entities.push(entity(lamp.key, 'prop.lamp', v3(lamp.at.x, 0, lamp.at.z), { clip: lamp.on ? 'on' : 'dead' }))
  for (const f of b.activeFlares) lamps.push({ key: `flare:${f.id}`, at: on(f.at, LOOK.flareLightHeight), colour: LOOK.flareColour, on: true })
  // R88: a station with people in it and no power shows a hand-lamp behind its shutters.
  for (const st of level.stations) {
    if (stationState(level, b, st.cell) !== 'waiting') continue
    const c = centreOf(st.cell, m)
    lamps.push({ key: `handlamp:${st.cell}`, at: v3(c.x + HAND_LAMP.at[0], HAND_LAMP.at[1], c.z + HAND_LAMP.at[2]), colour: HAND_LAMP.colour, on: true })
  }

  const relaysOn = b.relaysOn.filter(Boolean).length
  const doorCentre = centreOf(level.door, m)
  const atDoor = b.phase === 'crossing' && Math.hypot(doorCentre.x - b.player.at.x, doorCentre.z - b.player.at.z) <= m
  const rollCallEvent = happened.find((e) => e.kind === 'rollCall')
  // R80: the animal whose hit killed you, by the key it is drawn under.
  const fatal = happened.findLast((e) => e.kind === 'hit' && e.hit.takenBy === 'player')
  const killedBy = fatal?.kind === 'hit' ? (fatal.by === 'headline' ? 'headline' : `actor:${fatal.by}`) : undefined
  const intercept = interceptOf(b)
  const hud: HudView = {
    // R53: no rifle and no count of rounds until the first station gives it.
    rounds: b.armed ? b.rounds : 0,
    roundsMax: b.armed ? AMMO.stationRounds : 0,
    flares: b.flares,
    detail: detailRows(act),
    relaysOn,
    relaysTotal: level.relays.length,
    objective: objectiveOf(act, relaysOn),
    prompt: promptOf(act),
    // A hold's share as a bar under the crosshair: the gate's, and (look's ask of 2026-12-18 07:48Z, both
    // strangers let go thinking it broken) a relay's, its progress kept across holds (R115).
    hold: holdShare(level, b),
    headlineNear: hl.phase === 'called' || hl.phase === 'striking',
    crosshair: b.armed && b.phase !== 'ended',
    map: mapOf(act),
    rollCall: rollCallEvent?.kind === 'rollCall' ? rollCallEvent.lines : atDoor ? level.rollCall : null,
    caption: captionOf(act, happened),
    reloads: b.reloads,
  }

  return {
    camera: { at: eye, yaw: b.player.yaw, pitch: b.player.pitch, fovDegrees: LOOK.fovDegrees, walked: b.player.walkedMetres, hitSecondsAgo: hitSecondsAgo(b) },
    entities,
    lamps,
    lighting: 'breachNight',
    rain: true,
    hud,
    sounds: sounds(events, b, level),
    moments: [...truceMoments(b), ...footfalls(entities, b.player.at, seconds), ...feeding(entities, b.player.at, seconds)],
    glints,
    opening: null,
    holds: level.relays.flatMap((r, i) => {
      const share = Math.min(1, (b.relayProgress[i] ?? 0) / holdSecondsOf(r))
      return b.relaysOn[i] || share <= 0 ? [] : [{ key: `relay:${r.id}`, at: on(r.box, assetSpec('relay.box').size[1] + RELAY_LOOK.pipsAbove), share }]
    }),
    ...(killedBy === undefined ? {} : { killedBy }),
    ...(intercept === null ? {} : { intercept }),
    ...refusedOf(act, happened),
  }
}

/**
 * R95(d): a use press the rules refused in these events: at the barred strongpoint door (R90), the
 * door's relays still dead, for the map to pulse their places the next time it is raised.
 */
function refusedOf(act: BreachAct, happened: readonly BreachEvent[]): Pick<FirstPersonView, 'refused'> {
  const { breach: b, level } = act
  const boxOf = (id: RelayId) => level.relays.filter((r) => r.id === id).map((r) => ({ x: r.box.x / level.cellWorldMetres, y: r.box.z / level.cellWorldMetres }))
  // R95(d): a station without power: its dead lamp blinks and the relay it waits for pulses on the map.
  const dead = happened.find((e) => e.kind === 'stationDead')
  if (dead?.kind === 'stationDead') return { refused: { waitingFor: dead.relay === null ? [] : boxOf(dead.relay), lamp: `lamp:station:${dead.station}` } }
  if (!happened.some((e) => e.kind === 'doorBarred')) return {}
  return { refused: { waitingFor: doorRelaysOf(level).filter((id) => !(b.relaysOn[id] ?? false)).flatMap(boxOf) } }
}
