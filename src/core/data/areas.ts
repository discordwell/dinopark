/**
 * The island's areas (docs/design/10 section 7, round-12/areas.md; R251 to R254): an island of nine areas joined by
 * roads, each as large as the zoo's whole site and built with the zoo's hands, each round a heart that comes with it.
 * Every number of it, the island's plan and the three hearts that are built, as data. Read by src/core/areas only, and
 * by its screen. Behind `?areas=1`; the island of squares (island.ts) is untouched.
 *
 * A number is a [guess] unless it says otherwise: [07] kept from docs/design/07-island.md, [zoo] the zoo's own
 * (frontBack.ts), [tuned] set from tools/areas/table.ts (docs/design/round-13/isle-days.md prints the runs).
 *
 * Every rate is a day's, on the zoo's clock (R272): what was a month on the island is a day, a minute of the player's has
 * become the zoo's 108 seconds, and the money moves as guests set out and arrive.
 */
import type { SpeciesId } from '../../contract/park.ts'
import type { Turn } from '../frontback/park.ts'
import type { HunterKind, PreyKind } from './island.ts'
import type { SceneryKind } from './scenery.ts'
// The hatchery's own numbers are the island's rules too: a save carries their stamp with the rest (save.ts).
export { HATCHERY } from './hatchery.ts'
export { BOARD, BREED, EGGS, LAB, MARKET, MEETS, NURSERY, ORDERS_MORE, ORDERS_ONE } from './breeding.ts'
export { CLUTCH, TRAIT_DOES } from './genes.ts'

/** Names for the island's animals once the zoo's thirty are worn (frontBack.ts ANIMAL_NAMES): five areas and a hatchery want more of them than a zoo does. */
export const MORE_NAMES: readonly string[] = [
  'Alfie', 'Betty', 'Buster', 'Cleo', 'Dexter', 'Elsie', 'Ernie', 'Flora', 'George', 'Gracie',
  'Harvey', 'Hattie', 'Henry', 'Iris', 'Jasper', 'Josie', 'Kiki', 'Lenny', 'Lottie', 'Louie',
  'Mabel', 'Maggie', 'Milo', 'Minnie', 'Monty', 'Nora', 'Ollie', 'Olga', 'Percy', 'Pearl',
  'Quincy', 'Queenie', 'Ralph', 'Roxy', 'Rufus', 'Sadie', 'Samson', 'Sally', 'Stanley', 'Sophie',
  'Teddy', 'Tess', 'Theo', 'Trudy', 'Victor', 'Vera', 'Wally', 'Wanda', 'Wilbur', 'Winnie',
  'Ziggy', 'Zelda', 'Arthur', 'Agnes', 'Boris', 'Bonnie', 'Clyde', 'Clara', 'Dudley', 'Dolly',
  'Eddie', 'Ella',
]
/** And once those are worn too, or were: a name that was once his is not drawn again (D389). */
export const LATE_NAMES: readonly string[] = [
  'Albert', 'Amy', 'Angus', 'Annie', 'Basil', 'Bertie', 'Billy', 'Bob', 'Brenda', 'Carl',
  'Cecil', 'Cora', 'Daphne', 'Denis', 'Doris', 'Dot', 'Edgar', 'Edna', 'Elmer', 'Emma',
  'Enid', 'Ethel', 'Fergus', 'Fred', 'Gertie', 'Gloria', 'Gordon', 'Hank', 'Harold', 'Hilda',
  'Horace', 'Irma', 'Ivan', 'Ivy', 'Jerry', 'Joan', 'Karl', 'Kitty', 'Lewis', 'Linda',
  'Lucy', 'Luther', 'Mavis', 'Mildred', 'Morris', 'Myra', 'Ned', 'Norman', 'Olive', 'Oswald',
  'Patsy', 'Peggy', 'Pete', 'Polly', 'Reggie', 'Rita', 'Ronnie', 'Rupert', 'Sidney', 'Sybil',
]

/** The edition of the rules in src/core/areas: one more whenever a rule's code changes what a save plays. */
export const AREAS_EDITION = 12

/** The hearts that are built; the other areas are on paper (areas.md) and wild on the island. */
/** Kinds sold bare, once every heart is the player's (R282): ground, a halt on the road and a keepers' yard, and nothing else. Each is a zoo, by the land it lies on. */
export type WildId = 'high' | 'woods' | 'townroad'
export const WILDS: readonly WildId[] = ['high', 'woods', 'townroad']
/** What a zone is (R449, "Kind apart from place"): the house that comes with it, what is done there, its hall at night. Every table that asks what an area is asks for this. */
export type Kind = 'landing' | 'stables' | 'safari' | 'aviary' | 'hatchery' | WildId | 'resort'
export const HEARTS: readonly Kind[] = ['landing', 'stables', 'safari', 'aviary', 'hatchery']
export const KINDS: readonly Kind[] = [...HEARTS, ...WILDS, 'resort']
/** The kinds that are ids as well, whole blocks at their kind's own place: none in the game (tsconfig.game.json). Tests and tools not yet moved to squares add theirs in core/testing/wholeAreas.ts. */
export interface WholeAreas {}
/**
 * A zone that can be the player's: its kind, its number among those of its kind, and its place, the square of the island its ground begins at (`SQUARE_M`): `stables2@4,3`; or the landing,
 * which is given. A kind alone is no zone: `kindOf(id) === 'stables'` and `firstOf(isle, 'stables')` ask for one. (Ids that were kinds found nothing on an island of squares and said nothing
 * of it: from 2026-12-27 to 28 no riding loop could be laid by hand.)
 */
export type HeartId = 'landing' | `${Kind}${number}@${number},${number}` | keyof WholeAreas
/** Every kind of AREAS that can be bought or is had from the first: the hearts, then the bare ones. */
export const OURS: readonly Kind[] = [...HEARTS, ...WILDS]
export type AreaId = HeartId
/** Who says a line on the page: whoever runs that zone, or, where one speaks for every zone of a kind (the nurse), that kind. */
export type Speaker = HeartId | Kind
/** One square of the island, metres to a side: ten of a site's cells. */
export const SQUARE_M = 240

interface ZoneIs { readonly kind: Kind; readonly n: number; readonly at: { readonly x: number; readonly y: number } | null }
const zones = new Map<string, ZoneIs>()
/** What an id says. The kind alone is the first of its kind, at the plan's place. */
export function zoneOf(id: HeartId | Kind): ZoneIs {
  let z = zones.get(id)
  if (z === undefined) {
    const said = /^([a-z]+)(\d+)@(-?\d+),(-?\d+)$/.exec(id)
    z = said === null ? { kind: id as Kind, n: 1, at: null } : { kind: said[1] as Kind, n: Number(said[2]), at: { x: Number(said[3]), y: Number(said[4]) } }
    zones.set(id, z)
  }
  return z
}
export const kindOf = (id: HeartId | Kind): Kind => zoneOf(id).kind
export const zoneId = (kind: Kind, n: number, x: number, y: number): HeartId => `${kind}${n}@${x},${y}`
/** Whether a word names a zone: a kind, or a kind with its number and its place. */
export const isZone = (id: string): id is HeartId => (KINDS as readonly string[]).includes(zoneOf(id as HeartId).kind)

export interface AreaSpec {
  readonly id: AreaId
  /** Its name on the island, plain words. */
  readonly name: string
  /** The north-west corner of its site on the island, metres. A site is 720 by 480. */
  readonly x: number
  readonly z: number
  /** What a whole block of its kind costs, $M, where a test or a first scripted player buys one by its kind alone; what he pays is squares.ts LAND_M and USE. Null: not for sale. */
  readonly priceM: number | null
  /** The land's look and what an open cell of it feeds (RANGE.feeds), where the area does not say (state.ts landOf). */
  readonly land: 'shore' | 'meadow' | 'plain' | 'cliff' | 'high' | 'forest'
}

/**
 * Where a zone lies that is named by its kind alone, on the squares of the grid (squares.ts OUTLINE): the landing on the west shore, the town past the east one ("you basically start 3/4 of
 * the way across the island from the one town", the owner).
 */
export const AREAS: readonly (Omit<AreaSpec, 'id'> & { readonly id: Kind })[] = [
  { id: 'aviary', name: 'The cliffs', x: 2 * SQUARE_M, z: 0, priceM: 36, land: 'cliff' },
  { id: 'high', name: 'The high land', x: 5 * SQUARE_M, z: 0, priceM: 2, land: 'high' },
  { id: 'woods', name: 'The old woods', x: 8 * SQUARE_M, z: 0, priceM: 6, land: 'forest' },
  { id: 'landing', name: 'The landing', x: 0, z: 3 * SQUARE_M, priceM: 0, land: 'shore' },
  { id: 'stables', name: 'The stables', x: 3 * SQUARE_M, z: 2 * SQUARE_M, priceM: 30, land: 'meadow' },
  { id: 'hatchery', name: 'The hatchery', x: 6 * SQUARE_M, z: 2 * SQUARE_M, priceM: 38, land: 'meadow' },
  { id: 'safari', name: 'The open range', x: 0, z: 5 * SQUARE_M, priceM: 44, land: 'plain' },
  { id: 'townroad', name: 'The town road', x: 8 * SQUARE_M, z: 5 * SQUARE_M, priceM: 14, land: 'shore' },
  { id: 'resort', name: 'The resort', x: 3 * SQUARE_M, z: 5 * SQUARE_M, priceM: null, land: 'shore' },
]
/** What a zone is called that he gave no name: its kind, and from the second on its number. */
const NTH: Readonly<Record<Kind, string>> = { landing: 'Landing', stables: 'Stables', safari: 'Safari', aviary: 'Cliffs', hatchery: 'Breeding', high: 'Zoo', woods: 'Zoo', townroad: 'Zoo', resort: 'Resort' }
export const usualName = (kind: Kind, n: number): string => (n === 1 ? NTH[kind] : `${NTH[kind]} ${n}`)
const placed = new Map<HeartId, AreaSpec>()
/** An area's row: that of AREAS, or for a zone with a place of its own its kind's, moved there. */
export function areaSpec(id: AreaId): AreaSpec {
  let own = placed.get(id)
  if (own === undefined) {
    const { kind, n, at } = zoneOf(id), of = AREAS.find((a) => a.id === kind)!
    placed.set(id, (own = at === null ? { ...of, id } : { ...of, id, name: usualName(kind, n), x: at.x * SQUARE_M, z: at.y * SQUARE_M }))
  }
  return own
}
/** Where an area stands among others in a list: those of AREAS in its order, then the rest by kind and number. */
export const areaOrder = (id: AreaId): number => {
  const i = AREAS.findIndex((a) => a.id === id)
  if (i >= 0) return i
  const { kind, n } = zoneOf(id)
  return AREAS.length + n * KINDS.length + KINDS.indexOf(kind)
}
/** The town, past the park's gate: where its middle stands, metres. */
/** "it costs more as the areas become more inhabited and becomes prohibitively expensive if you want to buy out the town's grid itself though there's a cheevo for that" (the owner). [07: $604M] */
export const TOWN = { x: 11 * SQUARE_M, z: 4 * SQUARE_M, priceM: 604 } as const
/** The letters its name may have, on the gate and on the map (R398). */
export const TOWN_NAME = 12

/**
 * A piece of a heart: a thing made by hand that stands in the area when it is bought, on whole cells of its site. It is
 * data so that whoever shapes the night's ground can give it height, walls and floors: `walls` says how it stands at
 * night ('solid': you cannot walk in; 'rooms': a building with rooms a night could open; 'open': a floor you walk
 * over; 'rail': a floor with a fence round it), `storeys` how many floors, `highM` its height by day, `inside` what a
 * night would find in it.
 */
export interface HeartPiece {
  readonly key: string
  readonly what: PieceKind
  readonly x: number
  readonly y: number
  readonly w: number
  readonly d: number
  readonly turn: Turn
  readonly walls: 'solid' | 'rooms' | 'open' | 'rail'
  readonly storeys: number
  readonly highM: number
  readonly inside: string
}
export type PieceKind = 'strip' | 'hotel' | 'barn' | 'treats' | 'rideYard' | 'lodge' | 'jeepYard' | 'gunRoom' | 'gorge'
  | 'nestHouse' | 'incubator' | 'nursery' | 'silo'

export interface HeartSpec {
  /** Where guests come in off the road (or the plane): the site's 'visitorCenter', the root of its path. */
  readonly halt: { readonly x: number; readonly y: number; readonly turn: Turn }
  /** The keepers' yard, the root of its lanes: the site's 'lab'. */
  readonly keepers: { readonly x: number; readonly y: number; readonly turn: Turn }
  /** The command center, with its tunnel and guard post (the landing's only). */
  readonly control: { readonly x: number; readonly y: number; readonly turn: Turn } | null
  readonly pieces: readonly HeartPiece[]
  /** Paths that stand with it, as runs of cells [x, y] from the halt's door; and lanes, from the keepers' yard's. */
  readonly paths: readonly (readonly (readonly [number, number])[])[]
  readonly lanes: readonly (readonly (readonly [number, number])[])[]
  /** The stables' two gates: the loop leaves by `out` and comes home by `in`. */
  readonly ride: { readonly out: readonly [number, number]; readonly in: readonly [number, number] } | null
  /** The jeep yard's gate: a range that takes in one of these cells is the jeeps' and the hunters'. */
  readonly jeepGate: readonly (readonly [number, number])[] | null
  /** Animals that stand in it from the first day: a pen each. */
  readonly pens: readonly { readonly species: SpeciesId; readonly x: number; readonly y: number; readonly turn: Turn }[]
  /** The cliffs' net (R275): the rocks that stand by the heart, the masts on some of them, and how many pteranodons fly in it. */
  readonly net?: { readonly rocks: readonly (readonly [number, number])[]; readonly masts: readonly (readonly [number, number])[]; readonly flyers: number }
}

export const HEART: Readonly<Record<Kind, HeartSpec>> = {
  /** The airstrip on the shore, the hotel beside it, the command center with its tunnel and guard post. */
  landing: {
    halt: { x: 4, y: 0, turn: 'south' },
    keepers: { x: 8, y: 0, turn: 'south' },
    control: { x: 12, y: 0, turn: 'south' },
    pieces: [
      { key: 'strip', what: 'strip', x: 0, y: 2, w: 2, d: 14, turn: 'east', walls: 'open', storeys: 0, highM: 0, inside: 'the runway, the plane' },
      { key: 'hotel', what: 'hotel', x: 4, y: 5, w: 3, d: 3, turn: 'east', walls: 'rooms', storeys: 3, highM: 36, inside: 'a lobby, a kitchen, corridors of rooms, shutters' },
    ],
    paths: [[[5, 2], [5, 3], [6, 3], [7, 3], [7, 4], [7, 5], [7, 6]]],
    lanes: [[[9, 2], [10, 2], [11, 2], [12, 2], [13, 2]]],
    ride: null,
    jeepGate: null,
    pens: [],
  },
  /** Barns round a yard, a treat store, and two gates the riders leave and come home by. */
  stables: {
    halt: { x: 0, y: 7, turn: 'east' },
    keepers: { x: 13, y: 0, turn: 'south' },
    control: null,
    pieces: [
      { key: 'barnA', what: 'barn', x: 4, y: 4, w: 3, d: 2, turn: 'south', walls: 'rooms', storeys: 1, highM: 24, inside: 'stalls either side of an aisle, a hay loft over it' },
      { key: 'barnB', what: 'barn', x: 7, y: 4, w: 3, d: 2, turn: 'south', walls: 'rooms', storeys: 1, highM: 24, inside: 'stalls, the saddles, a ladder to the loft' },
      { key: 'yard', what: 'rideYard', x: 4, y: 6, w: 6, d: 3, turn: 'south', walls: 'rail', storeys: 0, highM: 2, inside: 'a rail all round, a water trough, mounting steps' },
      { key: 'treats', what: 'treats', x: 10, y: 6, w: 2, d: 2, turn: 'south', walls: 'rooms', storeys: 1, highM: 14, inside: 'the treats a tamed animal follows' },
    ],
    paths: [[[2, 8], [3, 8], [3, 7], [3, 6], [3, 5], [3, 4], [3, 3], [4, 3], [5, 3], [6, 3], [7, 3], [8, 3], [9, 3], [10, 3], [11, 3]]],
    lanes: [],
    ride: { out: [5, 9], in: [8, 9] },
    jeepGate: null,
    pens: [{ species: 'gallimimus', x: 13, y: 6, turn: 'east' }],
  },
  /** The lodge, the jeep yard, the gun room, and a gate onto open range. */
  safari: {
    halt: { x: 6, y: 0, turn: 'south' },
    keepers: { x: 17, y: 0, turn: 'south' },
    control: null,
    pieces: [
      { key: 'lodge', what: 'lodge', x: 3, y: 4, w: 3, d: 3, turn: 'east', walls: 'rooms', storeys: 2, highM: 30, inside: 'a hall with a fire, heads on the wall, a gallery, a deck on the roof' },
      { key: 'jeeps', what: 'jeepYard', x: 9, y: 3, w: 4, d: 3, turn: 'south', walls: 'rail', storeys: 0, highM: 2, inside: 'jeeps, a pump, a pit' },
      { key: 'guns', what: 'gunRoom', x: 13, y: 4, w: 2, d: 2, turn: 'west', walls: 'rooms', storeys: 1, highM: 14, inside: 'racks behind a grille, a counter' },
    ],
    paths: [[[7, 2], [7, 3], [7, 4], [7, 5], [6, 5]], [[7, 2], [8, 2], [9, 2], [10, 2], [11, 2], [12, 2], [13, 2], [14, 2], [15, 2], [16, 2]]],
    lanes: [],
    ride: null,
    jeepGate: [[10, 6], [11, 6]],
    pens: [],
  },
  /** The gorge with its ledges and its hatch, four rocks at its corners with a mast on each, and the net between them (R275). */
  aviary: {
    halt: { x: 14, y: 18, turn: 'north' },
    keepers: { x: 12, y: 0, turn: 'south' },
    control: null,
    pieces: [
      { key: 'gorge', what: 'gorge', x: 9, y: 5, w: 8, d: 3, turn: 'south', walls: 'solid', storeys: 3, highM: -27, inside: "ledges with nests, the keepers' ramp down the north wall, a round steel hatch at its foot" },
    ],
    paths: [[[15, 17], [15, 16], [15, 15], [15, 14], [15, 13]]],
    lanes: [[[13, 2], [13, 3], [13, 4]]],
    ride: null,
    jeepGate: null,
    pens: [],
    net: { rocks: [[8, 4], [17, 4], [8, 8], [17, 8]], masts: [[8, 4], [17, 4], [8, 8], [17, 8]], flyers: 2 },
  },
  /**
   * The nursery yard in the middle with the guests' walk round its rail, and three long houses that run out from it as
   * the arms of a wheel: each is a wall no animal sees through (sight.ts), so the ground between them lies in rooms.
   */
  hatchery: {
    halt: { x: 0, y: 9, turn: 'east' },
    keepers: { x: 23, y: 7, turn: 'east' },
    control: null,
    pieces: [
      { key: 'nestsA', what: 'nestHouse', x: 12, y: 1, w: 2, d: 6, turn: 'east', walls: 'rooms', storeys: 1, highM: 22, inside: 'five nests as wide as a room down a boarded aisle, a lamp on an arm over each, doors on one side, the roof open along its length' },
      { key: 'nestsB', what: 'nestHouse', x: 18, y: 9, w: 6, d: 2, turn: 'south', walls: 'rooms', storeys: 1, highM: 22, inside: 'five nests as wide as a room down a boarded aisle, a lamp on an arm over each, doors on one side, the roof open along its length' },
      { key: 'nestsC', what: 'nestHouse', x: 15, y: 13, w: 2, d: 6, turn: 'east', walls: 'rooms', storeys: 1, highM: 22, inside: 'five nests as wide as a room down a boarded aisle, a lamp on an arm over each, doors on one side, the roof open along its length' },
      { key: 'incubator', what: 'incubator', x: 14, y: 4, w: 3, d: 3, turn: 'south', walls: 'rooms', storeys: 1, highM: 24, inside: 'six tables of eggs under lamps, glass from the knee up, a wall of drawers, a sink, one pair of doors' },
      { key: 'nursery', what: 'nursery', x: 12, y: 8, w: 5, d: 4, turn: 'south', walls: 'rail', storeys: 0, highM: 3, inside: 'a low rail, a pond a hand deep, a sleeping hut one crawls into, a ball higher than a man, two logs, a row of bowls' },
      { key: 'silo', what: 'silo', x: 13, y: 13, w: 2, d: 2, turn: 'west', walls: 'solid', storeys: 3, highM: 46, inside: 'feed to the roof, a ladder up the outside, a chute at the foot, the head of a chick on top' },
    ],
    paths: [[[2, 10], [3, 10], [4, 10], [5, 10], [6, 10], [7, 10], [8, 10], [9, 10], [10, 10], [11, 10], [11, 9], [11, 8], [11, 7], [12, 7], [13, 7], [14, 7], [15, 7], [16, 7], [17, 7], [17, 8], [17, 9], [17, 10], [17, 11], [17, 12], [16, 12], [15, 12], [14, 12], [13, 12], [12, 12], [11, 12], [11, 11]]],
    lanes: [],
    ride: null,
    jeepGate: null,
    pens: [{ species: 'stegosaurus', x: 18, y: 2, turn: 'north' }],
  },
  // Bare ground: the road's end, and the first yard of the keepers. What stands there besides is the player's.
  high: { halt: { x: 14, y: 18, turn: 'north' }, keepers: { x: 19, y: 18, turn: 'north' }, control: null, pieces: [], paths: [], lanes: [], ride: null, jeepGate: null, pens: [] },
  woods: { halt: { x: 14, y: 18, turn: 'north' }, keepers: { x: 9, y: 18, turn: 'north' }, control: null, pieces: [], paths: [], lanes: [], ride: null, jeepGate: null, pens: [] },
  townroad: { halt: { x: 14, y: 0, turn: 'south' }, keepers: { x: 19, y: 0, turn: 'south' }, control: null, pieces: [], paths: [], lanes: [], ride: null, jeepGate: null, pens: [] },
  resort: {
    halt: { x: 4, y: 0, turn: 'south' }, keepers: { x: 17, y: 0, turn: 'south' }, control: null, paths: [[[5, 2], [6, 2], [7, 2], [7, 3], [7, 4]]], lanes: [], ride: null, jeepGate: null, pens: [],
    pieces: [{ key: 'hotel', what: 'hotel', x: 4, y: 3, w: 3, d: 3, turn: 'east', walls: 'rooms', storeys: 3, highM: 36, inside: 'a lobby, a kitchen, corridors of rooms, shutters' }],
  },
}

/** An area by what stands in it: the area itself and never its id alone, for that knows only the plan of its kind and not where his house was fitted (`site` is asked for nothing else). */
export interface Hearted { readonly id: HeartId; readonly site: object; /** As it was fitted onto his squares (squares/heart.ts); absent: its kind's own, on a whole block. */ readonly heart?: HeartSpec }
/** The heart an area has: its kind's. */
export const heartOf = (a: Hearted): HeartSpec => a.heart ?? HEART[kindOf(a.id)]

/** What each area's land is made of, drawn by the seed round the heart (land.ts). */
export const LAND: Readonly<Record<Kind, { readonly crags?: readonly [number, number]; readonly stream: boolean; readonly pools: readonly [number, number]; readonly woods: readonly [number, number]; readonly ridges: readonly [number, number] }>> = {
  landing: { stream: false, pools: [2, 3], woods: [3, 4], ridges: [1, 2] },
  stables: { stream: true, pools: [0, 1], woods: [3, 5], ridges: [0, 1] },
  safari: { stream: false, pools: [2, 3], woods: [2, 3], ridges: [2, 3] },
  // `crags`: rocks that stand alone or in twos and threes, a mast's reach apart, for the net (R275).
  aviary: { crags: [13, 16], stream: false, pools: [3, 4], woods: [2, 3], ridges: [0, 0] },
  hatchery: { stream: false, pools: [1, 2], woods: [4, 6], ridges: [1, 2] },
  high: { crags: [7, 10], stream: false, pools: [1, 2], woods: [1, 2], ridges: [3, 5] },
  woods: { stream: true, pools: [1, 2], woods: [8, 11], ridges: [0, 1] },
  townroad: { stream: false, pools: [2, 3], woods: [2, 4], ridges: [0, 1] },
  resort: { stream: false, pools: [2, 3], woods: [2, 4], ridges: [0, 0] },
}

/** Sound that carries: beds and pens near it are worth less (R252). Cells, on the larger axis. */
export const LOUD = {
  /** From the airstrip, by day the planes; from a range hunters shoot in. */
  strip: 4,
  guns: 5,
  /** Rooms let in a resort that hears it, and the guests a pen that hears it draws. */
  roomsLet: 0.5,
  penDraw: 0.6,
  /** Beside the runway the other half are let as well, all of them at this share of the price, to people who love planes, where he says so (D352). */
  spottersPay: 0.5,
} as const

/** A resort: a square of cells with a door, on the path (07 rule 7: 40 beds, $12M). */
export const RESORT = {
  side: 3,
  beds: 40,
  priceM: 12,
  upkeepM: 0.9,
  /** A resort whose front looks on something within this many cells: water, a range with animals, or a pen seen. */
  viewCells: 3,
  /** What a guest pays for the night, as he sets out in the morning, and more for each different thing it looks on, up to `viewsMost`. */
  roomM: 0.27,
  viewM: 0.032,
  viewsMost: 3,
} as const

/** The hotel that comes with the landing: smaller rooms beside the strip. */
export const HOTEL = { beds: 40 } as const

/** Planes: seats, for all who are on the island, and the larger ones. [07] */
export const PLANES = { seats: 90, bigger: [{ seats: 180, priceM: 16 }, { seats: 340, priceM: 28 }, { seats: 520, priceM: 46 }, { seats: 760, priceM: 70 }] } as const

/** Pens: guests a day, the zoo's over `per` (they come by plane now, and pay for it); what a guest pays to look, $M. */
export const PEN = { per: 20, feeM: 0.063, upkeepM: { small: 0.15, large: 0.3, rex: 1.1 } } as const

/**
 * What a ride gives the place it stands in, besides those who come to ride it (R358). A resort that looks out on one lets its rooms for more, as
 * for an animal (RESORT.viewM). And a place is known for the best of its rides: of those a long road keeps away it brings back `knownBy` for
 * each guest who rides, at most `knownMost`. [tools/areas/rides.ts]
 */
export const RIDES_GIVE = { knownBy: 0.05, knownMost: 0.5 } as const

/**
 * An animal costs more for each of its kind on the island already, this share of its price each, and a resort `resortM`
 * more for each one built: "dinosaur eggs are expensive and you're not the only dinosaur park around!" (the owner). It
 * keeps the island's animals many kinds, and its money worth something late. [07: ISLAND_EGGS, by the head]
 *
 * And an area costs `areaM` more for each bought before it (R281), as the owner said of the ground toward the
 * town: "it costs more as the areas become more inhabited". So which comes next is a player's taste (R276), and when it comes is spread over the hour.
 */
export const DEARER = { animal: 0.35, resortM: 3, areaM: 14 } as const

/** Open range: ground the player fences and stocks (R253). */
export const RANGE = {
  /** $M for one side of a cell fenced (24 m). */
  fenceM: 0.12,
  /** Fewest cells a range may have, and most ranges in an area. */
  least: 12,
  most: 3,
  /** Small plant-eaters an open cell feeds, by the area's land; a cell of forest feeds `forest` and hides `cover`. */
  feeds: { shore: 0.45, meadow: 0.8, plain: 0.7, cliff: 0.3, high: 0.4, forest: 0.4 } as Readonly<Record<AreaSpec['land'], number>>,
  forest: 0.4,
  cover: 0.25,
  /** With water in it or along its fence it feeds this many times as much. */
  water: 1.3,
  upkeepM: 0.5,
  /** Guests a head draws over the fence, by jeep and hunting; heads of one kind counted at most `countMost`. [07: draw a head] */
  countMost: 14,
  look: 0.35,
  drive: 0.8,
  /** A jeep drive wants room: under `roomCells` the drive draws its share of them. */
  roomCells: 80,
  driveFeeM: 0.21,
  lookFeeM: 0.045,
  /** Hunters a day in a range set to hunting, for each head above the keep they may shoot, at most `huntersMost`. */
  huntersMost: 8,
  /** What a kill pays, of 07's price for the head (a raptor $4M). */
  killShare: 0.35,
  /** A herd whose two founders gave it two colours draws this many times as much (R290). */
  newCoat: 1.25,
  /** The keep's suggestion: one hunter for this many small heads the range feeds. [07: 10] */
  keepDiv: 10,
  keepLeast: 2,
} as const

/** What a lot of each kind holds; its price is PREY/HUNTER eggM a head (island.ts). [07] */
export const LOTS: readonly { readonly kind: PreyKind | HunterKind; readonly heads: number; /** Sold only where one of the player's own leads a herd of them (R310): no dealer has a herd of these. */ readonly led?: true }[] = [
  { kind: 'gallimimus', heads: 12 },
  { kind: 'triceratops', heads: 4 },
  { kind: 'stegosaurus', heads: 4, led: true },
  { kind: 'diplodocus', heads: 2, led: true },
  { kind: 'velociraptor', heads: 4 },
  { kind: 'dilophosaurus', heads: 4 },
  // For the big game hunter (R281): one, among large plant-eaters, and only where the jeeps go.
  { kind: 'tyrannosaurus', heads: 1 },
]

/** The riding loop (R252). */
export const RIDE = {
  /** $M a cell of loop. */
  cellM: 0.12,
  /** A loop shorter than this is no ride; one this long is long enough for its full worth. */
  least: 14,
  full: 40,
  /** What it passes counts once, within this many cells of it. */
  sightCells: 2,
  /** Riders a day who want it: `base` for a loop, and `sight` more for each different sight, at most `sightsMost`. */
  base: 6,
  sight: 5,
  sightsMost: 8,
  /** A place where a path or a lane crosses it takes this share of its riders. */
  crossing: 0.12,
  feeM: 0.08,
  sightFeeM: 0.02,
  upkeepM: 0.35,
  /** Which animals carry riders, and how many a day one carries, within `reach` lane steps of the keepers' yard. */
  saddles: { gallimimus: 8, stegosaurus: 10, triceratops: 14, diplodocus: 26 } as Readonly<Partial<Record<SpeciesId, number>>>,
  reach: 12,
  /** More riders on one gentle all through, and on one big all over; a small one carries as many fewer. */
  gentle: 0.4,
  big: 0.3,
} as const

/**
 * The cliffs' net and what flies in it (R275). A mast stands on rock, `reach` squares from another at most; each square
 * the net newly covers is paid for. What it covers is safe and dark: a pen under it lets nothing out, frightens nobody,
 * and draws `dark` of its guests. A pteranodon wants `room` squares.
 */
export const NET = {
  mastM: 2, cellM: 0.12, reach: 11, mastsMost: 14, mastBack: 0.5,
  room: 7, flyersMost: 14, flyerM: 3, flyerDearer: 0.09, flyerBack: 0.5,
  lookoutSide: 2, lookoutM: 4, lookoutsMost: 6,
  /** A lookout sees this many squares off. */
  sees: 9,
  /** A straight way this long is a glide, and this many fly as a flock. */
  glide: 16, flock: 10,
  /** Guests a day for one seen by all, and more for each thing guests see them do; past `full` each counts `moreCount`. */
  draw: 1.4, showDraw: 0.8, full: 8, moreCount: 0.6,
  feeM: 0.054, showFeeM: 0.022,
  dark: 0.5,
  upkeepM: { cell: 0.01, flyer: 0.17, lookout: 0.35 },
} as const

/** The road from the beds to an area: the share of guests who go, by roads between (0: they sleep there). */
export const ROAD = {
  share: [1, 0.85, 0.65, 0.5, 0.4] as const,
  /** Roads between, for those the rooms nearest by cannot hold. */
  unhoused: 2,
} as const

/** The rating of an area, 0 to 10, and the guests it lets come ("most comfortable between 3 and 7", the owner). [07 rule 10] */
export const RATING = {
  base: 4,
  loose: -2,
  manyLoose: -1,
  many: 10,
  wireHunter: -1,
  wireHunterMost: -2,
  station: [3, 2] as const,
  control: 1,
  comfort: [0.35, 0.5, 0.7, 0.95, 1, 1, 1, 0.95, 0.85, 0.75, 0.65] as const,
} as const

/** What it costs to hold the island. "And then there's the base lease for the island--you didn't think it was free, did you?" (the owner) */
export const HOLD = {
  /** The lease: so much a day, and a share of what the island takes over `clearM`, so that money still counts when the island is large. */
  leaseM: 1, clearM: 22, leaseShare: 0.3,
  /** And a larger share of what it takes over `richM` (R281): the island of an hour's end took in more in a day than anything on it cost. */
  richM: 80, richShare: 0.55,
  areaM: 0.5, strips: 0.5, yard: 0.6, armoury: 0.6,
  /** The men of a guard station (R373). With a strong fence round every animal (frontBack.ts FB_FENCE.dayM) about a twentieth of a day's takings. [measured: tools/play/wise/isle.ts] */
  station: 0.5,
  /** The vet, for each animal no keeper feeds. [zoo: RUN_KEEPERS.vetM] */
  vetM: 0.7,
} as const

/**
 * The bank: it lends in steps, more once each letter is met, for a share a day of what is owed. So a player who sees a
 * place builds it now and pays for the hurry, in place of watching the money come in. Bills never take the cash more than
 * `owedMostM` under nothing: what is over that nobody is paid, so a poor day is never the end (the bank, or an animal sold, brings it back).
 */
export const LOAN = { stepM: 10, owedMostM: 10, mostM: [40, 50, 60, 80, 100] as const, /** Or once so many guests have been here on one day: it was the letters' own numbers (R378). */ guests: [40, 100, 140, 165] as const, dayShare: 0.035 } as const

/**
 * What he gave in the zoo's last year turns up (given.ts): the first on this many days after the landing, then one every so many. The film's star is
 * talked of, a share more guests, going back to nothing over `days`: it was worth $2M in the zoo, and is no more here. [the session's]
 */
export const GIVEN = { first: 2, every: 2, film: { share: 0.035, days: 2 } } as const

/** What opening an animal's crate costs, $M. What the landing starts with is in data/theMove.ts (LANDING). */
export const MOVE_IN = { crateM: 1 } as const

/**
 * The island's month (R272, R441). The clock and its three speeds are the zoo's (data/running.ts RUN_CLOCK); here is what comes
 * along it on the island. Its guests leave their beds at one steady rate, each once a month, and what it costs runs out tick by tick.
 */
export const ISLE_MONTH = {
  /** The planes land at these shares of the month, evenly, and each brings the guests on the island this share of the way to those who would come now. */
  planes: [1 / 6, 1 / 2, 5 / 6],
  lands: 0.6,
  /**
   * What comes once a month, each at a moment of its own, a share of the month: nothing on the first. `greets`: one of the men says good morning;
   * `crew`: they go to their posts, and the stone is offered no longer; `host`: the hotel manager looks to seats and beds, and `planes` he ordered are paid;
   * `writes`: whoever has seen a lost one, or was sent for it; `herds`: they breed, eat and starve; `party`: somebody writes who wants something else than guests;
   * `given`: word of what he gave away; `orders`: a new one on the board; `guns`: the hunters go out; `record`: the Book of Records, if it may write;
   * `seat`: one of the men tells him of his ride.
   */
  when: { greets: 0.04, crew: 0.06, host: 0.1, writes: 0.2, planes: 0.24, party: 0.3, herds: 0.38, given: 0.45, orders: 0.56, guns: 0.62, record: 0.7, seat: 0.76 },
  /** Months from a letter decided to the next, and from a heart's wish met to its next. */
  post: 0.35,
  /** A guest would like to see this many things in a visit: drawn from these. */
  wants: [2, 3, 3, 4, 4, 5],
  /** Parties a jeep yard or a riding yard takes out at once. */
  aboard: 40,
  /** Parties at one place along the nursery's rail: two rows of five. */
  atRail: 10,
} as const

/**
 * The letters: guests in beds, within `days` of the day it is opened. [07 rule 9, dates from the last letter] Since R378 these are the least a letter asks: what it does ask
 * is set as it is opened (ASK, core/areas/ask.ts).
 */
export type LetterId = 'council' | 'tourism' | 'paper' | 'investors' | 'airline' | 'television' | 'cruise' | 'record'
export const LETTERS: readonly { readonly id: LetterId; readonly ask: number; readonly days: number; readonly paysM: number }[] = [
  { id: 'council', ask: 40, days: 4, paysM: 14 },
  { id: 'tourism', ask: 100, days: 9, paysM: 18 },
  { id: 'paper', ask: 140, days: 9, paysM: 16 },
  // 165 and not 190 (R373): days 5 to 11 were the slack ones, a week at 140 to 190 guests with this letter lying there.
  { id: 'investors', ask: 165, days: 10, paysM: 22 },
  { id: 'airline', ask: 270, days: 12, paysM: 30 },
  // Those of the hour's second half (R281): the last is more than any one plane, bed or animal gives.
  { id: 'television', ask: 330, days: 12, paysM: 32 },
  { id: 'cruise', ask: 400, days: 14, paysM: 38 },
  { id: 'record', ask: 500, days: 16, paysM: 50 },
]
/**
 * What a letter asks of one who is ahead (R378). day-3, 2026-12-25: 40, 100, 140 and 165 were each met on the day they came, "they do not move me at all"; of 389 letters of
 * three scripted players none was missed (tools/play/wise/asks.ts). So it goes by what is here as it is opened, and its date is on the strip of days. [measured by the same tool]
 */
export const ASK = {
  /** So many are here with a good beginner, by the day he is on: with no more, the letter is LETTERS' own, with its days. Who has this share more is ahead in full. */
  beginner: { from: 80, aDay: 6.5, ahead: 0.2 },
  /** But never fewer than so many times those who are here: a letter is not met by itself on its first morning. */
  least: 1.1,
  /** Of one who is ahead: so many times those who are here, more while the island is new, in so many days. */
  more: 1.18, new: 0.22, newDays: [4, 7], days: 5,
  /** The landing's own goes by the purse he lands with: over `overM` so many guests for each $M, up to `most`, in so many days. */
  landing: { overM: 75, aM: 1.4, most: 110, days: 5 },
  /** It pays as many times its own as it asks times its own, and `over` times that to whoever is ahead, up to `most` times: it comes later than it did. */
  pays: { over: 1.2, most: 2.4 },
} as const
/**
 * Letters that want something else than more guests (R378, core/areas/parties.ts): one at a time, beside the letter that counts guests, so that two lie there at once that
 * cannot always both be met. day-3 of the wishes: "puzzles, not chores: I like these much better than the guest numbers"; of a class that wanted a rail on the day of his
 * night: "a true dilemma". [the session's; tools/play/wise/asks.ts]
 */
export const OWN_DAY = {
  /** Areas he owns before there may be one. */
  areas: 3,
  /** $M the first time: an animal to go round, a place in the sky, a water with lanterns, the ride that goes last, the posters. The next costs so many times as much. */
  walkM: { foot: { usual: 4, large: 8 }, float: { usual: 8, large: 14 } }, skyM: 5, waterM: 3, rideM: 10, postersM: 10, dearer: 1.5,
  walkers: 8, places: 6,
  /** Months from the one it is named in. Until when it can still be changed, and when it falls in its month: data/running.ts EVENING_TIMES. */
  ahead: [2, 6],
  /** The share more who want to come: once the posters hang, on the day itself for each $M of the first time's prices beside that, and at the most. [tools/play/ownDays.ts] */
  told: 0.02, perM: 0.004, most: 0.6,
  /** Letters. */
  nameMax: 24, wordsMax: 44,
} as const
/** Those who write and want something else than guests. */
export const PARTY = {
  /** The first comes on the morning after so many days, with so many animals standing; the next so many mornings after the last was over; none on a morning that brings a letter. */
  first: 1, animals: 4, every: 2,
  /** What they want in turn: something of his to be seen as it is not seen now, a rail for a day, a quiet island. */
  turns: ['sees', 'rail', 'sees', 'quiet'],
  /**
   * From the second week on (R395) whoever writes for something set by his hand comes with the plane of this number, at noon, on any day after the last was over: the afternoons had nothing (D227). And a day given up
   * where no letter counts pays so much over what it costs.
   */
  late: { plane: 1, quietM: 8 },
  /** For a statue of the one beside the other, where both were to be seen together and he moves neither (D216): this share of what it pays. */
  statue: 0.5,
  /** Seen: days to do it in, and what it pays over what the cheapest way to do it costs, $M; more for each guest there is. */
  sees: { days: 3, overM: 7, guestM: 0.035 },
  /** A rail for a day: what it pays, times what stays away with those who come for it, and a share of what the letter pays whose last day it is, or so much; and the fewest guests it may cost, or nobody asks. */
  rail: { pays: 1.5, letter: 0.2, overM: 4, guests: 4, /** Of those who are here so many more walk by it from the next day on. */ fame: 0.15 },
  /** A quiet island: the share of those who are here that may be, for so many days; it pays what stays away, and this share of what the open letter pays. */
  quiet: { share: 0.75, days: 2, letter: 0.5 },
} as const
export type PartyKind = 'sees' | 'rail' | 'quiet' | 'sets'
/**
 * Letters that remember him (R395). "The same letter with a bigger number, the fourth of its kind. Looked at it, felt nothing" (day-4, who put the game away for good at the seventh);
 * what all three players laughed at and did at once was the forty who came a third time to sing to the same animal. So from the second week on one letter more counts guests and no
 * other does: the Book of Records', and that only once its number could be had. In the place of the rest come those he has done something for, about the same animal, and the three
 * great houses that used to count, about his animals and his rides: each asks for something set by his own hand, and nothing of his has to be moved for it.
 */
export const LETTER_ONCE = {
  /** The first day of the second week; and the share of its number that is here before the Book of Records writes. */
  from: 8, share: 0.6,
} as const
/**
 * R399: who was there. `days`: for how long after a thing what he makes of it is made of it; `waits`: whoever stops at it comes one day after it was set down, or so many less one later;
 * `lamps`: so many round a pen; `bornWithin`: days between the lamp and the shell; `way`: so many squares of a ride in a row, and such a share of it, run where he went, no more than so many of his squares on from one to the next, and so much of its length on in his night; `fellM`, `spotM`: metres.
 */
export const DEEDS = {
  days: { lamp: 10, held: 5, way: 5, fell: 5, home: 5, hatched: 6, led: 1, rode: 1, bottle: 1, dinner: 1, train: 1 },
  waits: 2, keeps: 20, lamps: 3, bornWithin: 3, way: { squares: 14, share: 0.5, step: 3, goes: 0.7 }, fellM: 14, spotM: 32,
} as const
/** R393: how many homes there are for those nobody has a use for (their words: game/areas/nurseUi.ts), by sort, and for an egg; how long after it is grown one goes; how long it has been there before word comes, and the days between two words; so many are remembered. */
export const HOMES = { hunters: 3, others: 6, afterDays: 1, kept: 6 } as const
/**
 * R422: once he has built so many resorts and bought larger planes so often, the hotel manager asks whether he shall see to the seats and the beds; told "later", again after `laterDays`.
 * He orders larger planes once so many have a bed and no seat (`seats`): when they had to bring their price back within twelve days first, everybody who played by rule ended a tenth
 * poorer, for it is the next resort they are bought for. He orders at one moment of the month and pays at a later one (ISLE_MONTH.when), and the plane that lands next is a larger one. What he orders and what he offers leaves half a month's bills in the purse and `keepsM` over it. He speaks of one more resort once so
 * large a share of its beds would be slept in (`fills`), looks at so many places in each area for it, and does not speak of it again for `leftDays` when it was not wanted. [tools/areas/host.ts]
 */
export const HOST = { resorts: 3, planes: 2, laterDays: 3, seats: 1, keepsM: 10, leftDays: 2, fills: 0.3, looks: 30 } as const
/**
 * R408: the share of a month in which one of them stands at a stone or a wreath, and the shorter one of one who works alone; for so many months every month, after that every so many.
 * R412, `hunt`: ticks after an escape is over till the truck is back at their door, and with a road between.
 */
export const CREW = { visits: { from: 0.4, to: 0.72 }, alone: { from: 0.8, to: 0.92 }, daily: 7, every: 3, hunt: { near: 24, road: 60 }, /** R417: from this month after the night on they go on with what they had to say. */ speaks: 4 } as const
/**
 * R409: for how many months after the night's own each lies there; in its last a lorry comes from this share of the month on, one after another so much apart, stands by it so long and so
 * many metres ahead, and tows it at so many metres a month; so many a month, and then two at a time.
 */
export const LITTER = { lies: { helicopter: 2, jeep: 1, tree: 1 }, from: 0.1, apart: 0.07, aMonth: 7, loads: 0.08, stands: 13, metres: 2930, /** So near to a road's middle it lies on it. */ onRoad: 11 } as const
export const SETS = {
  /** How near a thing stands to a pen's fence to be by it, metres; and to the arrivals hall, where people come off the plane. */
  byPenM: 36, byHallM: 130,
  /** How far apart they are set where nobody has an eye for it: the scripted player, and the price. */
  apartM: 18,
  /** Days to do it in; what a letter of somebody he has met pays over its price, $M, and for each guest there is; the days after one was served that he writes again. */
  days: 4, overM: 5, guestM: 0.02, after: 3,
} as const
/** What each asks for who writes a second time, by what he was the first (view/partyWords.ts has the letters): so many of a thing by the pen of the animal it was about. */
export const AGAIN = {
  'water:0': { piece: 'flowers', n: 8 }, 'water:1': { piece: 'statue', n: 1 }, 'water:2': { piece: 'bench', n: 2 },
  'window:0': { piece: 'post', n: 1 }, 'window:1': { piece: 'topiary', n: 3 }, 'window:2': { piece: 'statue', n: 1 },
  'rail:0': { piece: 'trees', n: 6 }, 'rail:1': { piece: 'flowers', n: 6 }, 'rail:2': { piece: 'fountain', n: 1 },
  'loop:0': { piece: 'arch', n: 1 }, 'loop:1': { piece: 'bench', n: 2 }, 'loop:2': { piece: 'stall', n: 1 },
  'day:0': { piece: 'statue', n: 1 }, 'day:1': { piece: 'lamp', n: 4 }, 'day:2': { piece: 'shade', n: 1 }, 'day:3': { piece: 'wall', n: 4 },
  'quiet:0': { piece: 'trees', n: 6 },
} as const satisfies Readonly<Record<string, { readonly piece: SceneryKind; readonly n: number }>>
export type AgainKey = keyof typeof AGAIN
/** The three great houses, in the order they write, and what each pays, $M, for as many guests as `at`: more for more, up to `most` times. */
export const GREAT = {
  television: { piece: 'lamp', n: 5, at: 'pen', paysM: 32 },
  airline: { piece: 'statue', n: 1, at: 'landing', paysM: 30 },
  cruise: { piece: 'ride', n: 1, at: 'pen', paysM: 38 },
} as const satisfies Readonly<Record<string, { readonly piece: SceneryKind | 'ride'; readonly n: number; readonly at: 'pen' | 'landing'; readonly paysM: number }>>
export type GreatKey = keyof typeof GREAT
export const GREAT_PAYS = { at: 270, most: 1.8 } as const
/**
 * R419: a small thing is worth a small thing (areas/worth.ts). Over its price it pays so much, and so much for each guest there is, $M; to one whom the old pay would still help it pays that.
 * [measured by tools/play/wise/worth.ts]
 */
export const SMALL = { overM: 3, guestM: 0.005 } as const

/** How somebody wants to see what is his: it and water out of one window, two out of one, two from one rail, or it from the saddle. */
export type SeenHow = 'water' | 'window' | 'rail' | 'loop'
/**
 * Whoever he said yes to in the zoo's last year and who has turned up here (given.ts) may be the one who writes, once, about the same animal: any of them for its rail, and
 * these for something to be seen, by who asked first of his kind and who after. What moved day-3 most were not asks at all but people who came back (2026-12-26).
 */
export const FRIEND_SEES = {
  sign: [['water', 'window']], film: [['rail'], ['loop']], museum: [[]], class: [['rail', 'loop'], ['water', 'window']], camp: [['loop', 'rail'], ['water']],
} as const satisfies Readonly<Record<string, readonly (readonly SeenHow[])[]>>
/** How soon the island brings the next new thing by itself (core/areas/pace.ts), in months: once the last has been looked at, or where it was not. And from how much money each is spoken of. [guess, from two players' days] */
export const PACE = { looked: 0.32, stood: 0.78, drawingFromM: 16, gondolaFromM: 14, areaOverM: 4, /** Days that somebody out of its shell is news. */ newsDays: 2, /** Clutches laid before the nurse asks what he looks for. */ looksClutches: 10 } as const
/** A letter's date missed: more days once, and less money when it is met; of one that asks more than its own number (ASK) only where no more than `near` of it is wanting. [zoo] */
export const LATE = { days: 2, share: 0.6, near: 0.1 } as const

/** What the people who run each heart ask for, one thing at a time, each a thing to place (wishes.ts). $M when it is done. */
export type WishId =
  | 'quietBeds' | 'roomView' | 'threeStars' | 'tower' | 'threeViews' | 'sixStars'
  | 'saddles' | 'loop' | 'loopWater' | 'loopHunter' | 'loopClear' | 'manySaddles' | 'grandLoop'
  | 'range' | 'prey' | 'hunters' | 'breeding' | 'lodgeBeds' | 'station' | 'greatRange' | 'raptorHeads' | 'rexHead'
  | 'pair' | 'calls' | 'teeth' | 'away' | 'fullYard' | 'rexEgg'
  | 'lookout' | 'dive' | 'flock' | 'cliffBeds' | 'greatNet' | 'allShows'
export const WISHES: Readonly<Record<Kind, readonly { readonly id: WishId; readonly paysM: number }[]>> = {
  landing: [
    { id: 'quietBeds', paysM: 6 },
    { id: 'roomView', paysM: 7 },
    { id: 'threeStars', paysM: 7 },
    { id: 'tower', paysM: 8 },
    { id: 'threeViews', paysM: 8 },
    { id: 'sixStars', paysM: 9 },
  ],
  stables: [
    { id: 'loop', paysM: 6 },
    { id: 'saddles', paysM: 6 },
    { id: 'loopWater', paysM: 6 },
    { id: 'loopClear', paysM: 8 },
    { id: 'loopHunter', paysM: 8 },
    { id: 'manySaddles', paysM: 8 },
    { id: 'grandLoop', paysM: 10 },
  ],
  safari: [
    { id: 'range', paysM: 6 },
    { id: 'prey', paysM: 6 },
    { id: 'hunters', paysM: 6 },
    { id: 'raptorHeads', paysM: 8 },
    { id: 'breeding', paysM: 7 },
    { id: 'lodgeBeds', paysM: 7 },
    { id: 'station', paysM: 6 },
    { id: 'greatRange', paysM: 10 },
    { id: 'rexHead', paysM: 50 },
  ],
  aviary: [
    { id: 'lookout', paysM: 6 },
    { id: 'dive', paysM: 7 },
    { id: 'flock', paysM: 9 },
    { id: 'cliffBeds', paysM: 9 },
    { id: 'greatNet', paysM: 10 },
    { id: 'allShows', paysM: 14 },
  ],
  hatchery: [
    { id: 'pair', paysM: 6 },
    { id: 'calls', paysM: 7 },
    { id: 'teeth', paysM: 9 },
    { id: 'away', paysM: 8 },
    { id: 'fullYard', paysM: 10 },
    { id: 'rexEgg', paysM: 24 },
  ],
  // Nobody runs these but the player.
  high: [], woods: [], townroad: [], resort: [],
}
export const WISH = { loopCells: 24, loopSights: 4, rangeCells: 40, saddled: 3, stars: 3, preyHeads: 24, views: 2, viewsMore: 3, starsMore: 6, manyRiders: 50, grandSights: 7, rating: 5, greatCells: 150, callers: 2, away: 3, raptorHeads: 10, netCells: 150, shows: 5, young: 6 } as const

/** Small breaks on the island (R273). When one comes is the animals' unrest (data/breaks.ts); how it goes is the control screen's (data/control.ts). */
export const ISLE_ESCAPE = {
  /** Seconds the nearest team drives for each road between its station and an area that has none, before it is at the halt. */
  roadSeconds: 24,
} as const

/** Places on the wild ground between the areas where one that got away is seen (R331), metres. Nobody owns them. */
export type SpotId = 'lake' | 'road' | 'beach' | 'rocks' | 'woods' | 'town'
export const SPOTS: readonly { readonly id: SpotId; readonly x: number; readonly z: number }[] = [
  { id: 'lake', x: 1170, z: 1080 }, { id: 'road', x: 1000, z: 1230 }, { id: 'beach', x: 520, z: 1860 }, { id: 'rocks', x: 1110, z: 90 }, { id: 'woods', x: 2290, z: 620 }, { id: 'town', x: 2370, z: 1240 },
]
/**
 * One of the island's own that got away through a gate (R331): months until somebody sees it and writes, and what
 * fetching it costs ($M, and a share of its kind's price). `comes`: how often it is brought home, by its nature; oftener by
 * `learns` for each time it was tried before. The men are back the month after. [guess]
 */
export const LOST = {
  seenAfter: [2, 3], fetchM: 2, fetchShare: 0.1, comes: { grazer: 0.8, runner: 0.7, hunter: 0.65, tyrant: 0.5 }, learns: 0.15,
} as const

/**
 * The big one (R274; docs/design/13-the-park-builder.md, "When it comes"). Not before this month on the island, nor before animals live in so many areas
 * and so many kinds of them hunt. Then a count nobody hears of runs to `count`, and it comes in the month after.
 */
export const BIG_ONE = {
  from: 12,
  areas: 4,
  kinds: 2,
  count: 36,
  /** What each month adds, by the middle one of the areas' ratings: careless below the first of `safe` (hunters behind plain wire), kept very safe from the second on (two stations). */
  aMonth: { careless: 12, usual: 6, safe: 1 },
  safe: [4, 8],
  /** The moment of its month it comes at, drawn between these shares of it: nothing announces it. */
  moment: [0.15, 0.9],
  /** It comes by daylight, which goes in so many ticks: from the last hour that is day to the first that is night. (the owner, 2026-12-27: no night of its own in the builder; 13: "in daylight that goes in seconds") */
  goes: { ticks: 45, hours: [17, 24] },
} as const

/** The morning after it: guests who are still there, the letter's days given back, and what people say, for so many days. */
export const MORNING = { guests: 0.25, days: 3, talk: -0.35, talkDays: 3 } as const
