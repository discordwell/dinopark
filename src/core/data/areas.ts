/**
 * The island's areas (docs/design/10 section 7, round-12/areas.md; R251 to R254): an island of nine areas joined by
 * roads, each as large as the zoo's whole site and built with the zoo's hands, each round a heart that comes with it.
 * Every number of it, the island's plan and the three hearts that are built, as data. Read by src/core/areas only, and
 * by its screen. Behind `?areas=1`; the island of squares (island.ts) is untouched.
 *
 * A number is a [guess] unless it says otherwise: [07] kept from docs/design/07-island.md, [zoo] the zoo's own
 * (frontBack.ts), [tuned] set from tools/areas/table.ts (docs/design/round-12/areas.md prints the runs).
 */
import type { SpeciesId } from '../../contract/park.ts'
import type { Turn } from '../frontback/park.ts'
import type { HunterKind, PreyKind } from './island.ts'
// The hatchery's own numbers are the island's rules too: a save carries their stamp with the rest (save.ts).
export { HATCHERY } from './hatchery.ts'

/** The edition of the rules in src/core/areas: one more whenever a rule's code changes what a save plays. */
export const AREAS_EDITION = 1

/** The hearts that are built; the other areas are on paper (areas.md) and wild on the island. */
export type HeartId = 'landing' | 'stables' | 'safari' | 'aviary' | 'hatchery'
export const HEARTS: readonly HeartId[] = ['landing', 'stables', 'safari', 'aviary', 'hatchery']
export type AreaId = HeartId | 'high' | 'woods' | 'lake' | 'townroad'

export interface AreaSpec {
  readonly id: AreaId
  /** Its name on the island, plain words. */
  readonly name: string
  /** The north-west corner of its site on the island, metres. A site is 720 by 480. */
  readonly x: number
  readonly z: number
  /** What buying it costs with its heart, $M; null: not for sale (its heart is on paper). */
  readonly priceM: number | null
  /** The areas a road runs to. */
  readonly roads: readonly AreaId[]
  /** The land's look and what an open cell of it feeds (RANGE.feeds). */
  readonly land: 'shore' | 'meadow' | 'plain' | 'cliff' | 'high' | 'forest'
}

/**
 * The plan: nine sites with wild land between them, the landing on the west shore, the town past the east one ("you
 * basically start 3/4 of the way across the island from the one town", the owner).
 */
export const AREAS: readonly AreaSpec[] = [
  { id: 'aviary', name: 'The cliffs', x: 240, z: -40, priceM: 36, roads: ['landing', 'high'], land: 'cliff' },
  { id: 'high', name: 'The high land', x: 1090, z: 0, priceM: null, roads: ['aviary', 'stables', 'woods'], land: 'high' },
  { id: 'woods', name: 'The old woods', x: 1930, z: -60, priceM: null, roads: ['high', 'hatchery'], land: 'forest' },
  { id: 'landing', name: 'The landing', x: 0, z: 570, priceM: 0, roads: ['aviary', 'stables', 'safari'], land: 'shore' },
  { id: 'stables', name: 'The stables', x: 880, z: 640, priceM: 30, roads: ['landing', 'high', 'hatchery', 'lake'], land: 'meadow' },
  { id: 'hatchery', name: 'The hatchery', x: 1750, z: 560, priceM: 38, roads: ['stables', 'woods', 'townroad'], land: 'meadow' },
  { id: 'safari', name: 'The open range', x: 180, z: 1190, priceM: 44, roads: ['landing', 'lake'], land: 'plain' },
  { id: 'lake', name: 'The lake', x: 1040, z: 1260, priceM: null, roads: ['safari', 'stables', 'townroad'], land: 'meadow' },
  { id: 'townroad', name: 'The town road', x: 1880, z: 1170, priceM: null, roads: ['lake', 'hatchery'], land: 'shore' },
]
export const areaSpec = (id: AreaId): AreaSpec => AREAS.find((a) => a.id === id)!
/** The town, past the park's gate: where its middle stands, metres, and the area the road to it leaves from. */
export const TOWN = { x: 2850, z: 880, from: 'hatchery' as AreaId } as const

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

export const HEART: Readonly<Record<HeartId, HeartSpec>> = {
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
    pens: [{ species: 'gallimimus', x: 13, y: 6, turn: 'north' }],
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
}

/** What each area's land is made of, drawn by the seed round the heart (land.ts). */
export const LAND: Readonly<Record<HeartId, { readonly crags?: readonly [number, number]; readonly stream: boolean; readonly pools: readonly [number, number]; readonly woods: readonly [number, number]; readonly ridges: readonly [number, number] }>> = {
  landing: { stream: false, pools: [2, 3], woods: [3, 4], ridges: [1, 2] },
  stables: { stream: true, pools: [0, 1], woods: [3, 5], ridges: [0, 1] },
  safari: { stream: false, pools: [2, 3], woods: [2, 3], ridges: [2, 3] },
  // `crags`: rocks that stand alone or in twos and threes, a mast's reach apart, for the net (R275).
  aviary: { crags: [13, 16], stream: false, pools: [3, 4], woods: [2, 3], ridges: [0, 0] },
  hatchery: { stream: false, pools: [1, 2], woods: [4, 6], ridges: [1, 2] },
}

/** Sound that carries: beds and pens near it are worth less (R252). Cells, on the larger axis. */
export const LOUD = {
  /** From the airstrip, by day the planes; from a range hunters shoot in. */
  strip: 4,
  guns: 5,
  /** Rooms let in a resort that hears it, and the guests a pen that hears it draws. */
  roomsLet: 0.5,
  penDraw: 0.6,
} as const

/** A resort: a square of cells with a door, on the path (07 rule 7: 40 beds, $12M, $0.6M a month). */
export const RESORT = {
  side: 3,
  beds: 40,
  priceM: 12,
  upkeepM: 0.6,
  /** A resort whose front looks on something within this many cells: water, a range with animals, or a pen seen. */
  viewCells: 3,
  /** What a room pays a guest a month, and more for each different thing it looks on, up to `viewsMost`. */
  roomM: 0.15,
  viewM: 0.018,
  viewsMost: 3,
} as const

/** The hotel that comes with the landing: smaller rooms beside the strip. */
export const HOTEL = { beds: 40 } as const

/** Planes: seats a month, and the second plane. [07] */
export const PLANES = { seats: 90, bigger: [{ seats: 180, priceM: 16 }, { seats: 340, priceM: 28 }] } as const

/** Pens: guests a month at the zoo's guests a day over `per`; what a guest pays to look, $M. */
export const PEN = { per: 20, feeM: 0.035, upkeepM: { small: 0.1, large: 0.2, rex: 0.7 } } as const

/**
 * An animal costs more for each of its kind on the island already, this share of its price each, and a resort `resortM`
 * more for each one built: "dinosaur eggs are expensive and you're not the only dinosaur park around!" (the owner). It
 * keeps the island's animals many kinds, and its money worth something late. [07: ISLAND_EGGS, by the head]
 */
export const DEARER = { animal: 0.35, resortM: 3 } as const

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
  upkeepM: 0.3,
  /** Guests a head draws over the fence, by jeep and hunting; heads of one kind counted at most `countMost`. [07: draw a head] */
  countMost: 14,
  look: 0.35,
  drive: 0.8,
  /** A jeep drive wants room: under `roomCells` the drive draws its share of them. */
  roomCells: 80,
  driveFeeM: 0.12,
  lookFeeM: 0.025,
  /** Hunters a month in a range set to hunting, for each head above the keep they may shoot, at most `huntersMost`. */
  huntersMost: 8,
  /** What a kill pays, of 07's price for the head (a raptor $4M). */
  killShare: 0.35,
  /** The keep's suggestion: one hunter for this many small heads the range feeds. [07: 10] */
  keepDiv: 10,
  keepLeast: 2,
} as const

/** What a lot of each kind holds; its price is PREY/HUNTER eggM a head (island.ts). [07] */
export const LOTS: readonly { readonly kind: PreyKind | HunterKind; readonly heads: number }[] = [
  { kind: 'gallimimus', heads: 12 },
  { kind: 'triceratops', heads: 4 },
  { kind: 'velociraptor', heads: 4 },
  { kind: 'dilophosaurus', heads: 4 },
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
  /** Riders a month who want it: `base` for a loop, and `sight` more for each different sight, at most `sightsMost`. */
  base: 6,
  sight: 5,
  sightsMost: 8,
  /** A place where a path or a lane crosses it takes this share of its riders. */
  crossing: 0.12,
  feeM: 0.045,
  sightFeeM: 0.011,
  upkeepM: 0.2,
  /** Which animals carry riders, and how many a month one carries, within `reach` lane steps of the keepers' yard. */
  saddles: { gallimimus: 8, stegosaurus: 10, triceratops: 14, diplodocus: 26 } as Readonly<Partial<Record<SpeciesId, number>>>,
  reach: 12,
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
  /** Guests a month for one seen by all, and more for each thing guests see them do; past `full` each counts `moreCount`. */
  draw: 1.4, showDraw: 0.8, full: 8, moreCount: 0.6,
  feeM: 0.03, showFeeM: 0.012,
  dark: 0.5,
  upkeepM: { cell: 0.006, flyer: 0.1, lookout: 0.2 },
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
  /** The lease: so much a month, and a share of what the island takes over `clearM`, so that money still counts when the island is large. */
  leaseM: 1, clearM: 12, leaseShare: 0.3,
  areaM: 0.5, strips: 0.6, station: 0.4, yard: 0.4, armoury: 0.4,
} as const

/**
 * The bank: it lends in steps, more once each letter is met, for a share a month of what is owed. So a player who sees a
 * place builds it now and pays for the hurry, in place of watching the money come in.
 */
export const LOAN = { stepM: 10, mostM: [20, 40, 60, 80, 100] as const, monthShare: 0.02 } as const

/** What the landing takes from the zoo's money, and the crate's opening. [07: $35M] */
export const MOVE_IN = { landingM: 35, leastM: 26, crateM: 1 } as const

/** Breakouts: the zoo's chance a day, this many times over a month. [zoo] */
export const BREAKOUT = { months: 1.2 } as const

/** The clock (R254): days in a month, seconds of the wall clock a day takes at speed 1, and the speeds. */
export const CLOCK = {
  days: 30,
  daySeconds: 2,
  speeds: [1, 2, 4] as const,
  /** Guests on the island move this share of the way each day to the guests who would come now. */
  fill: 0.09,
} as const

/** The letters: guests in beds a month, within `months` of the day it is opened. [07 rule 9, dates from the last letter] */
export type LetterId = 'council' | 'tourism' | 'investors' | 'airline'
export const LETTERS: readonly { readonly id: LetterId; readonly ask: number; readonly months: number; readonly paysM: number }[] = [
  { id: 'council', ask: 40, months: 5, paysM: 14 },
  { id: 'tourism', ask: 100, months: 12, paysM: 18 },
  { id: 'investors', ask: 180, months: 16, paysM: 22 },
  { id: 'airline', ask: 270, months: 20, paysM: 30 },
]
/** A letter's date missed: more months once, and less money when it is met. [zoo] */
export const LATE = { months: 3, share: 0.6 } as const

/** What the people who run each heart ask for, one thing at a time, each a thing to place (wishes.ts). $M when it is done. */
export type WishId =
  | 'quietBeds' | 'roomView' | 'threeStars' | 'tower' | 'threeViews' | 'sixStars'
  | 'saddles' | 'loop' | 'loopWater' | 'loopHunter' | 'loopClear' | 'manySaddles' | 'grandLoop'
  | 'range' | 'prey' | 'hunters' | 'breeding' | 'lodgeBeds' | 'station' | 'greatRange'
  | 'pair' | 'calls' | 'teeth' | 'away'
  | 'lookout' | 'dive' | 'flock' | 'cliffBeds'
export const WISHES: Readonly<Record<HeartId, readonly { readonly id: WishId; readonly paysM: number }[]>> = {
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
    { id: 'breeding', paysM: 7 },
    { id: 'lodgeBeds', paysM: 7 },
    { id: 'station', paysM: 6 },
    { id: 'greatRange', paysM: 10 },
  ],
  aviary: [
    { id: 'lookout', paysM: 6 },
    { id: 'dive', paysM: 7 },
    { id: 'flock', paysM: 9 },
    { id: 'cliffBeds', paysM: 9 },
  ],
  hatchery: [
    { id: 'pair', paysM: 6 },
    { id: 'calls', paysM: 7 },
    { id: 'teeth', paysM: 9 },
    { id: 'away', paysM: 8 },
  ],
}
export const WISH = { loopCells: 24, loopSights: 4, rangeCells: 40, saddled: 3, stars: 3, preyHeads: 24, views: 2, viewsMore: 3, starsMore: 6, manyRiders: 50, grandSights: 7, rating: 5, greatCells: 150, callers: 2, away: 3 } as const
