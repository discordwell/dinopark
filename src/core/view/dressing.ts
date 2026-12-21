/**
 * Unit `fp-view`. The breach level dressed as the park it was: the paved walk and service roads
 * drawn narrower than their cells, guest rails where the walk faces a pen or the river, planted
 * verges, forest that closes the view, meadow and pen ground with something growing on it, and
 * what the breach left lying about (the jeep wrecks, carcasses where a pack feeds, the crowd's
 * benches). Pure: every placement comes from a seeded stream named by its cell, never a clock.
 *
 * Nothing here adds or moves a collider. The walk is still a whole cell to walk on; it is only drawn as a path with
 * ground on either side. R212 (ruling S) gives the banner posts and the verge's and meadow's palms bodies where they are
 * drawn (src/core/breach/bodies.ts), so none is put on a job's pad.
 */
import type { AssetName } from '../../contract/asset-names.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { BreachLevel, CellKind } from '../../contract/level.ts'
import type { ParkState } from '../../contract/park.ts'
import type { EntityView, Vec3 } from '../../contract/view.ts'
import { PLAYER } from '../data/breach.ts'
import { DRESSING, JOB_LIGHT } from '../data/look.ts'
import { NIGHT_BODIES, RELAY_PAD } from '../data/level.ts'
import { doorRelaysOf } from '../breach/power.ts'
import { openingPoint } from '../breach/opening.ts'
import { OPENING_PLAN } from '../data/opening.ts'
import { relayBoxGap } from '../../level/pads.ts'
import { cellAt, cellX, cellY } from '../ids.ts'
import { createRng, type Rng } from '../rng.ts'
import * as exact from '../geom/exactMath.ts'

export type Side = 'north' | 'east' | 'south' | 'west'
export const SIDES: readonly Side[] = ['north', 'east', 'south', 'west']
const STEP: Readonly<Record<Side, readonly [number, number]>> = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] }

/** How the paved network lies: which cells are paved, how wide, and which sides join a neighbour. */
export interface PavedLayout {
  /** Paved cells and their paving: the guest walk, a service road, or a whole paved cell (a station, a building's door). */
  readonly kind: ReadonlyMap<SiteCell, 'walk' | 'road' | 'square'>
  readonly joins: ReadonlyMap<SiteCell, ReadonlySet<Side>>
}

const neighbour = (cell: SiteCell, side: Side): SiteCell | null => cellAt(cellX(cell) + STEP[side][0], cellY(cell) + STEP[side][1])

const layoutMemo = new WeakMap<BreachLevel, PavedLayout>()

/** The paved network of a level: every network cell, station, building door and viewing point, joined to paved neighbours. */
export function pavedLayout(level: BreachLevel, park: ParkState): PavedLayout {
  const memo = layoutMemo.get(level)
  if (memo) return memo
  const walk = new Set(park.walk)
  const viewCells = new Set(park.views.filter((v) => v.kind !== 'glass').map((v) => v.cells[0]).filter((c): c is SiteCell => c !== undefined))
  const kind = new Map<SiteCell, 'walk' | 'road' | 'square'>()
  level.grid.forEach((k, i) => {
    const cell = i as SiteCell
    if (k === 'path') kind.set(cell, walk.has(cell) ? 'walk' : 'road')
    else if (k === 'station' || k === 'strongpoint' || k === 'bunker') kind.set(cell, 'square')
    else if (k === 'glass') kind.set(cell, 'walk')
  })
  for (const c of viewCells) if (!kind.has(c)) kind.set(c, 'walk')
  const joins = new Map<SiteCell, Set<Side>>()
  for (const cell of kind.keys()) {
    const sides = new Set<Side>()
    for (const side of SIDES) {
      const n = neighbour(cell, side)
      if (n !== null && kind.has(n)) sides.add(side)
    }
    joins.set(cell, sides)
  }
  const layout = { kind, joins }
  layoutMemo.set(level, layout)
  return layout
}

const v3 = (x: number, y: number, z: number): Vec3 => ({ x, y, z })

function entity(key: string, asset: AssetName, at: Vec3, more: Partial<Omit<EntityView, 'key' | 'asset' | 'at'>> = {}): EntityView {
  return { key, asset, at, facing: 0, clip: null, clipTime: 0, scale: 1, length: null, tint: 'none', ...more }
}

const widthOf = (k: 'walk' | 'road'): number => (k === 'walk' ? DRESSING.walkWidth : DRESSING.roadWidth)

/** Where a lamp stands beside a walk cell's paving: on a side that does not join, else at the outer corner. */
export function lampSpot(layout: PavedLayout, cell: SiteCell, m: number): { x: number; z: number } {
  const c = { x: (cellX(cell) + 0.5) * m, z: (cellY(cell) + 0.5) * m }
  const joins = layout.joins.get(cell) ?? new Set<Side>()
  const k = layout.kind.get(cell)
  const half = (k === 'walk' || k === 'road' ? widthOf(k) : m) / 2 + DRESSING.lampBeyondEdge
  // Prefer a side across the way (so the lamp stands beside it), alternating by cell so a straight run zigzags.
  const free = SIDES.filter((s) => !joins.has(s))
  const across = free.filter((s) => joins.has(opposite(perpendicular(s))) || joins.has(perpendicular(s)))
  const choices = across.length > 0 ? across : free
  if (choices.length === 0) return { x: c.x + half, z: c.z + half }
  const side = choices[(cellX(cell) + cellY(cell)) % choices.length]!
  return { x: c.x + STEP[side][0] * half, z: c.z + STEP[side][1] * half }
}

const opposite = (s: Side): Side => ({ north: 'south', south: 'north', east: 'west', west: 'east' } as const)[s]
const perpendicular = (s: Side): Side => ({ north: 'east', south: 'west', east: 'south', west: 'north' } as const)[s]

/**
 * The paving as strips: each maximal straight run of joined paved cells is one strip of its width,
 * from the first cell's centre to the last's, so a straight walk is one draw and a corner shows.
 */
function pavingStrips(layout: PavedLayout, m: number): EntityView[] {
  const out: EntityView[] = []
  const size = (asset: AssetName) => assetSpec(asset).size[2]
  const assetOf = (k: 'walk' | 'road' | 'square'): AssetName => (k === 'road' ? 'ground.service-road' : 'ground.path')
  const widthAt = (cell: SiteCell): number => {
    const k = layout.kind.get(cell)!
    return k === 'square' ? DRESSING.walkWidth : widthOf(k)
  }
  const strip = (key: string, from: SiteCell, to: SiteCell, alongX: boolean) => {
    const k = layout.kind.get(from) === 'road' && layout.kind.get(to) === 'road' ? 'road' : 'walk'
    const width = Math.min(widthAt(from), widthAt(to))
    const ax = (cellX(from) + 0.5) * m
    const az = (cellY(from) + 0.5) * m
    const bx = (cellX(to) + 0.5) * m
    const bz = (cellY(to) + 0.5) * m
    const run = exact.hypot2(bx - ax, bz - az) + width
    const asset = assetOf(k)
    // A tile is `length` across (its x) and `scale` of its size along (its z); facing turns z onto x.
    out.push(entity(key, asset, v3((ax + bx) / 2, 0, (az + bz) / 2), { facing: alongX ? Math.PI / 2 : 0, length: width, scale: run / size(asset) }))
  }
  const cells = [...layout.kind.keys()].sort((a, b) => a - b)
  const inRun = { east: new Set<SiteCell>(), south: new Set<SiteCell>() }
  for (const cell of cells) {
    for (const side of ['east', 'south'] as const) {
      if (inRun[side].has(cell) || !layout.joins.get(cell)?.has(side)) continue
      let end = cell
      for (let n = neighbour(end, side); n !== null && layout.joins.get(end)?.has(side); n = neighbour(end, side)) {
        inRun[side].add(end)
        end = n
      }
      strip(`pave:${side}:${cell}`, cell, end, side === 'east')
    }
  }
  for (const cell of cells) {
    const k = layout.kind.get(cell)!
    if (k === 'square') {
      out.push(entity(`pave:square:${cell}`, 'ground.path', v3((cellX(cell) + 0.5) * m, 0, (cellY(cell) + 0.5) * m), { length: m, scale: m / size('ground.path') }))
    } else if ((layout.joins.get(cell)?.size ?? 0) === 0) {
      const w = widthOf(k)
      out.push(entity(`pave:alone:${cell}`, assetOf(k), v3((cellX(cell) + 0.5) * m, 0, (cellY(cell) + 0.5) * m), { length: w, scale: w / size(assetOf(k)) }))
    }
  }
  return out
}

/** Things that grow on a kind of ground, by weight. */
const UNDERSTOREY: readonly AssetName[] = ['plant.heliconia', 'plant.rosette', 'plant.rosette']
const CANOPY: readonly AssetName[] = ['plant.sea-almond', 'plant.areca']

function pick<T>(rng: Rng, items: readonly T[]): T {
  return items[Math.floor(rng.next() * items.length)]!
}

/** A spot in the cell at least `margin` (share of the cell) from its edges. */
function spotIn(rng: Rng, cell: SiteCell, m: number, margin = 0.08): { x: number; z: number } {
  return { x: (cellX(cell) + margin + (1 - 2 * margin) * rng.next()) * m, z: (cellY(cell) + margin + (1 - 2 * margin) * rng.next()) * m }
}

/** True when (x, z) lies on the paving of `cell` or within `clear` metres of it. */
function onPaving(layout: PavedLayout, cell: SiteCell, x: number, z: number, m: number, clear: number): boolean {
  const k = layout.kind.get(cell)
  if (!k) return false
  if (k === 'square') return true
  const half = widthOf(k) / 2 + clear
  const cx = (cellX(cell) + 0.5) * m
  const cz = (cellY(cell) + 0.5) * m
  const dx = x - cx
  const dz = z - cz
  if (Math.abs(dx) <= half && Math.abs(dz) <= half) return true
  const joins = layout.joins.get(cell)!
  return (joins.has('north') && dz < 0 && Math.abs(dx) <= half) || (joins.has('south') && dz > 0 && Math.abs(dx) <= half)
    || (joins.has('west') && dx < 0 && Math.abs(dz) <= half) || (joins.has('east') && dx > 0 && Math.abs(dz) <= half)
}

const PEN_KINDS: ReadonlySet<CellKind> = new Set(['heldPen', 'emptyPen', 'gate'])

/**
 * Round nineteen (the red ribbed slab across the bottom of the frame after a pull, rounds seventeen and eighteen): a
 * job's lever stands in a corner of a walk cell, beyond the guest rail, and the rail is drawing only (no collider), so
 * a player pulling it from the walk stood inside the rail, its top lit red by the lever's lantern under the eye. No
 * rail is drawn where any point of its run from `a` to `b` is within the lever's reach (PLAYER.relayReachMetres of
 * the box's faces, as the rules measure it): the lever stands in an opening of the rail.
 */
function inLeversWay(level: BreachLevel, a: { x: number; z: number }, b: { x: number; z: number }): boolean {
  const steps = Math.max(1, Math.ceil(exact.hypot2(b.x - a.x, b.z - a.z) / DRESSING.railLeverStep))
  return level.relays.some((r) =>
    Array.from({ length: steps + 1 }, (_, k) => k / steps).some((t) => relayBoxGap(r, { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }) <= PLAYER.relayReachMetres),
  )
}

/**
 * Everything the level is dressed with: paving strips, rails, verges, forest, meadow and pen
 * planting, river banks. The breach's own pieces (pens' fences, buildings, stations) are drawn by
 * `breachScenery`; this adds what makes the ground read as the park.
 */
export function dressLevel(level: BreachLevel, park: ParkState): EntityView[] {
  const m = level.cellWorldMetres
  const layout = pavedLayout(level, park)
  const out: EntityView[] = pavingStrips(layout, m)
  const rail = assetSpec('fence.light').size
  const trunks = new Map<SiteCell, { x: number; z: number }[]>()
  for (const c of level.geometry.colliders) {
    if (c.shape.kind !== 'circle' || !c.id.startsWith('trunk:')) continue
    const cell = cellAt(Math.floor(c.shape.center.x / m), Math.floor(c.shape.center.z / m))
    if (cell !== null) trunks.set(cell, [...(trunks.get(cell) ?? []), c.shape.center])
  }
  const water = (cell: SiteCell | null) => cell !== null && park.terrain[cell] === 'water'
  const danger = new Set(level.territories.flatMap((t) => t.cells))
  const plant = (key: string, asset: AssetName, x: number, z: number, rng: Rng, [lo, hi]: readonly [number, number]) =>
    out.push(entity(key, asset, v3(x, 0, z), { facing: rng.next() * 2 * Math.PI, scale: lo + (hi - lo) * rng.next() }))

  level.grid.forEach((kind, i) => {
    const cell = i as SiteCell
    const rng = createRng(level.seed).fork(`dress:${cell}`)
    const cx = (cellX(cell) + 0.5) * m
    const cz = (cellY(cell) + 0.5) * m
    const paved = layout.kind.get(cell)

    if (paved === 'walk' || paved === 'road') {
      const half = widthOf(paved) / 2
      const joins = layout.joins.get(cell)!
      for (const side of SIDES) {
        if (joins.has(side)) continue
        const [sx, sz] = STEP[side]
        const across = neighbour(cell, side)
        const faces = across !== null && (PEN_KINDS.has(level.grid[across]!) || water(across))
        const alongX = sz !== 0
        const facing = alongX ? (sz > 0 ? 0 : Math.PI) : sx > 0 ? Math.PI / 2 : -Math.PI / 2
        if (paved === 'walk' && faces) {
          // The guest rail: across the end of the paving on this side, and along the arms beside it.
          const off = half + DRESSING.railBeyondEdge
          const [ex, ez] = [cx + sx * off, cz + sz * off]
          if (!inLeversWay(level, { x: ex - sz * off, z: ez - sx * off }, { x: ex + sz * off, z: ez + sx * off })) out.push(entity(`rail:${cell}:${side}`, 'fence.light', v3(cx + sx * off, 0, cz + sz * off), { facing, length: 2 * off, scale: 1 }))
          continue
        }
        // A planted verge: a few low plants beyond the edge, never on the paving.
        const count = paved === 'walk' ? DRESSING.vergePlants : 1
        for (let k = 0; k < count; k++) {
          const along = (rng.next() - 0.5) * (2 * half + 2)
          const out_ = half + DRESSING.vergeBeyondEdge + rng.next() * DRESSING.vergeDepth
          const x = cx + (alongX ? along : sx * out_)
          const z = cz + (alongX ? sz * out_ : along)
          plant(`verge:${cell}:${side}:${k}`, pick(rng, UNDERSTOREY), x, z, rng, DRESSING.vergeScale)
        }
        if (paved === 'walk') {
          for (let k = 0; k < DRESSING.vergePalms; k++) {
            const along = (rng.next() - 0.5) * m * 0.6
            const out_ = half + DRESSING.vergeBeyondEdge + DRESSING.vergeDepth
            plant(`palm:${cell}:${side}:${k}`, 'plant.areca', cx + (alongX ? along : sx * out_), cz + (alongX ? sz * out_ : along), rng, DRESSING.palmScale)
          }
        }
      }
      // Along each arm the rail runs on both sides when the cell faces a pen or the river beyond it.
      for (const side of joins) {
        for (const flank of [perpendicular(side), opposite(perpendicular(side))] as const) {
          const across = neighbour(cell, flank)
          const faces = across !== null && (PEN_KINDS.has(level.grid[across]!) || water(across))
          if (paved !== 'walk' || !faces || joins.has(flank)) continue
          const [fx, fz] = STEP[flank]
          const [ax, az] = STEP[side]
          const off = half + DRESSING.railBeyondEdge
          const runFrom = off
          const runTo = m / 2
          const mid = (runFrom + runTo) / 2
          const [lx, lz] = [cx + fx * off, cz + fz * off]
          if (inLeversWay(level, { x: lx + ax * runFrom, z: lz + az * runFrom }, { x: lx + ax * runTo, z: lz + az * runTo })) continue
          out.push(entity(`rail:${cell}:${side}:${flank}`, 'fence.light', v3(cx + ax * mid + fx * off, 0, cz + az * mid + fz * off), {
            facing: fz !== 0 ? (fz > 0 ? 0 : Math.PI) : fx > 0 ? Math.PI / 2 : -Math.PI / 2,
            length: runTo - runFrom,
          }))
        }
      }
      // Beyond the verges the rest of a paved cell is meadow: a few rosettes in its corners.
      for (let k = 0; k < DRESSING.meadowPlants; k++) {
        const p = spotIn(rng, cell, m)
        if (!onPaving(layout, cell, p.x, p.z, m, DRESSING.vergeBeyondEdge + DRESSING.vergeDepth)) plant(`corner:${cell}:${k}`, 'plant.rosette', p.x, p.z, rng, DRESSING.rosetteScale)
      }
      return
    }
    if (paved === 'square') return

    if (kind === 'forest') {
      out.push(entity(`tile:${cell}`, 'ground.forest', v3(cx, 0, cz), { length: m, scale: m / assetSpec('ground.forest').size[2] }))
      ;(trunks.get(cell) ?? []).forEach((p, k) => plant(`tree:${cell}:${k}`, pick(rng, CANOPY), p.x, p.z, rng, DRESSING.treeScale))
      for (let k = 0; k < DRESSING.forestUnderstorey; k++) {
        const p = spotIn(rng, cell, m, 0.02)
        plant(`under:${cell}:${k}`, pick(rng, UNDERSTOREY), p.x, p.z, rng, DRESSING.understoreyScale)
      }
      return
    }
    if (water(cell)) {
      // The look's water draws its banks from which neighbours are water too: north 1, east 2, south 4, west 8 (src/lookspage/world/README.md).
      const joined = SIDES.reduce((mask, side, bit) => (water(neighbour(cell, side)) ? mask | (1 << bit) : mask), 0)
      out.push(entity(`tile:${cell}`, 'ground.water', v3(cx, 0, cz), { length: m, scale: m / assetSpec('ground.water').size[2], variant: joined }))
      for (const side of SIDES) {
        const n = neighbour(cell, side)
        if (n === null || water(n)) continue
        const [sx, sz] = STEP[side]
        // Reeds and rosettes on the bank where the river meets dry ground.
        if (layout.kind.has(n)) continue
        for (let k = 0; k < DRESSING.bankPlants; k++) {
          const along = (rng.next() - 0.5) * m
          const x = cx + (sx !== 0 ? sx * (m / 2 + 1 + rng.next() * 2) : along)
          const z = cz + (sz !== 0 ? sz * (m / 2 + 1 + rng.next() * 2) : along)
          plant(`bank:${cell}:${side}:${k}`, pick(rng, UNDERSTOREY), x, z, rng, DRESSING.vergeScale)
        }
      }
      return
    }
    if (PEN_KINDS.has(kind)) {
      if (rng.next() < DRESSING.penTreeChance) {
        const p = spotIn(rng, cell, m, 0.25)
        plant(`pen:${cell}:tree`, pick(rng, CANOPY), p.x, p.z, rng, DRESSING.treeScale)
      }
      for (let k = 0; k < DRESSING.penPlants; k++) {
        const p = spotIn(rng, cell, m, 0.1)
        plant(`pen:${cell}:${k}`, pick(rng, UNDERSTOREY), p.x, p.z, rng, DRESSING.understoreyScale)
      }
      return
    }
    if (kind === 'open' && danger.has(cell) && rng.next() < DRESSING.wreckageChance) {
      // Where a loose large animal hunts (r70) the park is torn up: something it threw lies here.
      const p = spotIn(rng, cell, m, 0.15)
      out.push(entity(`wreck:${cell}`, rng.next() < 0.6 ? 'prop.debris' : 'prop.crate', v3(p.x, 0, p.z), { facing: rng.next() * 2 * Math.PI }))
    }
    if (kind === 'open') {
      for (let k = 0; k < DRESSING.meadowPlants; k++) {
        const p = spotIn(rng, cell, m)
        plant(`meadow:${cell}:${k}`, 'plant.rosette', p.x, p.z, rng, DRESSING.rosetteScale)
      }
      if (rng.next() < DRESSING.meadowClumpChance) {
        const p = spotIn(rng, cell, m, 0.2)
        plant(`clump:${cell}`, rng.next() < 0.3 ? 'plant.areca' : 'plant.heliconia', p.x, p.z, rng, DRESSING.understoreyScale)
      }
    }
  })
  // R212 (ruling S): a palm on the verge or in the meadow has a trunk that stops a walk, so none stands on a job's pad
  // (RELAY_PAD.clearMetres round its box, which nothing that blocks may enter); 134 did on the 63 way parks.
  const onPad = (e: EntityView): boolean =>
    NIGHT_BODIES.on && e.asset === 'plant.areca' && (e.key.startsWith('palm:') || e.key.startsWith('clump:')) &&
    level.relays.some((r) => exact.hypot2(r.box.x - e.at.x, r.box.z - e.at.z) < RELAY_PAD.clearMetres + NIGHT_BODIES.palm * e.scale)
  return out.filter((e) => (e.asset !== 'fence.light' || (e.length ?? 0) > rail[0] / 4) && !onPad(e))
}

/**
 * R102 (docs/art/looks/brochure.md "Night light R102"): the battery-lit banners. The public walk is
 * surveyed every DRESSING.banner.sample metres along each straight run, both ways; wherever no
 * pool (`pools`, or a banner already placed) lies within half the gap along the walk and within
 * `lateral` of its line, a dead post goes up as far ahead as still closes the gap, `offset` metres off the
 * centreline, alternating sides. Every turn, junction and tunnel mouth gets one within `turn` metres
 * first. Dressing only: no collider, relay or map; the night (src/game/scene/night.ts) lights each.
 * Returns the posts and how many surveyed points found no free verge for one.
 */
export function bannerPosts(level: BreachLevel, park: ParkState, pools: readonly { x: number; z: number }[], keepOut: (p: { readonly x: number; readonly z: number }) => boolean = () => false): { posts: EntityView[]; blocked: number } {
  const B = DRESSING.banner
  const m = level.cellWorldMetres
  const layout = pavedLayout(level, park)
  const lit = [...pools]
  const posts: EntityView[] = []
  let blocked = 0
  // Round nine (look, 2026-12-18): and the service road from the bunker's door to the walk, where every
  // night's first minute is walked (compact's first 30 s and exposed's whole first leg ran dark on it).
  const fromDoor = doorRoad(level, layout)
  const onWay = (c: SiteCell | null): c is SiteCell => c !== null && (layout.kind.get(c) === 'walk' || fromDoor.has(c))
  const walk = [...layout.kind.keys()].filter((c) => onWay(c) && level.grid[c] !== 'glass').sort((a, b) => a - b)
  const centre = (c: SiteCell) => ({ x: (cellX(c) + 0.5) * m, z: (cellY(c) + 0.5) * m })
  const paved = (x: number, z: number) => {
    const c = cellAt(Math.floor(x / m), Math.floor(z / m))
    return c === null || onPaving(layout, c, x, z, m, DRESSING.railBeyondEdge)
  }
  // Look round twenty-five (DRESSING.banner.clearOfSight): the sights from the night's start outside the door to each job's
  // light, as far along as they pass under a post's top.
  // From the door to where the map lies, and between: you take it somewhere on the way.
  const [door, map] = [level.opening.door, openingPoint(level, OPENING_PLAN.map)]
  const starts = [0, 0.25, 0.5, 0.75, 1].map((k) => ({ x: door.x + (map.x - door.x) * k, z: door.z + (map.z - door.z) * k }))
  const top = assetSpec('prop.lamp').size[1]
  const under = Math.max(0, Math.min(1, (top - PLAYER.eyeHeight) / (JOB_LIGHT.height - PLAYER.eyeHeight)))
  const sights = doorRelaysOf(level).flatMap((id) => level.relays.filter((r) => r.id === id).map((r) => r.box))
  const inSight = (x: number, z: number) =>
    starts.some((from) => sights.some((to) => {
      const [dx, dz] = [to.x - from.x, to.z - from.z]
      const L2 = dx * dx + dz * dz
      const t = L2 === 0 ? 0 : Math.max(0, Math.min(under, ((x - from.x) * dx + (z - from.z) * dz) / L2))
      return exact.hypot2(from.x + t * dx - x, from.z + t * dz - z) < B.clearOfSight
    }))
  /** Puts a post at (x, z) facing (tx, tz) on the walk, unless it would stand on paving, on the cell's walk lamp, before a gate or station, or in a job light's sight from the door. */
  const post = (cell: SiteCell, x: number, z: number, tx: number, tz: number): boolean => {
    // Map night round four (R208): nor where the caller keeps posts out (in front of the town gate's names).
    if (inSight(x, z) || keepOut({ x, z })) return false
    // R212 (ruling S): a post has a body, so none stands on a job's pad (RELAY_PAD.clearMetres round its box).
    if (NIGHT_BODIES.on && level.relays.some((r) => exact.hypot2(r.box.x - x, r.box.z - z) < RELAY_PAD.clearMetres + NIGHT_BODIES.post)) return false
    const lamp = lampSpot(layout, cell, m)
    // Nor within `offset` of a post already up (the road's run and the walk's crossing it put two a metre apart).
    if (paved(x, z) || exact.hypot2(x - lamp.x, z - lamp.z) < B.clearOfLamp || pools.some((p) => exact.hypot2(x - p.x, z - p.z) < B.clearOfPool) || posts.some((e) => exact.hypot2(x - e.at.x, z - e.at.z) < B.offset)) return false
    posts.push(entity(`banner:${posts.length}`, 'prop.lamp', v3(x, 0, z), { clip: 'dead', facing: exact.atan2(tx - x, tz - z) }))
    lit.push({ x, z })
    return true
  }
  /** A post abeam (x, z) on a walk running (dx, dz): this side or that, alternating. */
  const abeam = (cell: SiteCell, x: number, z: number, dx: number, dz: number): boolean =>
    (posts.length % 2 ? [-1, 1] : [1, -1]).some((s) => post(cell, x - s * dz * B.offset, z + s * dx * B.offset, x, z))

  for (const cell of walk) {
    const joins = layout.joins.get(cell)!
    const straight = joins.size === 2 && SIDES.some((s) => joins.has(s) && joins.has(opposite(s)))
    const mouth = SIDES.some((s) => { const n = neighbour(cell, s); return n !== null && level.grid[n] === 'glass' })
    if (straight && !mouth) continue
    const c = centre(cell)
    if (lit.some((p) => exact.hypot2(p.x - c.x, p.z - c.z) <= B.turn)) continue
    const [dx, dz] = STEP[SIDES.find((s) => joins.has(s)) ?? 'north']
    // Abeam the centre, else on a corner between the arms (a crossing has no verge abeam).
    const corners = [[1, 1], [1, -1], [-1, -1], [-1, 1]] as const
    if (!abeam(cell, c.x, c.z, dx, dz) && !corners.some(([a, b]) => post(cell, c.x + a * B.offset, c.z + b * B.offset, c.x, c.z))) blocked++
  }

  // Each straight run of walk, west to east and north to south, from its first cell's centre to its last's.
  for (const dir of ['east', 'south'] as const) {
    const [dx, dz] = STEP[dir]
    // A run of the public walk (glass too: a run may start in a tunnel), and its spur half way into a
    // station's or building's square or a service road at either end.
    const onWalk = onWay
    for (const start of layout.kind.keys()) {
      if (!onWalk(start) || onWalk(neighbour(start, opposite(dir)))) continue
      const run = [start]
      for (let next = neighbour(start, dir); onWalk(next); next = neighbour(next, dir)) run.push(next)
      const from = layout.joins.get(start)!.has(opposite(dir)) ? -m / 2 : 0
      const to = (run.length - 1) * m + (layout.joins.get(run[run.length - 1]!)!.has(dir) ? m / 2 : 0)
      if (to - from < B.sample) continue
      const o = centre(start)
      const cellOf = (t: number) => run[Math.min(run.length - 1, Math.max(0, Math.round(t / m)))]!
      for (let t = from; t <= to; t += B.sample) {
        if (level.grid[cellOf(t)] === 'glass') continue
        const x = o.x + dx * t
        const z = o.z + dz * t
        const near = lit.some((p) => Math.abs((p.x - x) * dx + (p.z - z) * dz) <= B.gap / 2 && Math.abs((p.x - x) * dz - (p.z - z) * dx) <= B.lateral)
        if (near) continue
        // As far ahead as still closes the gap behind, on walk (not in a tunnel), else here.
        const ahead = Math.min(t + B.gap / 2, to)
        const at = (u: number) => level.grid[cellOf(u)] !== 'glass' && abeam(cellOf(u), o.x + dx * u, o.z + dz * u, dx, dz)
        if (!at(ahead) && !at(t)) blocked++
      }
    }
  }
  return { posts, blocked }
}

/**
 * The bunker's service road to the walk: the fewest road cells from the door (`level.door`, or the road
 * beside it) to a road cell that joins the walk. Empty when the door opens onto the walk.
 */
function doorRoad(level: BreachLevel, layout: PavedLayout): ReadonlySet<SiteCell> {
  const road = (c: SiteCell | null): c is SiteCell => c !== null && layout.kind.get(c) === 'road'
  const starts = road(level.door) ? [level.door] : SIDES.map((s) => neighbour(level.door, s)).filter(road)
  const from = new Map<SiteCell, SiteCell | null>(starts.map((c) => [c, null]))
  for (let i = 0, queue = [...starts]; i < queue.length; i++) {
    const c = queue[i]!
    if (SIDES.some((s) => { const n = neighbour(c, s); return n !== null && layout.kind.get(n) === 'walk' })) {
      const way = new Set<SiteCell>()
      for (let at: SiteCell | null = c; at !== null; at = from.get(at) ?? null) way.add(at)
      return way
    }
    for (const side of SIDES) {
      const n = neighbour(c, side)
      if (road(n) && !from.has(n)) {
        from.set(n, c)
        queue.push(n)
      }
    }
  }
  return new Set()
}
