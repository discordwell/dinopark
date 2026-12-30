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
import { KIND, N, TURNS, cellOf, isLane, isPath, isSolid, keepersAt, penEnds, xOf, yOf, type FbPark, type FbPen, type StaffWay, type Turn } from './park.ts'
import { across, laidOn, spotAt } from './pieces.ts'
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

/**
 * The squares on which the keepers' tunnels show themselves: a yard's arch, the glass roofs, and a walk's own square where a roof begins beside its paving. They lie level: each piece was lifted to the
 * bank it stood on by itself, and the banks went through the roofs (2026-12-29). In a wood nothing of them is seen.
 */
export function underGlass(site: Pick<FbPark, 'kind' | 'terrain' | 'below'>): readonly number[] {
  if (!site.below) return []
  const shows = (c: number): boolean => c >= 0 && isBelow(site, c) && ((site.kind[c] === KIND.free && site.terrain[c] !== 'forest') || site.kind[c] === KIND.lane)
  return Array.from(site.kind, (k, c) => (shows(c) || (isPath(k) && isBelow(site, c) && ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).some(([dx, dy]) => shows(cellOf(xOf(c) + dx, yOf(c) + dy)))) ? c : -1)).filter((c) => c >= 0)
}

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
export const tunnelSquares = (park: FbPark, under?: ReadonlySet<number>): readonly TunnelSquare[] =>
  staffSquares(park).flatMap(({ cell, way, joins, door }) => (way === 'tunnel' ? [{ cell, joins, over: overhead(park, cell, under), ...(door === true ? { mouth: true as const } : {}) }] : []))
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
