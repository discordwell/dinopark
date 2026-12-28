/**
 * What comes with a zone he buys (docs/design/13, "The land": a house for each kind), as plans that are fitted onto its squares (src/core/squares/heart.ts): each a block of houses with the
 * ways between them, in cells from the block's own north-west corner. The houses are those of areas.ts HEART, which the night knows by name (data/houses/hearts). Until he lays them
 * himself. Data.
 */
import type { HeartPiece, Kind } from './areas.ts'

type Cell = readonly [x: number, y: number]
export interface HeartPlan {
  /** The block, with the ground before its gates that has to stay open. */
  readonly w: number
  readonly d: number
  readonly pieces: readonly HeartPiece[]
  /** Walks that stand with it; the first cell of the first is where the way from the road joins. */
  readonly paths: readonly (readonly Cell[])[]
  /** Where the keepers' lane comes to, if it has to. */
  readonly lane: Cell | null
  readonly ride: { readonly out: Cell; readonly in: Cell } | null
  readonly jeepGate: readonly Cell[] | null
  /** The ground before its gates, where nothing that comes with it stands: a corner, wide and deep. */
  readonly front: readonly [x: number, y: number, w: number, d: number] | null
  readonly net: { readonly rocks: readonly Cell[]; readonly flyers: number } | null
  /** Houses more, each on its own ground near the block: from so many squares on. */
  readonly more: readonly { readonly from: number; readonly piece: HeartPiece }[]
}

const nests = (key: string, x: number, y: number, across: boolean): HeartPiece => ({
  key, what: 'nestHouse', x, y, w: across ? 6 : 2, d: across ? 2 : 6, turn: across ? 'south' : 'east', walls: 'rooms', storeys: 1, highM: 22,
  inside: 'five nests as wide as a room down a boarded aisle, a lamp on an arm over each, doors on one side, the roof open along its length',
})
const row = (y: number, from: number, to: number): Cell[] => Array.from({ length: Math.abs(to - from) + 1 }, (_, i): Cell => [from + (to >= from ? i : -i), y])
const col = (x: number, from: number, to: number): Cell[] => Array.from({ length: Math.abs(to - from) + 1 }, (_, i): Cell => [x, from + (to >= from ? i : -i)])
const NONE = { lane: null, ride: null, jeepGate: null, front: null, net: null, more: [] } as const

export const HEART_PLANS: Readonly<Partial<Record<Kind, HeartPlan>>> = {
  /** Barns round a yard, a treat store, and two gates the riders leave and come home by. */
  stables: {
    ...NONE, w: 9, d: 9,
    pieces: [
      { key: 'barnA', what: 'barn', x: 1, y: 1, w: 3, d: 2, turn: 'south', walls: 'rooms', storeys: 1, highM: 24, inside: 'stalls either side of an aisle, a hay loft over it' },
      { key: 'barnB', what: 'barn', x: 4, y: 1, w: 3, d: 2, turn: 'south', walls: 'rooms', storeys: 1, highM: 24, inside: 'stalls, the saddles, a ladder to the loft' },
      { key: 'yard', what: 'rideYard', x: 1, y: 3, w: 6, d: 3, turn: 'south', walls: 'rail', storeys: 0, highM: 2, inside: 'a rail all round, a water trough, mounting steps' },
      { key: 'treats', what: 'treats', x: 7, y: 3, w: 2, d: 2, turn: 'south', walls: 'rooms', storeys: 1, highM: 14, inside: 'the treats a tamed animal follows' },
    ],
    paths: [[...col(0, 5, 0), ...row(0, 1, 8)]],
    ride: { out: [2, 6], in: [5, 6] },
    front: [1, 6, 6, 3],
  },
  /** The lodge, the jeep yard, the gun room, and a gate onto open range. */
  safari: {
    ...NONE, w: 12, d: 7,
    pieces: [
      { key: 'lodge', what: 'lodge', x: 0, y: 2, w: 3, d: 3, turn: 'east', walls: 'rooms', storeys: 2, highM: 30, inside: 'a hall with a fire, heads on the wall, a gallery, a deck on the roof' },
      { key: 'jeeps', what: 'jeepYard', x: 6, y: 1, w: 4, d: 3, turn: 'south', walls: 'rail', storeys: 0, highM: 2, inside: 'jeeps, a pump, a pit' },
      { key: 'guns', what: 'gunRoom', x: 10, y: 2, w: 2, d: 2, turn: 'west', walls: 'rooms', storeys: 1, highM: 14, inside: 'racks behind a grille, a counter' },
    ],
    paths: [[[4, 0], [4, 1], [4, 2], [4, 3], [3, 3]], row(0, 4, 11)],
    jeepGate: [[7, 4], [8, 4]],
    front: [6, 4, 4, 3],
  },
  /** The gorge with its ledges and its hatch, four rocks at its corners with a mast on each, and the net between them (R275). */
  aviary: {
    ...NONE, w: 10, d: 7,
    pieces: [{ key: 'gorge', what: 'gorge', x: 1, y: 1, w: 8, d: 3, turn: 'south', walls: 'solid', storeys: 3, highM: -27, inside: "ledges with nests, the keepers' ramp down the north wall, a round steel hatch at its foot" }],
    paths: [row(5, 7, 3)],
    lane: [5, 0],
    net: { rocks: [[0, 0], [9, 0], [0, 4], [9, 4]], flyers: 2 },
  },
  /** The nursery yard with the guests' walk round its rail, the hall of eggs before it, a long house of nests beside it; and a second and a third house where there is room to breed larger ones. */
  hatchery: {
    ...NONE, w: 10, d: 9,
    pieces: [
      { key: 'incubator', what: 'incubator', x: 0, y: 0, w: 3, d: 3, turn: 'south', walls: 'rooms', storeys: 1, highM: 24, inside: 'six tables of eggs under lamps, glass from the knee up, a wall of drawers, a sink, one pair of doors' },
      { key: 'silo', what: 'silo', x: 4, y: 0, w: 2, d: 2, turn: 'west', walls: 'solid', storeys: 3, highM: 46, inside: 'feed to the roof, a ladder up the outside, a chute at the foot, the head of a chick on top' },
      { key: 'nursery', what: 'nursery', x: 1, y: 4, w: 5, d: 4, turn: 'south', walls: 'rail', storeys: 0, highM: 3, inside: 'a low rail, a pond a hand deep, a sleeping hut one crawls into, a ball higher than a man, two logs, a row of bowls' },
      nests('nestsA', 7, 2, false),
    ],
    paths: [[...row(8, 6, 0), ...col(0, 7, 3), ...row(3, 1, 6), ...col(6, 4, 7)]],
    more: [{ from: 4, piece: nests('nestsB', 0, 0, true) }, { from: 6, piece: nests('nestsC', 0, 0, false) }],
  },
  /** A hotel of forty beds. */
  resort: {
    ...NONE, w: 4, d: 3,
    pieces: [{ key: 'hotel', what: 'hotel', x: 0, y: 0, w: 3, d: 3, turn: 'east', walls: 'rooms', storeys: 3, highM: 36, inside: 'a lobby, a kitchen, corridors of rooms, shutters' }],
    paths: [[[3, 1]]],
  },
}
