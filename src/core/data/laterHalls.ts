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
/** `own`: the one piece against a wall that is this room's alone; `keeps`: what of the keepers' furniture stands in it besides; `work`: what is done by hand in it (breach/hallWork.ts), if anything is. */
const room = (long: number, wide: number, solids: readonly HallBox[], [w, d]: readonly [number, number], keeps: NonNullable<HallPlan['keeps']>, work?: HallPlan['work']): HallPlan =>
  ({ half: { long, wide }, corner: 3, solids, pieces: [{ own: 0, wide: w, deep: d, by: 'mouth' }], keeps, ...(work === undefined ? {} : { work }) })
/** The way a thing's front looks: to the terminal, to the far wall, to the left and to the right of whoever faces the terminal. */
const FRONT = { on: 0, back: Math.PI, left: Math.PI / 2, right: -Math.PI / 2 } as const

export const LATER: Readonly<Record<LaterId, HallPlan>> = {
  // ---- where they are bred
  /** Trays of eggs on racks as high as he is, a lane down the middle and one across. */
  trays: room(8.5, 5.5, rows([-1.75, 1.75], [-3.8, 0.8], 1, 3), [2.6, 0.9], ['trolley', 'stores']),
  /** Four low pens of plank with straw in them, a lamp over each; one gate stands open. */
  nursery: room(7.5, 7.5, rows([-2.3, 2.3], [-2.9, 0.9], 2.8, 2.2), [2.8, 0.7], ['bay', 'bench']),
  /** One long table across the room, where what has hatched is sorted from what has not. */
  shells: room(6, 8.5, [{ x: 0, z: -1.2, w: 7, d: 1.3 }], [2.4, 1], ['lockers', 'stores', 'trolley']),
  // ---- where they are ridden
  /** The steel stall in which a foot as wide as a table is held still and its claws are cut; its gate hangs on a catch, and falls. */
  stocks: room(8, 6.5, [{ x: 0, z: -1.4, w: 3, d: 5 }], [3, 0.7], ['bay', 'trolley'], { what: 'bell', at: { x: 1.2, z: 0.2 }, turn: FRONT.left, hand: { high: 1.2, out: 0.45 }, seconds: 0.8, sounds: { done: 'gate.falls' } }),
  /** A hearth under its hood, an anvil, a trough. Its bellows send the smoke up by every hatch. */
  forge: room(7, 6.5, [{ x: 0, z: -1.9, w: 2.6, d: 2.2 }, { x: 1.9, z: 1, w: 0.9, d: 0.9 }, { x: -2, z: 1.1, w: 1.5, d: 0.8 }], [3, 0.9], ['rack', 'stores'], { what: 'smoke', at: { x: -1, z: -1.9 }, turn: FRONT.right, hand: { high: 1.15, out: 0.5 }, seconds: 1.6 }),
  /** Bales, stacked in two walls that he goes round one after the other, and between them the rope of the loft's trap. */
  hay: room(8.5, 6.5, [{ x: -1.7, z: -2.9, w: 5, d: 1.5 }, { x: 1.7, z: 0.7, w: 5, d: 1.5 }], [2.4, 1.1], ['lockers', 'bench'], { what: 'feed', at: { x: 2.2, z: 0.3 }, turn: FRONT.back, hand: { high: 1.5, out: 0.5 }, seconds: 1 }),
  // ---- where one goes over them by cable
  /** The great wheel that draws the cable, lying flat, as wide as a room. Its brake let off, it turns. */
  windlass: room(7.5, 7.5, [{ x: 0, z: -1, w: 4.2, d: 4.2 }], [2.8, 0.8], ['stores', 'lockers'], { what: 'drum', at: { x: 0, z: 0.8 }, turn: FRONT.on, hand: { high: 1.15, out: 0.45 }, seconds: 1.4, sounds: { done: 'cable.starts', goes: ['cable.motor', 2.4] } }),
  /** A cabin down from its wire, on trestles, its door off, its bell still in it. */
  cabin: room(8, 6, [{ x: 0, z: -1.6, w: 2.4, d: 3.6 }, { x: -2.4, z: 1.9, w: 0.7, d: 0.7 }], [3, 0.9], ['bench', 'trolley'], { what: 'bell', at: { x: 0.9, z: -0.4 }, turn: FRONT.left, hand: { high: 1.6, out: 0.4 }, seconds: 0.5, sounds: { done: 'train.bell' } }),
  /** Cable on drums taller than he is, in two rows. */
  drums: room(8.5, 6.5, rows([-1.9, 1.9], [-4.6, -1.4, 1.8], 1.7, 1.7), [2.6, 0.7], ['rack', 'stores']),
  // ---- where they run free
  /** A truck of the range on its ramps, over a pit. Its horn works. */
  truck: room(8, 6.5, [{ x: 0, z: -1.2, w: 2.3, d: 4.8 }], [3.2, 0.9], ['stores', 'lockers'], { what: 'bell', at: { x: 0.85, z: -0.6 }, turn: FRONT.left, hand: { high: 1.3, out: 0.4 }, seconds: 0.4, sounds: { done: 'jeep.horn' } }),
  /** Where they learn to shoot with darts: he comes down the range between the baffles, and the terminal stands among the targets. By the counter's switch the great one runs to and fro on its rail. */
  butts: room(10, 5.2, [{ x: 0, z: -5.4, w: 4.2, d: 0.8 }, { x: -1.4, z: -2, w: 2.2, d: 0.7 }, { x: 1.4, z: 1.2, w: 2.2, d: 0.7 }, { x: -3.2, z: 5.6, w: 1.3, d: 0.9 }, { x: 3.2, z: 5.6, w: 1.3, d: 0.9 }], [3, 0.7], ['rack', 'bench'], { what: 'drum', at: { x: 1.5, z: -5.4 }, turn: FRONT.back, hand: { high: 1.1, out: 0.45 }, seconds: 0.3, sounds: { done: 'relay.breaker', goes: ['way.cart', 3.1] } }),
  /** Blocks of ice as high as his chest with a light behind them, and something dark in one. */
  ice: room(6.5, 7.5, [{ x: -3, z: -2, w: 2, d: 2.4 }, { x: 0.2, z: -0.6, w: 1.8, d: 1.8 }, { x: 3.2, z: -2.2, w: 2, d: 2 }], [2.8, 0.6], ['bay', 'trolley']),
  // ---- where they fly
  /** Perches across the room, one behind the other, a hood on each. */
  mews: room(8, 6, rows([0], [-4.4, -2.2, 0, 2.2], 2, 0.5), [2.8, 0.6], ['lockers', 'stores']),
  /** Five tubs of fish in brine, a lantern over the middle one, and over it the basket that goes up to them. */
  fish: room(7, 7, [...rows([-2.7, 2.7], [-2.9, 1.5], 1.7, 1.7), { x: 0, z: -0.7, w: 1.7, d: 1.7 }], [2.6, 0.9], ['stores', 'trolley'], { what: 'hoist', at: { x: 0, z: -0.3 }, turn: FRONT.on, hand: { high: 1.3, out: 0.6 }, seconds: 1.6 }),
  /** The bones of one that flew, its wings spread over a table and past both its ends. */
  bones: room(6.5, 8.5, [{ x: 0, z: -1.2, w: 6.4, d: 1.5 }], [2.8, 0.8], ['bench', 'rack', 'trolley']),
  // ---- where there is nothing but trees
  /** A trunk on the saw's long bed, half through, and the switch of the saw. */
  saw: room(8.5, 5.8, [{ x: 0.3, z: -1.2, w: 1.4, d: 7 }], [2.6, 0.9], ['lockers', 'bench'], { what: 'drum', at: { x: 0.6, z: 1.7 }, turn: FRONT.left, hand: { high: 1.15, out: 0.5 }, seconds: 0.3, sounds: { done: 'relay.breaker', goes: ['cable.motor', 2.4] } }),
  /** Three beds in the dark on which the woods' plant eaters have their feed grown for them, pale and as tall as his waist, and the trough by which it is tipped out to them. */
  caps: room(7, 6.5, rows([-2.6, 0, 2.6], [-1.4], 1.2, 5), [2.4, 0.8], ['stores', 'trolley'], { what: 'feed', at: { x: 0, z: 0.8 }, turn: FRONT.on, hand: { high: 1.15, out: 0.45 }, seconds: 1.2 }),
  /** A trap as large as a shed, for something that is not in it. Its door hangs on a catch. */
  cage: room(7, 7, [{ x: 0, z: -1.2, w: 3.2, d: 3.2 }], [2.8, 0.6], ['bay', 'rack'], { what: 'bell', at: { x: 1.3, z: 0 }, turn: FRONT.left, hand: { high: 1.25, out: 0.45 }, seconds: 0.6, sounds: { done: 'gate.falls' } }),
  // ---- where the visitors come and go
  /** Shelves of what they have lost, three deep, open at one end and then at the other, and between the hats a telephone that rings when it is lifted and put down. */
  lost: room(8.5, 6, [{ x: -0.9, z: -4.2, w: 5, d: 0.9 }, { x: 0.9, z: -1.2, w: 5, d: 0.9 }, { x: -0.9, z: 1.8, w: 5, d: 0.9 }], [2.4, 0.7], ['lockers', 'trolley'], { what: 'bell', at: { x: 1, z: 1.8 }, turn: FRONT.back, hand: { high: 1.3, out: 0.45 }, seconds: 0.6, sounds: { done: 'way.phone' } }),
  /** The heads that the park's own people wear for the children, on a round rack, and their suits on two rails. */
  heads: room(7, 7, [{ x: 0, z: -1, w: 2.4, d: 2.4 }, { x: -3.3, z: -1, w: 0.6, d: 3 }, { x: 3.3, z: -1, w: 0.6, d: 3 }], [2.8, 0.7], ['lockers', 'bench']),
  /** Two washing drums, one with its switch in reach, and a table to fold on. */
  wash: room(8.5, 5.5, [...rows([-1.8, 1.8], [-3.6], 1.9, 1.9), { x: 0, z: 0.6, w: 3, d: 1.2 }], [2.8, 0.8], ['stores', 'trolley'], { what: 'drum', at: { x: -1.8, z: -3 }, turn: FRONT.on, hand: { high: 1.2, out: 0.45 }, seconds: 0.3, sounds: { done: 'relay.breaker', goes: ['cable.motor', 2.4] } }),
  // ---- where they sleep over
  /** A range as long as a wagon with pans over it, one plate still alight, and the lift by which the plates went up. */
  kitchen: room(7, 6.5, [{ x: 0, z: -1.2, w: 4, d: 1.6 }], [3, 0.8], ['stores', 'lockers', 'trolley'], { what: 'hoist', at: { x: -4.4, z: 6.5 }, turn: FRONT.back, hand: { high: 1.3, out: 0.5 }, seconds: 1.6 }),
  /** Three boilers side by side, a fire behind the glass of one, and a wheelless valve that blows off up the shafts. */
  boilers: room(6, 8, rows([-3, 0, 3], [-1.2], 1.8, 1.8), [2.4, 0.7], ['bench', 'rack'], { what: 'smoke', at: { x: 3, z: -0.7 }, turn: FRONT.on, hand: { high: 1.4, out: 0.5 }, seconds: 1.4, sounds: { done: 'way.steam' } }),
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
