/**
 * Every number of the gondola (notes/design/11-something-to-build.md section 2, R288). The rules that read them live in
 * src/core/frontback/line.ts and src/core/running/ride.ts; the words are src/core/view/lineWords.ts's.
 *
 * A length is in squares (24 m of the walked world), a height in metres of it. [11] is written in the design; everything
 * else is a guess until tools/play/lines.ts or a player has tried it.
 */

/** The colours a part of a line can have: the brochure's own inks, by the name the art keeps them under. */
export const LINE_INKS = ['red', 'gold', 'blue', 'mint', 'cream', 'lime', 'orange', 'sea'] as const
export type LineInk = (typeof LINE_INKS)[number]
/** Letters a line's name has at most: "The Bluebell Line" had been cut to "The Bluebell Lin" at sixteen. */
export const LINE_NAME_MAX = 24
export const LINE_TUNES = ['none', 'waltz', 'march', 'lullaby', 'calypso'] as const
export type LineTune = (typeof LINE_TUNES)[number]
/** Closed cabins come with the line; the others one at a time, by letter (LINE_CABINS). */
export const CABIN_KINDS = ['closed', 'chair', 'glass'] as const
export type CabinKind = (typeof CABIN_KINDS)[number]
/** The round whose letter brings each kind (frontBack.ts ROUNDS): the closed ones with the line, the chairs with the investors, the glass floors only on the island. */
export const CABIN_ROUND: Readonly<Record<CabinKind, number>> = { closed: 1, chair: 2, glass: 3 }

export const LINE = {
  /** It comes with the second letter. [11] */
  round: 1,
  /** Squares a span reaches at most, middle to middle. [11] */
  reach: 8,
  /**
   * And from one high tower to another over a herd's range, where no post stands (R383): far enough to go right over most of them. A cable that long
   * hangs low in the middle, so that the cabins come down to the herd and up again.
   */
  overHerd: 12,
  /**
   * And from one high tower to another over land that is not his, on a line from one zone to another (notes/design/13, "From zone to zone"): two squares of the island and a little. Over
   * his own land such a span is no longer than `reach` in all. Its middle hangs no lower than that of one over a herd.
   */
  beyond: 22,
  /** A station's side. [11] */
  side: 2,
  /** $M: a station, a tower low and high, a square of cable [11]; and a square of one that goes from one zone to another [tools/areas/far-table.ts, 2026-12-29]. */
  priceM: { station: 3, low: 0.5, high: 1, cable: 0.1, farCable: 0.02 },
  /** $M to set a standing tower somewhere else, and a station. */
  moveM: { mast: 0.2, station: 1 },
  /** A line sold, and a piece of one taken down, gives this share of what it cost. [11] */
  sellShare: 0.5,
  /** Metres of cable from the ground at a station and at a tower, low and high; and how far below it a cabin's floor hangs. */
  headM: { station: 10, low: 15, high: 27 },
  hangM: 4,
  /** What the ridge under a tower adds. */
  ridgeM: 6,
  /** Metres the longest span's middle hangs below a straight line; a shorter one by the square of its length. */
  sagM: 5,
  /** Metres a cabin's floor keeps over a roof. */
  clearM: 1,
  /** The least squares of cable a line has. */
  least: 4,
} as const

/** Metres to a roof as a cabin has to clear it: no low cable goes over a house, every high one does. (The plan draws its small houses larger than this.) */
export const ROOF_M = { visitorCenter: 14, lab: 13, yard: 13, station: 14, control: 14, shelter: 16 } as const

export const RIDE_SEES = {
  /** Squares to each side a cabin sees an animal at a low tower's height and at a high one's; between them, between. [11] And what stays where it is: water, trees, rocks, what the player set out for show. */
  live: { near: 2, far: 5 },
  still: { near: 1, far: 2.5 },
  /** Below this height of cable (metres) a cabin passes close. */
  closeM: 20,
  /** What each thing adds to the View, passed close and seen from above. */
  worth: {
    animal: { close: 1.2, far: 0.8 }, herd: { close: 1.6, far: 1.2 }, water: { close: 0.5, far: 0.3 }, woods: { close: 0.3, far: 0.2 }, rocks: { close: 0.3, far: 0.2 },
    fountain: { close: 0.3, far: 0.2 }, arch: { close: 0.3, far: 0.2 }, topiary: { close: 0.3, far: 0.2 }, statue: { close: 0.4, far: 0.3 }, garden: { close: 0.3, far: 0.2 },
  },
  /**
   * What goes about on the island without a pen of its own (R383): a herd on its range, the pack among it, the hunt where the one eats the
   * other; the flock under the cliffs' net, the young in the yard, the riders out on the loop. `full`: heads at which it is all it can be, and
   * `one` the share a single one is of that. A herd is finest from above, a pack from near by. Whoever has it in sight for `long`
   * squares sees all of it, whoever only cuts its corner `glimpse` of that, and whoever never comes right over their ground `beside` of either (over it for
   * `right` squares he has it all); and while they go about under a rider nothing is dull, for `holds` squares. [tools/areas/rides.ts: a coaster round a range had brought 8 guests for $88M, and cabins through nine raptors one (day-4, 2026-12-26)]
   */
  roams: {
    herd: { close: 1.8, far: 2.2, full: 12 }, pack: { close: 2.2, far: 1.8, full: 6 }, hunt: { close: 1.6, far: 1.8, full: 1 },
    flock: { close: 1.6, far: 1.4, full: 8 }, young: { close: 1, far: 0.6, full: 4 }, riders: { close: 0.8, far: 0.6, full: 3 },
    one: 0.5, long: 10, glimpse: 0.5, beside: 0.7, right: 4, holds: 12,
  },
  /**
   * An animal that has a rack, a pool, a shade tree or a post of its own within so many squares of a low cable is looked at
   * there, at its food or its bath, and is worth so much more. Once a pen. [11 section 3: "or under the cable at feeding time"]
   */
  brought: { squares: 1, worth: 0.3 },
  /** The second of a kind, and the rest. [11: "a second of a kind counts half"] */
  again: [1, 0.5, 0.25],
  /** A sight an older line already shows. [11] */
  sold: 0.5,
  /** Keepers' works under a cabin: squares off the line they show at, close and from above; what a house of them takes away, and a lane by the square. */
  works: { near: 0.4, far: 1.4, house: 0.9, lane: 0.2, laneMost: 0.8, throughGlass: 1.5 },
  /** Squares with nothing new before it is dull, and what each one more takes away. [11: five] */
  dullAfter: 5,
  dull: 0.18,
  dullMost: 1,
  /** Ending on the best of them. */
  finale: 0.4,
  most: 10,
} as const

export const RIDE_THRILL = {
  base: 1,
  /** Close over an animal's pen: a hunter, a large hunter, a large plant-eater, any other. */
  over: { hunter: 1.4, largeHunter: 2.4, large: 0.8, other: 0.4 },
  /** A high span of this many squares or more, and what it adds; and each fall from a high tower to a low one. */
  longFrom: 6,
  long: 0.7,
  fall: 0.4,
  /** What the cabin adds. */
  cabin: { closed: 0, chair: 2, glass: 1 },
  most: 10,
} as const

export const RIDE_TASTE = {
  /** Families ride up to about here, the bold from about here; the rest ride anything. [11] */
  families: 4,
  bold: 5,
  /** Between a whole crowd and none of it, about each of the two. */
  soft: 0.6,
  /** Of ten parties: families, the bold, and those who do not mind. */
  share: { families: 0.5, bold: 0.25, any: 0.25 },
} as const

/** Up to this Thrill families love a line, and from this the bold do: what a card says of it, a little inside of where RIDE_TASTE has them come and go. */
export const RIDE_CROWDS = { families: 3.6, bold: 5.4 } as const

export const LINE_DRAW = {
  /** Guests a month for each point of View. [11: about 20; measured by tools/play/lines.ts against the best animal of the same money] */
  aPoint: 22,
  /** The share of a month's seats that are sat in at best: on a line there and back nearly all get on at the end nearer the gate, and cabins come home half empty. */
  full: 0.65,
  /** What fewer or more come at a fare: free, at half its worth and under, at its worth, and at twice it (none). [11] */
  free: 1.2,
  good: 1.1,
  fair: 1,
  /** A line changed so that it shows something new is news for so many months, and draws this much more. [11] */
  newsDays: 3,
  news: 0.15,
  /** $M a ride is worth to a rider, for each point of View and of Thrill. */
  worthM: { view: 0.0008, thrill: 0.0004 },
  /** The fare's steps, $M. */
  fareStepM: 0.001,
  /** $M a month it costs to run: a line, and each cabin. */
  upkeepM: 0.45,
  cabinUpkeepM: 0.03,
  /**
   * A cabin of a line from one zone to another: nothing. It has three times as many as others, for its length, and is ridden by no more people; with the common upkeep hardly one between
   * zones three steps apart ever paid. [tools/areas/far-table.ts, 2026-12-29]
   */
  farCabinUpkeepM: 0,
  /** Three animals of one sort under one line, and a name for it: guests more. */
  theme: 0.1,
  /** On the island, one that came over from the zoo: those who rode it there come for it (R358). [tools/areas/rides.ts] */
  fromZoo: 0.25,
} as const

export const LINE_CABINS = {
  /** Cabins that come with a line, at least and one for so many squares of cable; what one more costs; and the squares each needs to itself. */
  first: 4,
  firstFor: 3,
  priceM: 0.3,
  aCabin: 2,
  /** People a cabin holds. */
  seats: { closed: 8, chair: 4, glass: 6 },
  /** $M to change a line's cabins for another kind, each. */
  kindM: { closed: 0.1, chair: 0.1, glass: 0.4 },
  /** Ticks of the running clock a cabin takes over a square, and stands at a station. */
  ticksACell: 6,
  standTicks: 14,
} as const

export const LINE_CARRIES = {
  /** Steps a ride counts as, wherever it goes: up the stairs, the wait, and down again. [11: "squares ridden cost the legs nothing"] */
  steps: 6,
  /** Ticks a party waits for a cabin before it gives up. */
  patience: 160,
  /** Cabins' worth of people already waiting at which nobody joins them: whoever only wants to get somewhere walks, whoever came to ride comes again. */
  lineFor: { hop: 1.5, tour: 3 },
  /** Ticks somebody who would not wait goes on by foot, before he looks at a gondola again. */
  walksOn: 220,
} as const
