/**
 * The keepers' ways as others ask about them: the horror level, which makes the way below of them (R460), and whoever draws them. There are two kinds, and a zone may have both. A tunnel lies
 * under the site and takes up none of it (park.ts `below`); a back area lies on the ground behind a pen, closed to guests (`kind`). How they are laid is ways.ts's, what they cost data/frontBack.ts's.
 *
 * Metres are the site's, 24 to a square, x to the east and z to the south.
 */
import type { PenId, SiteCell } from '../../contract/ids.ts'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { TUNNELS } from '../data/frontBack.ts'
import { SPOT } from '../data/scenery.ts'
import type { Overhead, PenDoor, TunnelSquare } from '../../contract/park.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { KIND, N, TURNS, cellOf, isLane, isPath, isSolid, keepersAt, penEnds, sideOf, squareCells, xOf, yOf, type FbPark, type FbPen, type StaffWay, type Turn } from './park.ts'
import { across, laidOn, spotAt } from './pieces.ts'
import { habitatPlan, landmarkAt, mirroredIn, type Point } from '../data/habitatPlan.ts'
import { hypot2, sin, square } from '../geom/exactMath.ts'
import { hash } from '../land/ground.ts'
import { growthOf } from './growth.ts'
import { glassCells } from './tunnel.ts'
import { isBelow, mouthsOf } from './ways.ts'

const BACK: readonly StaffWay[] = ['back'], EITHER: readonly StaffWay[] = ['back', 'tunnel']
/** The ways a player can have. */
export const waysOffered = (): readonly StaffWay[] => (TUNNELS.offered ? EITHER : BACK)

/** One square of a staff way. Where a tunnel goes under a back area the square is there twice, once for each. */
export interface StaffSquare {
  readonly cell: SiteCell
  readonly way: StaffWay
  /** The sides on which it goes on, as bits: 1 to the north, 2 to the east, 4 to the south, 8 to the west. */
  readonly joins: number
  /** A yard's or the laboratory's door opens on it: of a tunnel its mouth. */
  readonly door?: true
  /** Of a tunnel: nothing stands on it, and light can fall through a grating there. */
  readonly open?: true
}
/** Where a pen's keepers come to it. */
export interface KeepersDoor {
  readonly pen: PenId
  readonly way: StaffWay
  readonly lies: 'in the pen' | 'beside it'
  /** The side of the pen it is on. */
  readonly side: Turn
  readonly at: Vec2
  /** Where one stands who has just come through it. */
  readonly out: Vec2
  /** The square of its staff way it opens on; null where none was laid. */
  readonly on: SiteCell | null
}

/** One step to each side. */
export const TO: Readonly<Record<Turn, readonly [number, number]>> = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] }
/** Metres from a pen's fence in to the middle of the door a tunnel comes up at, and from a door to who has come out of it. */
export const DOOR_IN = 4.6, STEP_OUT = 4.6

const joinsOf = (c: number, on: (n: number) => boolean): number =>
  TURNS.reduce((mask, t, i) => { const n = cellOf(xOf(c) + TO[t][0], yOf(c) + TO[t][1]); return n >= 0 && on(n) ? mask | (1 << i) : mask }, 0)

/** The four spots in the middle of a square, where a grating would lie. */
const middleSpots = (c: number): number[] => { const x = xOf(c) * SPOT.aCell + 1, y = yOf(c) * SPOT.aCell + 1; return [spotAt(x, y), spotAt(x + 1, y), spotAt(x, y + 1), spotAt(x + 1, y + 1)] }
/**
 * Whether a square of tunnel lies open to the sky: no walk, house, pen, back area, ride's post nor anything of his garden stands on the middle of it. `under`: squares something goes over that
 * the site does not know of, as a riding loop on the island.
 */
export function openToSky(park: Pick<FbPark, 'below' | 'kind' | 'decor'>, cell: number, under?: ReadonlySet<number>): boolean {
  if (!isBelow(park, cell) || park.kind[cell] !== KIND.free || under?.has(cell)) return false
  if (!park.decor?.length) return true
  const laid = laidOn(park.decor)
  return !middleSpots(cell).some((s) => laid.has(s))
}

/** An iron grate over a tunnel, in the site's metres; `northSouth`: which way its long side lies, along the tunnel. */
export interface Grate { readonly cell: SiteCell; readonly x: number; readonly z: number; readonly northSouth: boolean }
/**
 * On open ground about one square in `every`, none on a stretch of fewer than `least`, and `apart` squares or more between two. In a pen one, and two where it is `large` squares across. Metres it lies
 * off the middle of its square at most, half of its longer side, and how far from a pen's door.
 */
const GRATE = { every: 5, least: 3, apart: 2, large: 5, off: 3.3, half: 2.7, door: 14 } as const
/** Hundredths of a pen's side about the middle of a stand of trees and about its rack that they take. */
const TAKEN = { trees: 11, rack: 8, stone: 7 } as const
/** Whether a grate at (x, z), metres from the pen's own corner, would lie clear of what the pen has: its water, its trees, its stone and its rack. */
function clearIn(p: FbPen, x: number, z: number): boolean {
  const id = Math.abs(p.id) % 252, plan = habitatPlan(p.species, id % 3), unit = (sideOf(p) * M) / 100, half = GRATE.half / unit, v = z / unit, u = mirroredIn(id) > 0 ? x / unit : 100 - x / unit
  const off = ([a, b]: Point, r: number, at = u): boolean => hypot2(at - a, v - b) > r + half
  if (!off(landmarkAt(unit), TAKEN.rack, x / unit) || !off(plan.stone, TAKEN.stone) || !off(plan.food, TAKEN.rack) || !plan.stands.every((s) => off(s, TAKEN.trees))) return false
  // As the bank is drawn, the shore with it.
  return plan.hollows.every(([cx, cz, w, d, bend, slope]) => {
    const pad = half + 4, t = Math.max(-1, Math.min(1, (u - cx) / w)), mid = cz + slope * t + bend * sin(t * 3.1), steep = (Math.abs(slope) + Math.abs(bend) * 3.1) / w
    return square((u - cx) / (1.075 * w + pad)) + square((v - mid) / (1.075 * d + pad * (1 + steep))) >= 1
  })
}
const grated = new WeakMap<FbPark, readonly Grate[]>()
/**
 * Where an iron grate lies over a tunnel, by day and by night (the owner, 2026-12-30: "maybe instead of a skylight it's a grate"): here and there on open ground, and in the pens, for those lie under the
 * sky as well and most tunnels run below them. None under a walk, a house, a ride or a bed of flowers. Where something is built it is gone, or lies at the next place that is free. Nobody pays for it and
 * it stops nothing. `under`: squares something goes over that the site does not know of, as a riding loop on the island.
 */
export function grates(park: FbPark, under?: ReadonlySet<number>): readonly Grate[] {
  let out = grated.get(park)
  if (!out) grated.set(park, (out = gratesOf(park)))
  return under?.size ? out.filter((g) => !under.has(g.cell)) : out
}
function gratesOf(park: FbPark): readonly Grate[] {
  const { below } = park, out: Grate[] = []
  if (!below) return out
  const roll = (c: number, k: number): number => hash(c + k * N, park.mapSeed), far = (a: number, b: number): number => Math.abs(xOf(a) - xOf(b)) + Math.abs(yOf(a) - yOf(b))
  const at = (c: number, off: number): Grate => { const northSouth = (joinsOf(c, (n) => isBelow(park, n)) & 5) !== 0; return { cell: c as SiteCell, x: (xOf(c) + 0.5) * M + (northSouth ? 0 : off), z: (yOf(c) + 0.5) * M + (northSouth ? off : 0), northSouth } }
  const grown = new Set(growthOf(park).map((g) => g.cell)), free = (c: number): boolean => openToSky(park, c) && park.terrain[c] === 'open' && !grown.has(c), seen = new Set<number>()
  for (let c = 0; c < N; c++) {
    if (seen.has(c) || !free(c)) continue
    const stretch = [c]
    seen.add(c)
    for (const s of stretch) for (const t of TURNS) { const n = cellOf(xOf(s) + TO[t][0], yOf(s) + TO[t][1]); if (n >= 0 && !seen.has(n) && free(n)) { seen.add(n); stretch.push(n) } }
    if (stretch.length < GRATE.least) continue
    const lie: number[] = [], most = Math.max(1, Math.round(stretch.length / GRATE.every))
    for (const s of [...stretch].sort((a, b) => roll(a, 1) - roll(b, 1))) if (lie.length < most && lie.every((o) => far(o, s) > GRATE.apart)) lie.push(s)
    out.push(...lie.map((s) => at(s, (roll(s, 2) - 0.5) * 2 * GRATE.off)))
  }
  const laid = laidOn(park.decor), glass = glassCells(park)
  for (const p of park.pens) {
    const cells = (squareCells(p.corner, sideOf(p)) ?? []).filter((c) => isBelow(park, c) && !glass.has(c) && !middleSpots(c).some((s) => laid.has(s)))
    if (!cells.length) continue
    const door = p.tunnel ? keepersDoor(park, p).at : null, x0 = xOf(p.corner) * M, z0 = yOf(p.corner) * M, lie: Grate[] = []
    const fits = cells.flatMap((c) => [-1, 0, 1].map((k) => ({ g: at(c, k * GRATE.off), by: roll(c, 4 + k) }))).filter(({ g }) => (!door || hypot2(g.x - door.x, g.z - door.z) >= GRATE.door) && clearIn(p, g.x - x0, g.z - z0)).sort((a, b) => a.by - b.by)
    for (const { g } of fits) if (lie.length < (sideOf(p) >= GRATE.large ? 2 : 1) && lie.every((o) => far(o.cell, g.cell) >= GRATE.apart)) lie.push(g)
    out.push(...lie)
  }
  return out
}

/** The squares a yard's arch stands on: they lie level by day, for a bank of the land went through it (2026-12-29). Over the rest of a tunnel the land is what it is. */
export const underArches = (site: Pick<FbPark, 'buildings' | 'below'>): readonly number[] => mouthsOf(site).filter((c) => isBelow(site, c))

/** What lies over a square of tunnel. `under`: as `openToSky` has it. */
export function overhead(park: Pick<FbPark, 'below' | 'kind' | 'decor' | 'owner' | 'pens'>, cell: number, under?: ReadonlySet<number>): Overhead {
  const k = park.kind[cell]!
  if (isPath(k)) return 'walk'
  if (k === KIND.pen) return park.pens.some((p) => p.id === park.owner[cell]) ? 'pen' : 'field'
  if (isSolid(k)) return 'house'
  if (isLane(k)) return 'staff'
  return openToSky(park, cell, under) ? 'sky' : 'garden'
}
/** The same of all his tunnels as the night is told of them. */
export function tunnelSquares(park: FbPark, under?: ReadonlySet<number>): readonly TunnelSquare[] {
  const its = new Map(grates(park, under).map(({ cell, ...g }) => [cell, g]))
  return staffSquares(park).flatMap(({ cell, way, joins, door }) => (way === 'tunnel' ? [{ cell, joins, over: overhead(park, cell, under), ...(door === true ? { mouth: true as const } : {}), ...(its.has(cell) ? { grate: its.get(cell)! } : {}) }] : []))
}
/** And of the doors of his pens. */
export const penDoors = (park: FbPark): readonly PenDoor[] => keepersDoors(park).map(({ pen, lies, side, at, on }) => ({ pen, lies, at, out: { x: 0 - TO[side][0], z: 0 - TO[side][1] }, on }))

const kept = new WeakMap<FbPark, readonly StaffSquare[]>()
/** Every square of the staff ways, the tunnels first, each kind in the order of the squares. */
export function staffSquares(park: FbPark): readonly StaffSquare[] {
  let out = kept.get(park)
  if (out) return out
  const mouths = new Set(mouthsOf(park)), of = (way: StaffWay, on: (c: number) => boolean): StaffSquare[] =>
    Array.from({ length: N }, (_, c) => c).filter(on).map((c) => ({
      cell: c as SiteCell, way, joins: joinsOf(c, on), ...(mouths.has(c) ? { door: true as const } : {}), ...(way === 'tunnel' && openToSky(park, c) ? { open: true as const } : {}),
    }))
  kept.set(park, (out = [...(park.below ? of('tunnel', (c) => isBelow(park, c)) : []), ...of('back', (c) => isLane(park.kind[c]!))]))
  return out
}

/** The door of a pen, whether anybody can come to it yet or not. */
export function keepersDoor(park: FbPark, pen: FbPen): KeepersDoor {
  const side = across(pen.turn), [dx, dz] = TO[side], { back } = penEnds(pen), in_ = keepersAt({ ...pen, tunnel: true }), at = keepersAt(pen)
  // The middle of the fence there, from the square inside it.
  const fence = { x: (xOf(in_) + 0.5 + dx / 2) * M, z: (yOf(in_) + 0.5 + dz / 2) * M }, off = (m: number): Vec2 => ({ x: fence.x + dx * m, z: fence.z + dz * m })
  const on = pen.tunnel ? isBelow(park, at) : back >= 0 && isLane(park.kind[back]!)
  return {
    pen: pen.id as PenId, side, on: on ? (at as SiteCell) : null,
    ...(pen.tunnel ? { way: 'tunnel', lies: 'in the pen', at: off(-DOOR_IN), out: off(-DOOR_IN - STEP_OUT) } as const : { way: 'back', lies: 'beside it', at: off(0), out: off(STEP_OUT) } as const),
  }
}
/** Those of every pen, in the order the pens were placed. */
export const keepersDoors = (park: FbPark): readonly KeepersDoor[] => park.pens.map((p) => keepersDoor(park, p))
