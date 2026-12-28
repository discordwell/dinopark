/**
 * R448, R449 (2026-12-28): what lies under the second, third, tenth zone of a kind. The first has its kind's whole hall (halls.ts); a later one a small room of the same works, that works at something else: other walls to go round,
 * another thing in the middle, other things to hide the terminal from its doors. Three to a kind; a night that has more of one kind than that goes on with the rooms of the others, so that no two of a night are alike while there
 * is one left (`laterFor`). What goes on over it, whose tunnels lead to it and who lies in its bay is by the animals above. The frame is a hall's (halls.ts). The art: src/assets/looks/brochure/halls/later.
 */
import type { HallBox, HallPlan } from './halls.ts'
import type { Kind } from './areas.ts'

/** A zone of these kinds has such a room: the later ones of every kind, and every resort, which has no hall of its own. */
export type LaterKind = Exclude<Kind, 'landing'>

export const LATER_IDS = [
  'trays', 'nursery', 'shells',
  'stocks', 'forge', 'hay',
  'windlass', 'cabin', 'drums',
  'truck', 'butts', 'ice',
  'mews', 'fish', 'bones',
  'saw', 'caps', 'cage',
  'lost', 'heads', 'wash',
  'kitchen', 'boilers', 'linen',
] as const
export type LaterId = (typeof LATER_IDS)[number]

/** Whose they are, each kind's three in the order above. */
export const LATER_KINDS: readonly LaterKind[] = ['hatchery', 'stables', 'high', 'safari', 'aviary', 'woods', 'townroad', 'resort']
const EACH = 3

/** Boxes at each of `xs` by each of `zs`. */
const rows = (xs: readonly number[], zs: readonly number[], w: number, d: number): HallBox[] => zs.flatMap((z) => xs.map((x) => ({ x, z, w, d })))
/** `own`: the one piece against a wall that is this room's alone; `keeps`: what of the keepers' furniture stands in it besides. */
const room = (long: number, wide: number, solids: readonly HallBox[], [w, d]: readonly [number, number], keeps: NonNullable<HallPlan['keeps']>): HallPlan =>
  ({ half: { long, wide }, corner: 3, solids, pieces: [{ own: 0, wide: w, deep: d, by: 'mouth' }], keeps })

export const LATER: Readonly<Record<LaterId, HallPlan>> = {
  // ---- where they are bred
  /** Trays of eggs on racks as high as he is, a lane down the middle and one across. */
  trays: room(8.5, 5.5, rows([-1.75, 1.75], [-3.8, 0.8], 1, 3), [2.6, 0.9], ['trolley', 'stores']),
  /** Four low pens of plank with straw in them, a lamp over each; one gate stands open. */
  nursery: room(7.5, 7.5, rows([-2.3, 2.3], [-2.9, 0.9], 2.8, 2.2), [2.8, 0.7], ['bay', 'bench']),
  /** One long table across the room, where what has hatched is sorted from what has not. */
  shells: room(6, 8.5, [{ x: 0, z: -1.2, w: 7, d: 1.3 }], [2.4, 1], ['lockers', 'stores', 'trolley']),
  // ---- where they are ridden
  /** The steel stall in which a foot as wide as a table is held still and its claws are cut. */
  stocks: room(8, 6.5, [{ x: 0, z: -1.4, w: 3, d: 5 }], [3, 0.7], ['bay', 'trolley']),
  /** A hearth under its hood, an anvil, a trough. */
  forge: room(7, 6.5, [{ x: 0, z: -1.9, w: 2.6, d: 2.2 }, { x: 1.9, z: 1, w: 0.9, d: 0.9 }, { x: -2, z: 1.1, w: 1.5, d: 0.8 }], [3, 0.9], ['rack', 'stores']),
  /** Bales, stacked in two walls that he goes round one after the other. */
  hay: room(8.5, 6.5, [{ x: -1.7, z: -2.9, w: 5, d: 1.5 }, { x: 1.7, z: 0.7, w: 5, d: 1.5 }], [2.4, 1.1], ['lockers', 'bench']),
  // ---- where one goes over them by cable
  /** The great wheel that draws the cable, lying flat, as wide as a room. */
  windlass: room(7.5, 7.5, [{ x: 0, z: -1, w: 4.2, d: 4.2 }], [2.8, 0.8], ['stores', 'lockers']),
  /** A cabin down from its wire, on trestles, its door off. */
  cabin: room(8, 6, [{ x: 0, z: -1.6, w: 2.4, d: 3.6 }, { x: -2.4, z: 1.9, w: 0.7, d: 0.7 }], [3, 0.9], ['bench', 'trolley']),
  /** Cable on drums taller than he is, in two rows. */
  drums: room(8.5, 6.5, rows([-1.9, 1.9], [-4.6, -1.4, 1.8], 1.7, 1.7), [2.6, 0.7], ['rack', 'stores']),
  // ---- where they run free
  /** A truck of the range on its ramps, over a pit. */
  truck: room(8, 6.5, [{ x: 0, z: -1.2, w: 2.3, d: 4.8 }], [3.2, 0.9], ['stores', 'lockers']),
  /** Where they learn to shoot with darts: he comes down the range between the baffles, and the terminal stands among the targets. */
  butts: room(10, 5.2, [{ x: 0, z: -5.4, w: 4.2, d: 0.8 }, { x: -1.4, z: -2, w: 2.2, d: 0.7 }, { x: 1.4, z: 1.2, w: 2.2, d: 0.7 }, { x: -3.2, z: 5.6, w: 1.3, d: 0.9 }, { x: 3.2, z: 5.6, w: 1.3, d: 0.9 }], [3, 0.7], ['rack', 'bench']),
  /** Blocks of ice as high as his chest with a light behind them, and something dark in one. */
  ice: room(6.5, 7.5, [{ x: -3, z: -2, w: 2, d: 2.4 }, { x: 0.2, z: -0.6, w: 1.8, d: 1.8 }, { x: 3.2, z: -2.2, w: 2, d: 2 }], [2.8, 0.6], ['bay', 'trolley']),
  // ---- where they fly
  /** Perches across the room, one behind the other, a hood on each. */
  mews: room(8, 6, rows([0], [-4.4, -2.2, 0, 2.2], 2, 0.5), [2.8, 0.6], ['lockers', 'stores']),
  /** Five tubs of fish in brine, a lantern over the middle one. */
  fish: room(7, 7, [...rows([-2.7, 2.7], [-2.9, 1.5], 1.7, 1.7), { x: 0, z: -0.7, w: 1.7, d: 1.7 }], [2.6, 0.9], ['stores', 'trolley']),
  /** The bones of one that flew, its wings spread over a table and past both its ends. */
  bones: room(6.5, 8.5, [{ x: 0, z: -1.2, w: 6.4, d: 1.5 }], [2.8, 0.8], ['bench', 'rack', 'trolley']),
  // ---- where there is nothing but trees
  /** A trunk on the saw's long bed, half through. */
  saw: room(8.5, 5.8, [{ x: 0.3, z: -1.2, w: 1.4, d: 7 }], [2.6, 0.9], ['lockers', 'bench']),
  /** Three beds of mould with pale caps on them, that shine a little. */
  caps: room(7, 6.5, rows([-2.6, 0, 2.6], [-1.4], 1.2, 5), [2.4, 0.8], ['stores', 'trolley']),
  /** A trap as large as a shed, for something that is not in it. */
  cage: room(7, 7, [{ x: 0, z: -1.2, w: 3.2, d: 3.2 }], [2.8, 0.6], ['bay', 'rack']),
  // ---- where the visitors come and go
  /** Shelves of what they have lost, three deep, open at one end and then at the other. */
  lost: room(8.5, 6, [{ x: -0.9, z: -4.2, w: 5, d: 0.9 }, { x: 0.9, z: -1.2, w: 5, d: 0.9 }, { x: -0.9, z: 1.8, w: 5, d: 0.9 }], [2.4, 0.7], ['lockers', 'trolley']),
  /** The heads that the park's own people wear for the children, on a round rack, and their suits on two rails. */
  heads: room(7, 7, [{ x: 0, z: -1, w: 2.4, d: 2.4 }, { x: -3.3, z: -1, w: 0.6, d: 3 }, { x: 3.3, z: -1, w: 0.6, d: 3 }], [2.8, 0.7], ['lockers', 'bench']),
  /** Two washing drums and a table to fold on. */
  wash: room(8.5, 5.5, [...rows([-1.8, 1.8], [-3.6], 1.9, 1.9), { x: 0, z: 0.6, w: 3, d: 1.2 }], [2.8, 0.8], ['stores', 'trolley']),
  // ---- where they sleep over
  /** A range as long as a wagon with pans over it, one plate still alight. */
  kitchen: room(7, 6.5, [{ x: 0, z: -1.2, w: 4, d: 1.6 }], [3, 0.8], ['stores', 'lockers', 'trolley']),
  /** Three boilers side by side, a fire behind the glass of one. */
  boilers: room(6, 8, rows([-3, 0, 3], [-1.2], 1.8, 1.8), [2.4, 0.7], ['bench', 'rack']),
  /** Linen on wheels, left where it stood, and a towel folded as one of them on the last. */
  linen: room(8.5, 5.6, [{ x: -1.6, z: -4.6, w: 1.1, d: 1.8 }, { x: 1.5, z: -2.3, w: 1.1, d: 1.8 }, { x: -1.4, z: 0, w: 1.1, d: 1.8 }, { x: 1.7, z: 2.2, w: 1.1, d: 1.8 }], [3, 0.8], ['lockers', 'stores']),
}

/**
 * The room under a zone of that kind, when he has been in these tonight: one of its kind's own, whichever the night begins with (`seed`); those had, one of another kind's; all had, the one longest ago.
 */
export function laterFor(kind: LaterKind, seed: number, had: readonly LaterId[]): LaterId {
  const from = LATER_KINDS.indexOf(kind), wants = LATER_KINDS.flatMap((_, k) => Array.from({ length: EACH }, (_, i) => LATER_IDS[((from + k) % LATER_KINDS.length) * EACH + ((seed + i) % EACH)]!))
  return wants.find((id) => !had.includes(id)) ?? wants.reduce((a, b) => (had.lastIndexOf(b) < had.lastIndexOf(a) ? b : a))
}
