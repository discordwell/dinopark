/**
 * What lies between the things the player built: the open squares, the walks as lines, and what the day sets along them (its lamps, benches, beds, stands and flags). The day draws
 * these (game/builder/fbScene.ts), and the night stands them at the same places (`laidByDay`, land/lay.ts).
 */
import type { SiteCell } from '../../contract/ids.ts'
import type { DayHouse, LaidByDay } from '../../contract/park.ts'
import type { Disc, MeadowView, WalkRun } from '../../contract/view.ts'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import { FOLK_WANTS } from '../data/folk.ts'
import { SCENERY, SPOT, type SceneryKind } from '../data/scenery.ts'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { PLAN_LOOK } from '../data/planLook.ts'
import { hypot2 } from '../geom/exactMath.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { walkLife, walkRadius } from '../view/walkLife.ts'
import { BUILDING_SIDE } from '../data/frontBack.ts'
import { growthOf } from './growth.ts'
import { treesStanding } from './hides.ts'
import { H, KIND, W, cellOf, doorOf, isLane, isPath, penEnds, plotOnOffer, squareCells, xOf, yOf, type FbBuilding, type FbPark, type FbPiece, type Turn } from './park.ts'
import { JOIN, across, middleOf, spotsOf, sxOf, syOf } from './pieces.ts'
import { stationsIn } from './rides.ts'
import { penDoors, tunnelSquares } from './staffWay.ts'

const STEP: Readonly<Record<keyof typeof JOIN, readonly [number, number]>> = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] }
const SIDES = Object.keys(JOIN) as (keyof typeof JOIN)[]
/** Which of the four squares beside one it goes on in, as bits (`JOIN`). */
export function joinMask(c: number, joins: (n: number) => boolean): number {
  let mask = 0
  for (const side of SIDES) {
    const [dx, dy] = STEP[side], n = cellOf(xOf(c) + dx, yOf(c) + dy)
    if (n >= 0 && joins(n)) mask |= JOIN[side]
  }
  return mask
}

/** Each square of the guests' walk and where its paving goes on: to its neighbours, the visitor center, a pen's front and the foot of a ride's stairs. */
export function pathMasks(park: FbPark): Map<number, number> {
  const vc = new Set(park.buildings.filter((b) => b.kind === 'visitorCenter').flatMap((b) => squareCells(b.corner, BUILDING_SIDE) ?? []))
  const fronts = new Map<number, number>(), onto = (c: number, bit: number): void => { if (c >= 0) fronts.set(c, (fronts.get(c) ?? 0) | bit) }
  for (const p of park.pens) onto(penEnds(p).front, JOIN[across(p.turn)])
  for (const p of stationsIn(park)) onto(p.door, JOIN[across(p.turn)])
  const out = new Map<number, number>()
  for (let c = 0; c < park.kind.length; c++) if (isPath(park.kind[c]!)) out.set(c, joinMask(c, (n) => isPath(park.kind[n]!) || vc.has(n)) | (fronts.get(c) ?? 0))
  return out
}

/**
 * A square on which the guests go over a staff path by a bridge: one answer for the day's picture (game/builder/walkBridge.ts), the night's ground (land/place/cuts.ts) and the hand that lays a path (pulledWay.ts). "Bridge over a staff
 * path: $1.0M" was said, and a flat walk lay across the brown road, which ended before it and began again behind it (player c, 2026-12-30). Its sides as bits (`JOIN`).
 */
export interface Bridge {
  /** Where the guests go on; and where of those they stay up, for the next square is a bridge as well: elsewhere they come down to the ground at its edge. */
  readonly walk: number
  readonly on: number
  /** Where the staff path goes on, under it. */
  readonly lane: number
}
/** The squares of walk something stands on: a pen's platform, the foot of a ride's stairs, a door's step. */
const standsOnWalk = (park: FbPark): ReadonlySet<number> => new Set([...park.pens.map((p) => penEnds(p).front), ...park.grounds.map((g) => g.front), ...stationsIn(park).map((p) => p.door), ...park.buildings.map(doorOf)])
/**
 * Whether a bridge has room on a square: nothing stands there already, it is not in the river, and no tunnel is under it, for by night the road goes down there.
 */
export function bridgeRoom(park: FbPark): (c: number) => boolean {
  const stood = standsOnWalk(park)
  return (c) => !stood.has(c) && park.terrain[c] !== 'water' && park.terrain[c] !== 'ridge' && (park.below?.[c] ?? -2) === -2
}
/** Where a staff path goes on from a square: to the squares of it beside, and in at a pen's gate. */
export function laneMask(park: FbPark, c: number): number {
  return park.pens.reduce((mask, p) => (!p.tunnel && penEnds(p).back === c ? mask | JOIN[p.turn] : mask), joinMask(c, (n) => isLane(park.kind[n]!)))
}
const bridged = new WeakMap<FbPark, ReadonlyMap<number, Bridge>>()
/** The bridges of a park by their squares. Where the one of the two only ends on the other there is none; nor beside a square of both that has none, where both go on to it: there one walks on the ground, as ever. */
export function bridgesOf(park: FbPark): ReadonlyMap<number, Bridge> {
  let out = bridged.get(park)
  if (!out) bridged.set(park, (out = readBridges(park)))
  return out
}
function readBridges(park: FbPark): ReadonlyMap<number, Bridge> {
  const both = Array.from(park.kind.keys()).filter((c) => park.kind[c] === KIND.under), out = new Map<number, Bridge>()
  if (!both.length) return out
  const masks = pathMasks(park), room = bridgeRoom(park)
  const free = new Map(both.filter(room).map((c) => [c, { walk: masks.get(c)!, lane: laneMask(park, c) }]))
  for (const [c, { walk, lane }] of free) if (sidesOf(walk) < 2 || sidesOf(lane) < 2) free.delete(c)
  for (let left = -1; left !== free.size;) {
    left = free.size
    for (const [c, { walk, lane }] of free) if ((walk & lane & ~joinMask(c, (n) => free.has(n))) !== 0) free.delete(c)
  }
  for (const [c, of] of free) out.set(c, { ...of, on: of.walk & joinMask(c, (n) => free.has(n)) })
  return out
}
/** The squares of his walk that lie on boards over water, as by night: where they go on, and where of those to more of the kind. Before a pen's platform or a ride's stairs it is paved. */
export function boardwalks(park: FbPark): ReadonlyMap<number, Pick<Bridge, 'walk' | 'on'>> {
  const wet = Array.from(park.kind.keys()).filter((c) => park.terrain[c] === 'water' && park.kind[c] === KIND.path)
  if (!wet.length) return new Map()
  const masks = pathMasks(park), stood = standsOnWalk(park), laid = new Set(wet.filter((c) => !stood.has(c)))
  return new Map([...laid].map((c) => [c, { walk: masks.get(c)!, on: joinMask(c, (n) => laid.has(n)) }]))
}
/** On how many sides. */
export const sidesOf = (mask: number): number => [1, 2, 4, 8].filter((bit) => (mask & bit) !== 0).length

/** Whether a piece of the walk runs straight, and which way; null for a bend, a fork or an end. */
export const straight = (mask: number): 'x' | 'z' | null => (mask === (JOIN.east | JOIN.west) ? 'x' : mask === (JOIN.north | JOIN.south) ? 'z' : null)

/** The lamp beside every straight square of the guests' walk, on one hand and then the other. */
export function walkLampsOf(masks: ReadonlyMap<number, number>, park: Pick<FbPark, 'kind' | 'terrain'>): readonly { readonly cell: number; readonly at: Vec2; readonly facing: number }[] {
  const by = PLAN_LOOK.walkDressing.lampOffset
  return [...masks].flatMap(([cell, mask]) => {
    const runs = straight(mask)
    if (runs === null || isLane(park.kind[cell]!) || park.terrain[cell] === 'water') return []
    const side = (xOf(cell) + yOf(cell)) % 2 === 0 ? 1 : -1, x = (xOf(cell) + 0.5) * M, z = (yOf(cell) + 0.5) * M
    return [runs === 'x' ? { cell, at: { x, z: z + side * by }, facing: side > 0 ? Math.PI : 0 } : { cell, at: { x: x + side * by, z }, facing: side > 0 ? -Math.PI / 2 : Math.PI / 2 }]
  })
}

/** Every square something of his stands on or runs over, and the two before a pen's gates. */
export function builtCells(park: FbPark): Set<number> {
  const out = new Set<number>()
  for (let c = 0; c < park.kind.length; c++) if (park.kind[c] !== KIND.free) out.add(c)
  for (const p of park.pens) {
    const { front, back } = penEnds(p)
    for (const c of [front, back]) if (c >= 0) out.add(c)
  }
  return out
}

/** The ground his own scenery takes up, spot by spot (R299): what the day sets by itself keeps off it. */
export const laidGround = (park: Pick<FbPark, 'decor'>): Disc[] =>
  (park.decor ?? []).filter((p) => SCENERY[p.kind].place !== 'works').flatMap((p) => [...(spotsOf(p) ?? []).map((s) => ({ x: (sxOf(s) + 0.5) * SPOT.metres, z: (syOf(s) + 0.5) * SPOT.metres, r: SPOT.metres / 2 })), ...(SEEN.has(p.kind) ? before(p) : [])])
/** What is built for one with something of his own to do is seen whole from where the player looks, the south-east: a lamp and its banner had stood before a telescope, a swing and a kite meadow (looked at, 2026-12-28). Metres on from its middle, over half its side, and how wide; on each of three lines, as broad as it is. */
const BEFORE = { on: [3, 9], r: 3.5 } as const
function before(p: FbPiece): Disc[] {
  const m = middleOf(p), half = (Math.max(...SCENERY[p.kind].spots) * SPOT.metres) / 2, k = Math.SQRT1_2
  return BEFORE.on.flatMap((on) => [-half, 0, half].map((side) => ({ x: m.x + (half + on + side) * k, z: m.z + (half + on - side) * k, r: BEFORE.r })))
}
const SEEN: ReadonlySet<SceneryKind> = new Set(Object.values(FOLK_WANTS))

/** R148: a square of the plot on offer, under art/zoo's hay field (no meadow there until it is bought). */
export function forSale(park: Pick<FbPark, 'round' | 'bought'>, c: number): boolean {
  const sale = plotOnOffer(park)
  return sale !== null && xOf(c) >= sale.x && xOf(c) < sale.x + sale.columns
}

/** The path as runs of square centres for the walk's helpers: the tree of laid squares from the visitor center's door, a new run at each fork. */
export function pathRuns(park: FbPark): WalkRun[] {
  const children = new Map<number, number[]>()
  const roots: number[] = []
  for (let c = 0; c < park.pathParent.length; c++) {
    const p = park.pathParent[c]!
    if (p === -2) continue
    if (p === -1) roots.push(c)
    else children.set(p, [...(children.get(p) ?? []), c])
  }
  const top = PATH_LAYER + assetSpec('ground.path').size[1]
  const runs: number[][] = []
  const follow = (from: number[]): void => {
    const run = from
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
  return runs.map((r) => ({ key: `${r[0]}-${r[1]}`, points: r.map((c) => ({ x: (xOf(c) + 0.5) * M, z: (yOf(c) + 0.5) * M, y: top })) }))
}
/** How far over the ground the walk's tiles lie, so that they never fight for depth. */
export const PATH_LAYER = 0.04

/** The open meadow the day's flowers grow on, and the walks across it. `also`: squares taken by what is not the site's (the riders' trail). */
export function meadowIn(park: FbPark, also: readonly number[] = []): MeadowView {
  // Where a clump stands no flowers do: the plan is no fuller for it.
  const taken = new Set([...builtCells(park), ...growthOf(park, also).map((g) => g.cell)])
  return {
    seed: park.mapSeed,
    clear: park.terrain.flatMap((t, i) => (t === 'open' && !taken.has(i) && !forSale(park, i) ? [i as SiteCell] : [])),
    walks: pathRuns(park),
    // Beside a bridge is the staff path, and beside boards the water: a kiosk stood in the lake (player c, 2026-12-30).
    keepFree: [...bridgesOf(park).keys(), ...boardwalks(park).keys()].map((c) => ({ x: (xOf(c) + 0.5) * M, z: (yOf(c) + 0.5) * M, r: M / 2 + 2 })),
    ...(park.decor?.length ? { over: laidGround(park) } : {}),
  }
}

/** The riders' line in the site's metres, its ends run up into the yard. */
export function rideLine(line: readonly number[], home: boolean): (readonly [number, number])[] {
  const at = line.map((c) => [(xOf(c) + 0.5) * M, (yOf(c) + 0.5) * M] as const), first = at[0]!, last = at[at.length - 1]!
  return [[first[0], first[1] - 20], ...at, ...(home ? [[last[0], last[1] - 20] as const] : [])]
}

/** What he laid and what the day set beside it, for the night to stand where the day has it. */
export const YAW: Readonly<Record<Turn, number>> = { south: 0, east: Math.PI / 2, north: Math.PI, west: -Math.PI / 2 }
/** A keepers' yard as it stands on its four squares. */
export const yardHouse = (b: Pick<FbBuilding, 'id' | 'corner' | 'turn'>): DayHouse => ({
  key: `yard:${b.id}`, what: 'yard', at: { x: (xOf(b.corner) + BUILDING_SIDE / 2) * M, z: (yOf(b.corner) + BUILDING_SIDE / 2) * M }, facing: YAW[b.turn], scale: BUILDING_SIDE, cells: (squareCells(b.corner, BUILDING_SIDE) ?? []) as SiteCell[],
})

/** Half the breadth of a walk's paving, and a trunk's room beside it. */
const PAVED = 4 + 0.6
/** Whether a place on a square of his walk is on its paving: the middle, and an arm on every side it goes on by. */
export function onPaving(c: number, joins: number, x: number, z: number): boolean {
  const dx = x - (xOf(c) + 0.5) * M, dz = z - (yOf(c) + 0.5) * M, on = (bit: number): boolean => (joins & bit) !== 0
  return (Math.abs(dx) < PAVED && (Math.abs(dz) < PAVED || on(dz < 0 ? JOIN.north : JOIN.south))) || (Math.abs(dz) < PAVED && on(dx < 0 ? JOIN.west : JOIN.east))
}

export function laidByDay(park: FbPark, ride: readonly number[] = [], houses: readonly DayHouse[] = park.buildings.filter((b) => b.kind === 'yard').map(yardHouse)): LaidByDay {
  const cells = (of: (k: number) => boolean): SiteCell[] => Array.from(park.kind, (k, c) => (of(k) ? c : -1)).filter((c) => c >= 0) as SiteCell[]
  const meadow = meadowIn(park, ride), own = meadow.over ?? [], masks = pathMasks(park), walk = cells(isPath)
  /** By the same reach the day has them step aside by (game/builder/walkLife.ts clearOf). */
  const offHis = (at: Vec2, asset: AssetName): boolean => own.every((d) => hypot2(d.x - at.x, d.z - at.z) >= d.r + walkRadius(asset))
  return {
    walk, joins: walk.map((c) => masks.get(c)!), lane: cells(isLane), doors: Array.from(park.laneParent, (p, c) => (p === -1 ? c : -1)).filter((c) => c >= 0) as SiteCell[],
    tunnels: tunnelSquares(park, new Set(ride)), penDoors: penDoors(park),
    ride: ride.length > 1 ? rideLine(ride, true).map(([x, z]) => ({ x, z })) : [], growth: growthOf(park, ride), houses,
    trees: [
      ...park.terrain.flatMap((t, c) => (t === 'forest' && park.kind[c] === KIND.free ? treesStanding(park, c).map(({ x, z }) => ({ x, z })) : [])),
      ...walk.flatMap((c) => (park.terrain[c] === 'forest' ? treesStanding(park, c).flatMap(({ x, z }) => (onPaving(c, masks.get(c)!, x, z) ? [] : [{ x, z, byWalk: true as const }])) : [])),
    ],
    lamps: walkLampsOf(masks, park).filter((l) => offHis(l.at, 'prop.lamp')),
    beside: walkLife({ width: W, height: H, cellWorldMetres: M }, meadow).night.map(({ key, asset, at, facing, variant }) => ({ key, asset, at: { x: at.x, z: at.z }, facing, variant: variant ?? 0 })).filter((e) => offHis(e.at, e.asset)),
  }
}
