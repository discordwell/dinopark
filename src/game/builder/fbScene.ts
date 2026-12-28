/**
 * The builder of 04 (front and back) as the plan draws it: one front-and-back park (src/core/frontback)
 * laid as entities for the top-down scene. Each pen its fence with two gates, the front's numbered gate
 * with the gate sign over it and the viewing deck outside it, the back's keeper gate; the pale guest path
 * and the brown keeper lane where they lay themselves; the visitor center, the lab and the keeper yards.
 * Drawn only: every rule is the core's.
 */
import type { AssetName } from '../../contract/asset-names.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { PenId, SiteCell } from '../../contract/ids.ts'
import type { FenceTier, SpeciesId } from '../../contract/park.ts'
import type { Disc, EntityView, ExhibitRecord, GroundOutline, MeadowView, PenPlan, Vec3, WalkRun } from '../../contract/view.ts'
import { lanePieces, penEnds as artEnds, yardPieces } from '../../assets/looks/brochure/front-back.ts'
import { brokenSign, gateSign, type Stars } from '../../assets/looks/brochure/signs.ts'
import { steppeFence, steppeHerd, steppePieces } from '../../assets/looks/brochure/mammoth.ts'
import { brokenRun, memorialPieces } from '../../assets/looks/brochure/morning.ts'
import { towerVariant } from '../../assets/looks/brochure/tower.ts'
import { salePieces } from '../../assets/looks/brochure/parcels.ts'
import { siteGateZ } from '../../assets/looks/brochure/arrival.ts'
import { BUILDING_SIDE, FB_SPECIES, type BuildingKind, type FenceKind, type Tag } from '../../core/data/frontBack.ts'
import { CELL_WORLD_METRES } from '../../core/data/scale.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { drawnScale, lookOf } from '../../core/data/genes.ts'
import { SPECIES } from '../../core/data/species.ts'
import { FB_VIEW } from '../../core/data/fbLook.ts'
import { HERD_NAME } from '../../core/view/fbWords.ts'
import { forestTrees } from '../../core/view/parkPlan.ts'
import { reading } from '../../core/frontback/hand.ts'
import { emptyPens, signHangs, withEmpty } from '../../core/frontback/left.ts'
import { H, W, KIND, TURNS, cellOf, plotOnOffer, occupiedRoom, doorOf, endsOf, isLane, isPath, maxXOf, penEnds, sideOf, squareCells, xOf, yOf, type FbBuilding, type FbGround, type FbPark, type FbPen, type FbPiece, type FbPlot, type Turn } from '../../core/frontback/park.ts'
import { createRng } from '../../core/rng.ts'
import { mendTurns, type Lack } from '../../core/frontback/rules.ts'
import { checkpointOf } from '../../core/frontback/checkpoint.ts'
import { fenceVariant } from '../../assets/looks/brochure/pen-look.ts'
import { TOWER_WEARS, WORN, pavingCode } from '../../core/data/corners.ts'
import { cornerPlant } from '../../core/view/cornerView.ts'
import { cornersOf, pavingAt, wearsAt, type Corners } from '../../core/frontback/corners.ts'
import { gardenPiece } from '../../assets/looks/brochure/garden/index.ts'
import { SCENERY, SPOT, takesCorner } from '../../core/data/scenery.ts'
import { treesStanding } from '../../core/frontback/hides.ts'
import { stationsIn } from '../../core/frontback/rides.ts'
import { across, cellOfSpot, kindOn, spotsOf, statueOf, sxOf, syOf } from '../../core/frontback/pieces.ts'
import { rideRoomOf } from './rideRoom.ts'
import { clearOf } from './walkLife.ts'

const M = CELL_WORLD_METRES

const v3 = (x: number, y: number, z: number): Vec3 => ({ x, y, z })
function entity(key: string, asset: AssetName, at: Vec3, extra: Partial<EntityView> = {}): EntityView {
  return { key, asset, at, facing: 0, clip: null, clipTime: 0, scale: 1, length: null, tint: 'none', ...extra }
}
const centre = (c: number): { x: number; z: number } => ({ x: (xOf(c) + 0.5) * M, z: (yOf(c) + 0.5) * M })

/** Tiles sit just above one another so they never fight for depth. */
const LAYER = { terrain: 0.01, pen: 0.02, path: 0.04 } as const

const FENCE_ASSET: Readonly<Record<FenceKind, AssetName>> = { wire: 'fence.wire', electric: 'fence.electric', moat: 'fence.heavy' }
export const FENCE_TIER: Readonly<Record<FenceKind, FenceTier>> = { wire: 1, electric: 2, moat: 3 }

const BUILDING_ASSET: Readonly<Record<BuildingKind, AssetName>> = {
  visitorCenter: 'building.visitor-center',
  lab: 'building.lab',
  yard: 'building.yard',
  station: 'station.security',
  control: 'building.bunker',
  shelter: 'building.strongpoint',
}

/** art/back's turns: 0 north, 1 east, 2 south, 3 west. */
const turnIndex = (t: Turn): 0 | 1 | 2 | 3 => TURNS.indexOf(t) as 0 | 1 | 2 | 3

/** The pen's number as its gate prints it, 1 to 99. */
export const fbPenNumber = (id: number): number => (id % 99) + 1

/** A thing standing on `cells` cells across, drawn to fill PLAN_LOOK.buildingFill of them from above. */
function fill(asset: AssetName, cells: number): number {
  const [w, , d] = assetSpec(asset).size
  return Math.max(1, (cells * M * PLAN_LOOK.buildingFill) / Math.max(w, d))
}

// ---------------------------------------------------------------- the pen and its two ends

/** A pen's square in world metres. */
export const penSquare = (p: Pick<FbPen, 'corner' | 'species'>): { x: number; z: number; span: number } => ({
  x: xOf(p.corner) * M,
  z: yOf(p.corner) * M,
  span: sideOf(p) * M,
})

/**
 * art/back's two gates for a pen, moved onto the cells the rules lay its path and lane to. The core
 * takes the lower middle of a four-cell side and the art the higher (asks/core.md 08:25Z): until they
 * agree the art's pieces and ports are moved one cell toward the low corner.
 */
export function fbPenEnds(p: Pick<FbPen, 'id' | 'corner' | 'species' | 'turn'>, open = false) {
  const t = turnIndex(p.turn)
  const sq = penSquare(p)
  const ends = artEnds({ ...sq, species: p.species, pen: p.id }, t, 'builder', open)
  const rules = endsOf(p.corner, sideOf(p), p.turn)
  const want = centre(rules.front)
  const dx = want.x - ends.front.cell.x, dz = want.z - ends.front.cell.z
  if (dx === 0 && dz === 0) return ends
  const move = <T extends { x: number; z: number }>(q: T): T => ({ ...q, x: q.x + dx, z: q.z + dz })
  const port = (q: typeof ends.front) => ({ gate: move(q.gate), cell: move(q.cell), bit: q.bit })
  return {
    front: port(ends.front),
    back: port(ends.back),
    pieces: ends.pieces.map((e) => ({ ...e, at: { ...e.at, x: e.at.x + dx, z: e.at.z + dz } })),
  }
}

/**
 * The gate sign (art/signs' `prop.sign.gate`) over a pen's front gate: its picture, name and stars, and
 * the pennant for the one thing the core says it lacks, or none when it lacks nothing (round thirteen:
 * a Seed pen hung the bowl with nothing asked of it, and a stranger read the crossed eye as "unfed").
 * A pen broken in the night hangs art's broken board (`brokenSign`): tipped, every socket empty, and the
 * need that keeps it from mending, or none when it mends at the day's end (04 8.5).
 */
/** Where a pen's board hangs, metres of its ground. */
export const boardHangs = (p: Pick<FbPen, 'id' | 'corner' | 'species' | 'turn'>): { readonly x: number; readonly z: number } => fbPenEnds(p).pieces.find((e) => e.asset === 'gate.pen')!.at
export function gateSignEntity(p: Pick<FbPen, 'id' | 'corner' | 'species' | 'turn' | 'name' | 'look' | 'genes' | 'killed'>, stars: Stars, lack: Lack, broken = false): EntityView {
  const gate = fbPenEnds(p).pieces.find((e) => e.asset === 'gate.pen')!
  const variant = broken ? brokenSign(p.species, p.name, lack) : gateSign(p.species, p.name, stars, lack !== null, p.look?.sign)
  return entity(`pen:${p.id}:sign`, 'prop.sign.gate', v3(gate.at.x, gate.at.y + FB_VIEW.signLift, gate.at.z), { facing: gate.facing, clip: 'idle', variant, ...(p.genes || p.killed ? { traits: { ...lookOf(p.species, p.genes), ...(p.killed ? { killed: p.killed.people } : {}) } } : {}) })
}

/**
 * A staked part of the Ice Age project: art's survey plot (`prop.plot`) on its square's middle. A part of
 * three cells takes art/morning's day variant for its place in the project (13 + 10 per part: the first
 * the mammoth prospect, the rest one survey), so seven stakes read as one project; other sides their own.
 */
export function plotEntity(p: Pick<FbPlot, 'id' | 'corner' | 'side' | 'part'>): EntityView {
  const variant = p.side === 3 ? FB_VIEW.plotFirstVariant + FB_VIEW.plotVariantStep * p.part : p.side
  // A live instance, as the scene banner: a still clone would lose the hook that grows its board with the view.
  return entity(`plot:${p.id}`, 'prop.plot', v3((xOf(p.corner) + p.side / 2) * M, 0, (yOf(p.corner) + p.side / 2) * M), { clip: 'idle', variant })
}

/** R148: a pen's platform as a themed tower (the core's TowerReading): its mark, tier, and whether it shares its bonus. */
export interface TowerLook {
  /** The mark its pack shares; null when no pack is in its view (it is drawn with its own animal's first mark, earning less). */
  readonly tag: Tag | null
  readonly tier: 3 | 5
  readonly shared: boolean
}

/** art/zoo's tower variant for a pen's tower: its mark, its tier, the coin and falling arrow where it earns less. */
export function towerLook(species: SpeciesId, t: TowerLook): number {
  const mark = t.tag ?? FB_SPECIES[species].tags[0]!
  return towerVariant(mark, t.tier, t.shared || t.tag === null)
}

/**
 * A pen as the plan lays one: its paddock ground, fences in bays along each side by its fence kind,
 * and at the middle of the front and back sides art/back's gates in place of one bay each, the viewing
 * deck outside the front; the animal at its middle.
 */
export function penEntities(p: Pick<FbPen, 'id' | 'corner' | 'species' | 'turn' | 'fence' | 'look' | 'genes'>, tint: EntityView['tint'] = 'none', broken = false, mending = false, tower: TowerLook | null = null): EntityView[] {
  const side = sideOf(p)
  const { x: x0, z: z0, span } = penSquare(p)
  const fence = FENCE_ASSET[p.fence]
  const bay = assetSpec(fence).size[0]
  const baysPerCell = Math.round(M / bay)
  const out: EntityView[] = []
  const gd = assetSpec('ground.pen').size[2]
  out.push(entity(`pen:${p.id}:ground`, 'ground.pen', v3(x0 + span / 2, LAYER.pen, z0 + span / 2), { length: span, scale: span / gd, tint, variant: fbPenNumber(p.id) }))
  const ends = fbPenEnds(p)
  const front = p.turn, back = TURNS[(turnIndex(p.turn) + 2) % 4]!
  // Which cell along a side the gate faces, counted from the low corner: the rules' middle (endsOf), the higher of an even side's two.
  const along = side >> 1
  const LAY: Readonly<Record<Turn, { facing: number; start: readonly [number, number]; dir: readonly [number, number] }>> = {
    north: { facing: Math.PI, start: [x0, z0], dir: [1, 0] },
    south: { facing: 0, start: [x0, z0 + span], dir: [1, 0] },
    west: { facing: -Math.PI / 2, start: [x0, z0], dir: [0, 1] },
    east: { facing: Math.PI / 2, start: [x0 + span, z0], dir: [0, 1] },
  }
  for (const name of TURNS) {
    const lay = LAY[name]
    const at = (metres: number) => v3(lay.start[0] + lay.dir[0] * metres, 0, lay.start[1] + lay.dir[1] * metres)
    const run = (key: string, a: number, b: number) => {
      if (b - a < bay / 2) return
      // The instanced bays are laid again when their keys change, so a look is in the key.
      out.push(entity(`pen:${p.id}:fence:${name}${key}${p.look?.fence ? `:look${p.look.fence}` : ''}`, fence, at((a + b) / 2), { facing: lay.facing, length: b - a, tint, ...(p.look?.fence && p.fence !== 'moat' ? { variant: fenceVariant(p.look.fence) } : {}) }))
    }
    if (name !== front && name !== back) {
      run('', 0, span)
      // Broken in the night: art/morning2's tear across three bays of one gateless side (the east side of a pen
      // facing north or south, else the south), the plan's camera side, with its tracks, until the pen mends:
      // red crossed boards while it waits, the crew's gold hammer once it is seen and kept (it mends today).
      if (broken && name === ((front === 'north' || front === 'south') ? 'east' : 'south')) out.push(...brokenRun(out.pop()!, mending))
      continue
    }
    const gateBay = along * baysPerCell + Math.floor(baysPerCell / 2)
    run(':a', 0, gateBay * bay)
    run(':b', (gateBay + 1) * bay, span)
  }
  for (const piece of ends.pieces) {
    // art/zoo: an upgraded platform is replaced by the tower, keeping its key, place, scale and yaw; its clip makes it
    // a live instance, so spaceSigns can turn its roof badge to the camera.
    if (piece.asset === 'platform.viewing' && tower) {
      out.push({ ...piece, asset: 'platform.tower', tint, variant: towerLook(p.species, tower) + TOWER_WEARS * wearsAt(p, 'roof'), clip: 'idle', clipTime: 0 })
      continue
    }
    if (piece.asset === 'platform.viewing' && p.look?.walk) {
      out.push({ ...piece, tint, variant: wearsAt(p, 'roof') })
      continue
    }
    // art/signs: on the plan the front gate is the bare lintel; the gate sign stands over it.
    const variant = piece.asset === 'gate.pen' ? FB_VIEW.bareLintel + fbPenNumber(p.id) : piece.variant
    out.push({ ...piece, tint, variant })
  }
  out.push(entity(`pen:${p.id}:animal`, SPECIES[p.species].asset, v3(x0 + span / 2, 0, z0 + span / 2), { clip: 'idle', tint, ...(p.genes ? { traits: lookOf(p.species, p.genes), scale: drawnScale(p.genes) } : {}) }))
  return out
}

/**
 * Core round nine's open ground (FbPark.grounds; only the test parks have one): drawn as a pen's parts on
 * any shape (coordinator 02:26Z), its paddock tile on each cell, the fence of its kind on every edge between
 * a cell of its own and one not, a pen's gate in that edge's middle bay where its front (a cell outside
 * it, on the path) meets it, and its head of animals spread over it. Broken in the night: art/morning2's
 * tear on its first south edge (an east one is three bays, short of the tear's east cut), as a broken pen's.
 */
export function groundEntities(g: Pick<FbGround, 'id' | 'species' | 'head' | 'cells' | 'fence' | 'front'>, broken = false, mending = false): EntityView[] {
  const own = new Set(g.cells)
  const fence = FENCE_ASSET[g.fence]
  const bay = assetSpec(fence).size[0]
  const gd = assetSpec('ground.pen').size[2]
  const out: EntityView[] = []
  // Each side of a cell: its neighbour, the edge's middle and facing (penEntities' LAY).
  const SIDES = [
    { name: 'north', d: -W, mid: (x: number, z: number) => v3(x + M / 2, 0, z), facing: Math.PI, dir: [1, 0] },
    { name: 'south', d: W, mid: (x: number, z: number) => v3(x + M / 2, 0, z + M), facing: 0, dir: [1, 0] },
    { name: 'west', d: -1, mid: (x: number, z: number) => v3(x, 0, z + M / 2), facing: -Math.PI / 2, dir: [0, 1] },
    { name: 'east', d: 1, mid: (x: number, z: number) => v3(x + M, 0, z + M / 2), facing: Math.PI / 2, dir: [0, 1] },
  ] as const
  const gateCell = [g.front - W, g.front + W, g.front - 1, g.front + 1].find((c) => own.has(c) && Math.abs(xOf(c) - xOf(g.front)) <= 1) ?? -1
  let torn = !broken
  for (const c of g.cells) {
    const x = xOf(c) * M, z = yOf(c) * M
    out.push(entity(`ground:${g.id}:tile:${c}`, 'ground.pen', v3(x + M / 2, LAYER.pen, z + M / 2), { length: M, scale: M / gd, variant: fbPenNumber(g.id) }))
    for (const s of SIDES) {
      const n = c + s.d
      if (own.has(n) && Math.abs(xOf(n) - xOf(c)) <= 1) continue
      const mid = s.mid(x, z)
      const key = `ground:${g.id}:fence:${c}:${s.name}`
      if (c === gateCell && n === g.front) {
        // A pen's gate in the middle bay, the fence's bays either side of it.
        const off = (k: number) => v3(mid.x + s.dir[0] * k, 0, mid.z + s.dir[1] * k)
        out.push(entity(`${key}:a`, fence, off(-bay), { facing: s.facing, length: (M - bay) / 2 }))
        out.push(entity(`ground:${g.id}:gate`, 'gate.pen', mid, { facing: s.facing, clip: 'closed', variant: FB_VIEW.bareLintel + fbPenNumber(g.id) }))
        out.push(entity(`${key}:b`, fence, off(bay), { facing: s.facing, length: (M - bay) / 2 }))
        continue
      }
      const run = entity(key, fence, mid, { facing: s.facing, length: M })
      if (!torn && s.name === 'south') {
        out.push(...brokenRun(run, mending))
        torn = true
        continue
      }
      out.push(run)
    }
  }
  // Its head spread over its cells, each in its own cell where it can be, placed by the ground's id alone.
  const rng = createRng(g.id * 7919 + 17)
  for (let i = 0; i < g.head; i++) {
    const c = g.cells[Math.floor((i * g.cells.length) / Math.max(1, g.head))]!
    const at = v3((xOf(c) + 0.25 + rng.next() * 0.5) * M, 0, (yOf(c) + 0.25 + rng.next() * 0.5) * M)
    out.push(entity(`ground:${g.id}:animal:${i}`, SPECIES[g.species].asset, at, { clip: 'idle', facing: rng.next() * Math.PI * 2, scale: FB_VIEW.groundAnimalScale }))
  }
  return out
}

/**
 * The mammoths landed (R138; art/mammoth 82180577, brochure.md "The mammoths land"): the staked parts'
 * survey plots give way to art's steppe, one patch a part, its wire fence on the parts' outer edges with
 * an opening at each of the herd's two gates, a pen's gate at the front and the keeper gate at the back,
 * the gate sign with the mammoth's portrait, and the herd in its arrival pose, one animal a part.
 */
export function herdEntities(park: FbPark, stars: Stars, lack: Lack): EntityView[] {
  const herd = park.herd
  if (!herd) return []
  const plots = park.plots.map((p) => ({ x: (xOf(p.corner) + p.side / 2) * M, z: (yOf(p.corner) + p.side / 2) * M }))
  const own = new Set(herd.cells)
  // A gate: the middle of the edge between its outside cell and the herd's cell beside it, facing out (+Z), as steppeFence turns its rails.
  const gateOf = (outside: number) => {
    const inside = [outside - W, outside + 1, outside + W, outside - 1].find((c) => own.has(c) && Math.abs(xOf(c) - xOf(outside)) <= 1)
    if (inside === undefined) return null
    const a = centre(inside), b = centre(outside)
    const turn = b.z < a.z ? 0 : b.x > a.x ? 1 : b.z > a.z ? 2 : 3
    return { at: { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }, facing: ((2 - turn) * Math.PI) / 2, turn }
  }
  const front = herd.front >= 0 ? gateOf(herd.front) : null
  const back = herd.back >= 0 ? gateOf(herd.back) : null
  const gates = [front, back].filter((g): g is NonNullable<typeof g> => g !== null)
  const out: EntityView[] = [...steppePieces(plots, herd.id), ...steppeFence(plots, herd.id, FB_VIEW.herdHalfHeight, gates.map((g) => g.at))]
  if (front) {
    out.push(entity(`pen:${herd.id}:gate`, 'gate.pen', v3(front.at.x, 0, front.at.z), { facing: front.facing, clip: 'closed', variant: FB_VIEW.bareLintel + fbPenNumber(herd.id) }))
    out.push(entity(`pen:${herd.id}:sign`, 'prop.sign.gate', v3(front.at.x, FB_VIEW.signLift, front.at.z), { facing: front.facing, clip: 'idle', variant: gateSign('mammoth', HERD_NAME, stars, lack !== null) }))
  }
  // art: the keeper gate's variant 1 for a south or west back, 0 otherwise.
  if (back) out.push(entity(`pen:${herd.id}:keeper`, 'gate.keeper', v3(back.at.x, 0, back.at.z), { facing: back.facing, clip: 'closed', variant: back.turn === 2 || back.turn === 3 ? 1 : 0 }))
  out.push(...steppeHerd(plots, herd.id, FB_VIEW.herdHalfHeight))
  return out
}

// ---------------------------------------------------------------- buildings

/** The middle of a building's 2 by 2 footprint, in world metres. */
const buildingMiddle = (b: Pick<FbBuilding, 'corner'>): { x: number; z: number } => ({ x: (xOf(b.corner) + BUILDING_SIDE / 2) * M, z: (yOf(b.corner) + BUILDING_SIDE / 2) * M })

/** The yard's door faces its turn; the kit's yard is one cell, drawn across the two-by-two footprint. */
function yardEntities(b: Pick<FbBuilding, 'id' | 'corner' | 'turn'>, tint: EntityView['tint']): EntityView[] {
  const mid = buildingMiddle(b)
  const k = BUILDING_SIDE
  return yardPieces(mid, turnIndex(b.turn), 'builder').pieces.map((e, i) => ({
    ...e,
    key: `yard:${b.id}:${i}`,
    at: { x: mid.x + (e.at.x - mid.x) * k, y: e.at.y * k, z: mid.z + (e.at.z - mid.z) * k },
    scale: e.scale * k,
    tint,
  }))
}

/** Facing that turns an asset's +Z front toward the side the door faces. */
const FACING: Readonly<Record<Turn, number>> = { south: 0, east: Math.PI / 2, north: Math.PI, west: -Math.PI / 2 }

export function buildingEntities(b: Pick<FbBuilding, 'id' | 'kind' | 'corner' | 'turn' | 'armoury'>, tint: EntityView['tint'] = 'none'): EntityView[] {
  if (b.kind === 'yard') return yardEntities(b, tint)
  const asset = BUILDING_ASSET[b.kind]
  const mid = buildingMiddle(b)
  const clip = b.kind === 'control' || b.kind === 'shelter' ? 'closed' : b.kind === 'station' ? 'staffed' : null
  const variant = b.kind === 'station' ? PLAN_LOOK.stationByDay + (b.armoury ? FB_VIEW.armouryVariant : 0) : undefined
  // The hall and the lab face south, to the way in, as the old plan drew them; the rest face their doors.
  const facing = b.kind === 'visitorCenter' || b.kind === 'lab' ? 0 : FACING[b.turn]
  // The hall and the lab keep the old plan's keys: the way in, its arrivals and the first frame find the hall by it (wayIn.ts).
  const key = b.kind === 'visitorCenter' || b.kind === 'lab' ? `building:${b.kind}` : `building:${b.id}`
  return [entity(key, asset, v3(mid.x, 0, mid.z), { clip, tint, facing, scale: fill(asset, BUILDING_SIDE), variant })]
}

/**
 * R179, 08 section 3.1 (round twenty-five, step 3): a control room's guard post at its tunnel's exit, where the map's
 * night stands its booth (core's checkpointOf), drawn with the room wherever the room is drawn: placed, held or ghosted.
 * It is no part a player buys: no price, no button, no tooltip; art's `station.checkpoint`, its open front along the
 * tunnel's way out.
 */
export function checkpointEntity(b: Pick<FbBuilding, 'id' | 'kind' | 'corner' | 'turn'>, tint: EntityView['tint'] = 'none'): EntityView | null {
  if (b.kind !== 'control') return null
  const post = checkpointOf(b)
  // An entity's facing turns its +Z front to (sin, cos); a yaw looks along (-sin, -cos): the front out is the yaw turned half round.
  return entity(`checkpoint:${b.id}`, 'station.checkpoint', v3(post.at.x, 0, post.at.z), { facing: post.outward + Math.PI, tint, variant: FB_VIEW.checkpointVariant })
}

/**
 * Round twenty-five (R179, 08 section 3.1): the containment barrier across the road out past the site's gate (wayIn's
 * arrival, on the hall's line), standing open by day: art's day proof puts the gate FB_VIEW.containmentOutMetres inboard
 * of it, its +Z face into the park. It holds its clip's first frame, so it is drawn with the moving things.
 */
export function containmentEntity(hall: EntityView): EntityView {
  return entity('containment', 'gate.containment', v3(hall.at.x, 0, H * M + siteGateZ + FB_VIEW.containmentOutMetres), { facing: Math.PI, clip: 'open' })
}

/** A building as placed, held or ghosted: itself, and a control room's guard post with it. */
export function builtEntities(b: Pick<FbBuilding, 'id' | 'kind' | 'corner' | 'turn' | 'armoury'>, tint: EntityView['tint'] = 'none'): EntityView[] {
  const post = checkpointEntity(b, tint)
  return post ? [...buildingEntities(b, tint), post] : buildingEntities(b, tint)
}

// ---------------------------------------------------------------- terrain and the two networks

const MASK = { north: 1, east: 2, south: 4, west: 8 } as const
const STEP: Readonly<Record<keyof typeof MASK, readonly [number, number]>> = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] }
const SIDES = ['north', 'east', 'south', 'west'] as const

function joinMask(c: number, joins: (n: number) => boolean): number {
  let mask = 0
  for (const side of SIDES) {
    const n = cellOf(xOf(c) + STEP[side][0], yOf(c) + STEP[side][1])
    if (n >= 0 && joins(n)) mask |= MASK[side]
  }
  return mask
}

/** The pen standing on each cell. */
function penOfCells(park: FbPark): Map<number, FbPen> {
  const out = new Map<number, FbPen>()
  for (const p of park.pens) for (const c of squareCells(p.corner, sideOf(p)) ?? []) out.set(c, p)
  return out
}

/** Path cells' tile masks: the sides that join more path, the visitor center, or (at a front) the pen's gate. */
export function pathMasks(park: FbPark): Map<number, number> {
  const vc = new Set(park.buildings.filter((b) => b.kind === 'visitorCenter').flatMap((b) => squareCells(b.corner, BUILDING_SIDE) ?? []))
  const fronts = new Map<number, number>()
  for (const p of park.pens) {
    const ends = fbPenEnds(p)
    const c = penEnds(p).front
    if (c >= 0) fronts.set(c, (fronts.get(c) ?? 0) | ends.front.bit)
  }
  // The paving runs on to the foot of a ride's stairs.
  for (const p of stationsIn(park)) fronts.set(p.door, (fronts.get(p.door) ?? 0) | MASK[across(p.turn)])
  const out = new Map<number, number>()
  for (let c = 0; c < park.kind.length; c++) {
    if (!isPath(park.kind[c]!)) continue
    out.set(c, joinMask(c, (n) => isPath(park.kind[n]!) || vc.has(n)) | (fronts.get(c) ?? 0))
  }
  return out
}

/** The ground the player's own scenery takes, as discs a spot across: what the look lays by itself steps aside for it. */
function laidGround(park: FbPark): Disc[] {
  return (park.decor ?? []).filter((p) => SCENERY[p.kind].place !== 'works').flatMap((p) => (spotsOf(p) ?? []).map((s) => ({ x: (sxOf(s) + 0.5) * SPOT.metres, z: (syOf(s) + 0.5) * SPOT.metres, r: SPOT.metres / 2 })))
}

/** The player's own scenery where it stands (R299), the pieces in `lifted` left out. */
export function gardenEntities(park: FbPark, lifted: ReadonlySet<number> = NONE_LIFTED): EntityView[] {
  const decor = park.decor?.filter((p) => !lifted.has(p.id))
  if (!decor?.length) return []
  const under = kindOn(decor), over = kindOn(decor, true), corners = cornersOf(park)
  return decor.map((p) => gardenPiece('garden', p, SCENERY[p.kind].place === 'works' ? over : under, statueOf(park, p), park.kind[cellOfSpot(p.spot)] === KIND.building, 'none', wornBy(p, corners)))
}
const NONE_LIFTED: ReadonlySet<number> = new Set()
/** What a lamp, a stall or a bench he laid by a walk wears: its corner's, unless he gave it a colour of his own; 0: its own. */
export function wornBy(p: Pick<FbPiece, 'kind' | 'spot' | 'ink'>, corners: Corners): number {
  if (!takesCorner(p)) return 0
  return wearsAt(corners.get(cellOfSpot(p.spot))?.pen, p.kind === 'lamp' ? 'lamps' : 'stall')
}

/** What the look plants along a straight run of path: a lamp, flowers at the paving's edge. */
function pathDressing(park: FbPark, masks: ReadonlyMap<number, number>, corners: Corners): EntityView[] {
  const out: EntityView[] = []
  const d = PLAN_LOOK.walkDressing
  for (const [cell, mask] of masks) {
    if (isLane(park.kind[cell]!)) continue
    const c = centre(cell)
    const alongX = mask === (MASK.east | MASK.west)
    const alongZ = mask === (MASK.north | MASK.south)
    if (!alongX && !alongZ) continue
    const rng = createRng(park.mapSeed).fork(`walk-dress:${cell}`)
    const side = (xOf(cell) + yOf(cell)) % 2 === 0 ? 1 : -1
    const [lx, lz] = alongX ? [0, side * d.lampOffset] : [side * d.lampOffset, 0]
    const lamp = wearsAt(corners.get(cell)?.pen, 'lamps'), planted = wearsAt(corners.get(cell)?.pen, 'paving')
    // The instanced posts are laid again when their keys change, so what one wears is in the key.
    out.push(entity(`walk:${cell}:lamp${lamp ? `:${lamp}` : ''}`, 'prop.lamp', v3(c.x + lx, 0, c.z + lz), { facing: alongX ? (side > 0 ? Math.PI : 0) : side > 0 ? -Math.PI / 2 : Math.PI / 2, ...(lamp ? { variant: WORN + lamp } : {}) }))
    for (const edge of [-1, 1]) {
      for (let k = 0; k < d.flowersPerEdge; k++) {
        const t = (k + 0.5) / d.flowersPerEdge - 0.5 + (rng.next() - 0.5) * 0.08
        const [fx, fz] = alongX ? [t * M, edge * d.flowerOffset] : [edge * d.flowerOffset, t * M]
        if (planted) out.push(...cornerPlant(`walk:${cell}:flower:${edge}:${k}`, planted, v3(c.x + fx, 0, c.z + fz), k + (edge > 0 ? 4 : 0), cell))
        else out.push(entity(`walk:${cell}:flower:${edge}:${k}`, 'plant.rosette', v3(c.x + fx, 0, c.z + fz), { facing: rng.next() * 2 * Math.PI, scale: d.flowerScale, variant: 1 + (k % 3) }))
      }
    }
  }
  return out
}

/** The ports art/back's lanes end at: each pen's keeper gate, each yard's gate, the lab's door. */
function lanePorts(park: FbPark): ReturnType<typeof fbPenEnds>['back'][] {
  const out: ReturnType<typeof fbPenEnds>['back'][] = park.pens.map((p) => fbPenEnds(p).back)
  for (const b of park.buildings) {
    if (b.kind === 'visitorCenter') continue
    const door = doorOf(b)
    if (door < 0) continue
    const cell = centre(door)
    const t = turnIndex(b.turn)
    // The bit from the door cell back toward the building, and the edge midpoint between them.
    const bit = 1 << ((t + 2) % 4)
    const back = [[0, 1], [-1, 0], [0, -1], [1, 0]][t]!
    out.push({ cell, bit, gate: { x: cell.x + (back[0]! * M) / 2, z: cell.z + (back[1]! * M) / 2 } })
  }
  return out
}

/**
 * Everything standing in the park as the plan draws it, keyed stably. `stars` gives each pen's gate
 * sign its stars (the core's reading); `skip` leaves one pen or building out (the one lifted in the hand).
 */
export function fbEntities(park: FbPark, skip = -1, laneShown: (cell: number) => boolean = () => true): EntityView[] {
  const left = emptyPens(park)
  if (left.length) {
    // A pen nobody lives in stands as it stood, its board without a star and its floor bare (R331, R391); one whose animal lives elsewhere now without its board (D341).
    const bare = new Map<string, EntityView | null>(left.flatMap((g) => [[`pen:${g.id}:animal`, null], [`pen:${g.id}:sign`, signHangs(g) ? gateSignEntity(g.empty.pen, 0, null) : null]] as const))
    return fbEntities(withEmpty(park), skip, laneShown).flatMap((e) => { const as = bare.get(e.key); return as === undefined ? [e] : as ? [as] : [] })
  }
  const out: EntityView[] = []
  const width = W * M, height = H * M
  out.push(entity('ground', 'ground.park', v3(width / 2, 0, height / 2), { length: width, scale: height / assetSpec('ground.park').size[2] }))
  const pens = penOfCells(park)
  const of = { water: (c: number) => park.terrain[c] === 'water', ridge: (c: number) => park.terrain[c] === 'ridge' }
  // art/mammoth: the landed herd's steppe clears terrain and trees on exactly its cells.
  const steppe = new Set(park.herd?.cells ?? [])
  // R148: the plot for sale is art/zoo's hay field with its SALE board. Its water, ridges and woods stay drawn on
  // it: what is bought is what was seen.
  const sale = plotOnOffer(park)
  if (sale) out.push(...salePieces(sale.x, 0, sale.columns, H, 'sale'))
  park.terrain.forEach((t, c) => {
    if (t === 'open' || steppe.has(c)) return
    const w = centre(c)
    if (t === 'water' || t === 'ridge') {
      out.push(entity(`terrain:${c}`, t === 'water' ? 'ground.water' : 'ground.ridge', v3(w.x, LAYER.terrain, w.z), { variant: joinMask(c, of[t]) }))
      return
    }
    const pen = pens.get(c)
    if (!pen) out.push(entity(`terrain:${c}`, 'ground.forest', v3(w.x, LAYER.terrain, w.z)))
    const trees = forestTrees(park.mapSeed, c as SiteCell, 'none', pen ? PLAN_LOOK.treesPerPenForestCell : PLAN_LOOK.treesPerForestCell)
    const stand = park.decor?.length && !pen ? new Set(treesStanding(park, c).map((t) => `${t.x},${t.z}`)) : null
    out.push(...(pen ? trees.filter((e) => e.at.z - yOf(pen.corner) * M > sideOf(pen) * M * PLAN_LOOK.pondReach) : stand ? trees.filter((e) => stand.has(`${e.at.x},${e.at.z}`)) : trees))
  })

  const read = new Map(reading(park).pens.map((r) => [r.pen.id, r]))
  const towers = new Map(reading(park).towers.map((t) => [t.pen, t]))
  for (const p of park.pens) {
    if (p.id === skip) continue
    const r = read.get(p.id)!
    out.push(...penEntities(p, 'none', r.broken, r.seen && r.kept, towers.get(p.id) ?? null))
    out.push(gateSignEntity(p, r.stars, r.lack, r.broken))
  }
  if (park.herd) {
    const h = reading(park).herd!
    out.push(...herdEntities(park, h.stars, h.lack))
  } else for (const plot of park.plots) out.push(plotEntity(plot))
  const broken = new Set(park.broken)
  const turns = park.grounds.length && park.broken.length ? mendTurns(park) : []
  for (const g of park.grounds) out.push(...groundEntities(g, broken.has(g.id), turns.some((t) => t.pen === g.id && t.days === 1)))

  const masks = pathMasks(park), corners = cornersOf(park)
  for (const [c, mask] of masks) {
    const w = centre(c), paving = pavingAt(park, corners, c)
    out.push(entity(`walk:${c}`, 'ground.path', v3(w.x, LAYER.path, w.z), { variant: paving ? mask + pavingCode(paving) : mask }))
  }
  const own = laidGround(park)
  out.push(...(own.length ? clearOf(pathDressing(park, masks, corners), own) : pathDressing(park, masks, corners)))
  out.push(...gardenEntities(park))

  const lane: { x: number; z: number }[] = [], walks: { x: number; z: number }[] = []
  for (let c = 0; c < park.kind.length; c++) {
    if (isLane(park.kind[c]!) && laneShown(c)) lane.push(centre(c))
    if (isPath(park.kind[c]!)) walks.push(centre(c))
  }
  out.push(...lanePieces(lane, lanePorts(park), walks, 'builder'))

  for (const b of park.buildings) {
    if (b.id === skip) continue
    const drawn = buildingEntities(b)
    out.push(...drawn)
    const post = checkpointEntity(b)
    if (post) out.push(post)
    // The lost are named at the building they waited in (04 8.5): art/morning's wreath, one a name, by its door;
    const names = park.fallen.filter((f) => f.building === b.id).map((f) => f.name)
    // art/morning2: the wreaths and one flag at half mast over the building.
    if (names.length && drawn.length === 1) out.push(...memorialPieces(drawn[0]!, names))
  }
  const hall = out.find((e) => e.key === 'building:visitorCenter')
  if (hall) out.push(containmentEntity(hall))
  return out
}

// ---------------------------------------------------------------- what the scene needs beside the entities

/** Each pen as the scene's amble and the exhibits read it. */
export function fbPenPlans(of: FbPark): PenPlan[] {
  // A pen nobody lives in has its floor, its trees and its water yet: they are drawn from here.
  const park = withEmpty(of)
  const r = new Map(reading(park).pens.map((x) => [x.pen.id, x]))
  return park.pens.map((p) => ({
    pen: p.id as PenId,
    species: p.species,
    ...penSquare(p),
    ...(p.look ? { look: p.look } : {}),
    tier: FENCE_TIER[p.fence],
    hungry: r.get(p.id)?.lack === 'bowl',
    watched: false,
    defectFound: false,
    unseen: !(r.get(p.id)?.seen ?? false),
    animal: `pen:${p.id}:animal`,
    feeding: null,
    weekChance: 0,
    breakoutCostM: 0,
  }))
}

export const fbExhibits = (park: FbPark): ExhibitRecord[] => park.pens.map((p) => ({ pen: p.id as PenId, species: p.species as SpeciesId, ...penSquare(p), ...(p.look ? { look: p.look } : {}), feeding: null }))

/**
 * Each lane cell's steps from where its lane begins (a yard's or the lab's door), -1 off the lane: the
 * order the screen lays the lab's lanes in when Series A opens (round thirteen: stranger G saw "a track
 * I did not build" appear whole, and nothing said what it was).
 */
export function laneDepths(park: FbPark): Int16Array {
  const out = new Int16Array(park.laneParent.length).fill(-1)
  const depth = (c: number): number => {
    if (out[c]! >= 0) return out[c]!
    const p = park.laneParent[c]!
    const d = p < 0 ? 0 : depth(p) + 1
    out[c] = d
    return d
  }
  for (let c = 0; c < park.laneParent.length; c++) if (park.laneParent[c] !== -2) depth(c)
  return out
}

/** Cells something stands on or is laid on. */
function builtCells(park: FbPark): Set<number> {
  const out = new Set<number>()
  for (let c = 0; c < park.kind.length; c++) if (park.kind[c] !== KIND.free) out.add(c)
  for (const p of park.pens) {
    const { front, back } = penEnds(p)
    for (const c of [front, back]) if (c >= 0) out.add(c)
  }
  return out
}

/** The path as runs of cell centres for art's walk helpers: the tree of laid cells from the visitor center's door, a new run at each fork. */
export function pathRuns(park: FbPark): WalkRun[] {
  const children = new Map<number, number[]>()
  const roots: number[] = []
  for (let c = 0; c < park.pathParent.length; c++) {
    const p = park.pathParent[c]!
    if (p === -2) continue
    if (p === -1) roots.push(c)
    else children.set(p, [...(children.get(p) ?? []), c])
  }
  const top = LAYER.path + assetSpec('ground.path').size[1]
  const runs: number[][] = []
  const follow = (from: number[]): void => {
    let run = from
    for (;;) {
      const last = run[run.length - 1]!
      const next = children.get(last) ?? []
      if (next.length === 0) break
      for (const other of next.slice(1)) follow([last, other])
      run.push(next[0]!)
    }
    if (run.length > 1) runs.push(run)
  }
  for (const r of roots) follow([r])
  return runs.map((r) => ({ key: `${r[0]}-${r[1]}`, points: r.map((c) => ({ ...centre(c), y: top })) }))
}

/** R148: a cell of the plot on offer, under art/zoo's hay field (no meadow there until it is bought). */
export function forSale(park: Pick<FbPark, 'round' | 'bought'>, c: number): boolean {
  const sale = plotOnOffer(park)
  return sale !== null && xOf(c) >= sale.x && xOf(c) < sale.x + sale.columns
}

/** What the stands, parasols and flags along the walks wear, by the square each stands on. */
function wearsOnWalks(park: FbPark): Pick<MeadowView, 'wears'> {
  const wears = new Map([...cornersOf(park)].flatMap(([c, { pen }]) => { const w = wearsAt(pen, 'stall'); return w ? [[c, w] as const] : [] }))
  return wears.size ? { wears } : {}
}

const meadows = new WeakMap<FbPark, MeadowView>()
export function fbMeadow(park: FbPark): MeadowView {
  const known = meadows.get(park)
  if (known) return known
  const taken = builtCells(park)
  const out: MeadowView = {
    seed: park.mapSeed,
    clear: park.terrain.flatMap((t, i) => (t === 'open' && !taken.has(i) && !forSale(park, i) ? [i as SiteCell] : [])),
    walks: pathRuns(park),
    keepFree: [],
    ...(park.decor?.length ? { over: laidGround(park) } : {}),
    ...wearsOnWalks(park),
    ...((rides) => (rides ? { rides } : {}))(rideRoomOf(park)),
  }
  meadows.set(park, out)
  return out
}

/**
 * The ground the view opens on: everything built, with room round it, and the round's parcel of open
 * ground whole, as a convex outline. (Round twelve, the coordinator's hand play: the view opened closer
 * than one pen, so every spot in view said TAKEN until the wheel went out twice.)
 */
export function fbOpening(park: FbPark): GroundOutline {
  const room = park.pens.length === 0 ? PLAN_LOOK.openingRoomCells.beforePens : FB_VIEW.openingRoomCells
  const site = { x: W * M, z: H * M }
  const pts: { x: number; z: number }[] = []
  const maxX = maxXOf(park)
  for (let i = 0; i < park.terrain.length; i++) {
    if (park.terrain[i] !== 'open' || xOf(i) > maxX) continue
    for (const dx of [0, 1]) for (const dz of [0, 1]) pts.push({ x: (xOf(i) + dx) * M, z: (yOf(i) + dz) * M })
  }
  for (const c of builtCells(park)) {
    for (const dx of [-room, 1 + room]) for (const dz of [-room, 1 + room]) {
      pts.push({ x: Math.min(site.x, Math.max(0, (xOf(c) + dx) * M)), z: Math.min(site.z + M, Math.max(0, (yOf(c) + dz) * M)) })
    }
  }
  return hull(pts)
}

function hull(points: readonly { x: number; z: number }[]): GroundOutline {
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

/** The room the player sits in, the core's (`occupiedRoom`, the one the night's claw comes through), its middle in world metres with the glow's span. */
export function occupiedGlow(park: FbPark): { x: number; z: number; span: number; corner: number } {
  const b = occupiedRoom(park)
  return { ...buildingMiddle(b), span: FB_VIEW.glowCells * M, corner: b.corner }
}

export const cellCentre = centre

// ---------------------------------------------------------------- the day's guests

/** The path cells from the visitor center's door to `cell`, in walking order; empty when it is not on the path. */
export function pathTo(park: FbPark, cell: number): number[] {
  const out: number[] = []
  for (let c = cell, guard = 0; c >= 0 && park.pathParent[c] !== -2 && guard < park.pathParent.length; c = park.pathParent[c]!, guard++) out.push(c)
  return out.reverse()
}

/**
 * The guests a running day draws, `seconds` into it: each walks in from the visitor center's door
 * along the path to a pen's front and stops there, looking in. As many as the pen draws guests, by
 * FB_VIEW's share; a pen with no path to its front draws none (its sign says why).
 */
export function fbGuests(park: FbPark, seconds: number): { x: number; z: number; facing: number; variant: number; clip?: 'idle' }[] {
  const r = reading(park)
  const out: { x: number; z: number; facing: number; variant: number; clip?: 'idle' }[] = []
  let k = 0
  for (const p of r.pens) {
    if (!p.seen || p.guests <= 0) continue
    const { front } = penEnds(p.pen)
    const route = pathTo(park, front).map(centre)
    if (route.length === 0) continue
    const n = Math.min(Math.max(1, Math.round(p.guests * FB_VIEW.guestsDrawnPer)), FB_VIEW.guestsDrawnMax)
    const mid = { x: (xOf(p.pen.corner) + sideOf(p.pen) / 2) * M, z: (yOf(p.pen.corner) + sideOf(p.pen) / 2) * M }
    for (let i = 0; i < n && out.length < FB_VIEW.guestsDrawnMax; i++, k++) {
      const rng = createRng(park.mapSeed).fork(`guest:${p.pen.id}:${i}`)
      const start = rng.next() * FB_VIEW.daySeconds * 0.5
      const side = (rng.next() - 0.5) * M * 0.45
      let walked = Math.max(0, (seconds - start) * FB_VIEW.guestSpeed)
      if (seconds < start) continue
      let at = route[0]!, facing = 0, arrived = true
      for (let j = 1; j < route.length; j++) {
        const a = route[j - 1]!, b = route[j]!
        const len = Math.hypot(b.x - a.x, b.z - a.z)
        facing = Math.atan2(b.x - a.x, b.z - a.z)
        if (walked < len) {
          at = { x: a.x + ((b.x - a.x) * walked) / len, z: a.z + ((b.z - a.z) * walked) / len }
          arrived = false
          break
        }
        walked -= len
        at = b
      }
      const across = { x: Math.cos(facing) * side, z: -Math.sin(facing) * side }
      if (arrived) facing = Math.atan2(mid.x - at.x, mid.z - at.z)
      out.push({ x: at.x + across.x, z: at.z + across.z, facing, variant: k % 12, ...(arrived ? { clip: 'idle' as const } : {}) })
    }
  }
  return out
}
