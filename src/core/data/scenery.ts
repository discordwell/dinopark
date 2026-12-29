/**
 * Every number of the player's own scenery (11 section 3, R289, R299 to R301): what each piece is, where it may stand,
 * what it costs and what it does. The rules that read them live in src/core/frontback/pieces.ts, hides.ts and scenery.ts.
 *
 * Tags as in frontBack.ts: [measured] by tools/play/scenery.ts, [guess] nobody measured it.
 */
import type { BuildingKind } from './frontBack.ts'

/** What the player lays himself. The last four stand inside a pen, for its animal. */
export type SceneryKind =
  | 'flowers' | 'hedge' | 'trees' | 'bench' | 'lamp' | 'swing' | 'seesaw' | 'sandpit' | 'wall' | 'stall' | 'fountain' | 'arch' | 'topiary' | 'statue' | 'roof'
  | 'rack' | 'pool' | 'shade' | 'post'
  /** R390: never for sale (GIVEN). */
  | 'stone'
  /** Each is there for one who has something of his own to do (data/folk.ts), and comes to the tray when he builds the first. */
  | 'easel' | 'telescope' | 'bandstand' | 'kites' | 'phone' | 'tap' | 'shelter' | 'cycles' | 'fireplace'

/** Where it stands: on open ground and beside the paving; over a walk; over the works; inside a pen. */
export type SceneryPlace = 'open' | 'walk' | 'works' | 'pen'

export interface ScenerySpec {
  /** $M for one. [guess] */
  readonly priceM: number
  readonly place: SceneryPlace
  /** Spots it takes along its front and from front to back. */
  readonly spots: readonly [number, number]
  /**
   * What of it is solid, in metres: along its front, from front to back, and from what height to what. The day's lines of
   * sight read it, and whoever lays the night over the park can. A `run` is as deep as this and joins what is beside it.
   */
  readonly body: { readonly w: number; readonly d: number; readonly from: number; readonly to: number } | null
  /** Set beside another of its kind it joins on to it: a hedge or a wall straight, at a corner, a tee or a cross; beds and roofs into one field. */
  readonly run?: true
  /** Styles and colours to choose from (the screen's to draw); no number changes with them. */
  readonly looks: number
  readonly inks: number
}

export const SCENERY: Readonly<Record<SceneryKind, ScenerySpec>> = {
  flowers: { priceM: 0.03, place: 'open', spots: [1, 1], body: null, run: true, looks: 1, inks: 6 },
  hedge: { priceM: 0.05, place: 'open', spots: [1, 1], body: { w: 6, d: 2.4, from: 0, to: 2.8 }, run: true, looks: 1, inks: 6 },
  trees: { priceM: 0.1, place: 'open', spots: [1, 1], body: { w: 5.4, d: 5.4, from: 0, to: 9 }, looks: 4, inks: 1 },
  bench: { priceM: 0.05, place: 'open', spots: [1, 1], body: null, looks: 1, inks: 6 },
  lamp: { priceM: 0.08, place: 'open', spots: [1, 1], body: null, looks: 1, inks: 6 },
  swing: { priceM: 0.06, place: 'open', spots: [1, 1], body: null, looks: 1, inks: 6 },
  seesaw: { priceM: 0.05, place: 'open', spots: [1, 1], body: null, looks: 1, inks: 6 },
  sandpit: { priceM: 0.08, place: 'open', spots: [1, 1], body: null, looks: 1, inks: 6 },
  wall: { priceM: 0.15, place: 'open', spots: [1, 1], body: { w: 6, d: 0.8, from: 0, to: 4.6 }, run: true, looks: 3, inks: 6 },
  stall: { priceM: 0.8, place: 'open', spots: [1, 1], body: { w: 5, d: 4, from: 0, to: 4.6 }, looks: 3, inks: 6 },
  fountain: { priceM: 1.2, place: 'open', spots: [2, 2], body: { w: 10, d: 10, from: 0, to: 1.1 }, looks: 2, inks: 6 },
  arch: { priceM: 0.8, place: 'walk', spots: [2, 1], body: null, looks: 2, inks: 6 },
  topiary: { priceM: 0.6, place: 'open', spots: [1, 1], body: { w: 4, d: 5.6, from: 0, to: 6 }, looks: 4, inks: 1 },
  statue: { priceM: 1.5, place: 'open', spots: [2, 2], body: { w: 7, d: 7, from: 0, to: 11 }, looks: 3, inks: 1 },
  stone: { priceM: 0, place: 'open', spots: [1, 1], body: { w: 4.8, d: 2.1, from: 0, to: 2.4 }, looks: 1, inks: 1 },
  roof: { priceM: 0.3, place: 'works', spots: [4, 4], body: { w: 24, d: 24, from: 5.6, to: 6.6 }, run: true, looks: 1, inks: 1 },
  rack: { priceM: 0.2, place: 'pen', spots: [1, 1], body: null, looks: 1, inks: 6 },
  pool: { priceM: 0.4, place: 'pen', spots: [2, 2], body: null, looks: 2, inks: 1 },
  shade: { priceM: 0.15, place: 'pen', spots: [1, 1], body: { w: 7, d: 7, from: 2.6, to: 10 }, looks: 3, inks: 1 },
  post: { priceM: 0.15, place: 'pen', spots: [1, 1], body: null, looks: 2, inks: 1 },
  easel: { priceM: 0.2, place: 'open', spots: [1, 1], body: null, looks: 1, inks: 6 },
  telescope: { priceM: 0.3, place: 'open', spots: [1, 1], body: null, looks: 1, inks: 6 },
  bandstand: { priceM: 0.6, place: 'open', spots: [2, 2], body: null, looks: 1, inks: 6 },
  kites: { priceM: 0.15, place: 'open', spots: [2, 2], body: null, looks: 1, inks: 6 },
  phone: { priceM: 0.1, place: 'open', spots: [1, 1], body: null, looks: 1, inks: 6 },
  tap: { priceM: 0.12, place: 'open', spots: [1, 1], body: null, looks: 1, inks: 6 },
  shelter: { priceM: 0.25, place: 'open', spots: [1, 1], body: null, looks: 1, inks: 6 },
  cycles: { priceM: 0.06, place: 'open', spots: [1, 1], body: null, looks: 1, inks: 6 },
  fireplace: { priceM: 0.08, place: 'open', spots: [1, 1], body: null, looks: 1, inks: 6 },
}
export const SCENERY_KINDS = Object.keys(SCENERY) as SceneryKind[]
/** What nobody can buy, on no list and never new in the morning: it lies in a crate for him, or there is none (R390, areas/stone.ts). */
export const GIVEN: ReadonlySet<SceneryKind> = new Set<SceneryKind>(['stone'])
/** The colour each comes to the hand in, until the player chooses another. */
export const INK_COMES: Readonly<Partial<Record<SceneryKind, number>>> = { hedge: 0, flowers: 2, bench: 1, lamp: 1, swing: 2, seesaw: 5, sandpit: 1, wall: 5, stall: 2, fountain: 5, arch: 2, rack: 2, easel: 5, telescope: 4, bandstand: 2, kites: 2, phone: 2, tap: 5, shelter: 1, cycles: 5, fireplace: 1 }
const CORNERED: ReadonlySet<SceneryKind> = new Set<SceneryKind>(['lamp', 'stall', 'bench', 'swing', 'seesaw', 'sandpit'])
/** R350: whether a lamp, a stall, a bench or a thing to play on takes its colours from the walk it stands by: one he gave a colour of his own keeps it. */
export const takesCorner = (p: { readonly kind: SceneryKind; readonly ink: number }): boolean => CORNERED.has(p.kind) && p.ink === INK_COMES[p.kind]

/**
 * What the zoo has of them from its first animal on, and the order the others come in, one a morning (R309, 11 section 7:
 * "one new thing at a time, each when it first matters"). Three wait until something calls for them, and let the next go
 * first: the rack for the keepers, the wall for the letter that counts what guests see, the roof for a gondola over the
 * works, which comes the moment one looks down on them (src/core/running/shed.ts). On the island all of them are there.
 */
/** The roof is not among them any more, nor on the tray: a tunnel hides the staff paths (2026-12-29). Those that stand stay, and one out of a crate can be set down. */
export const SHED = {
  first: ['flowers', 'hedge', 'trees', 'bench', 'swing', 'seesaw', 'sandpit', 'pool', 'shade', 'post'],
  then: ['lamp', 'rack', 'fountain', 'stall', 'wall', 'statue', 'arch', 'topiary'],
} as const satisfies { first: readonly SceneryKind[]; then: readonly SceneryKind[] }

/** R439: what children play on. */
export const PLAYS = ['swing', 'seesaw', 'sandpit'] as const satisfies readonly SceneryKind[]
export type PlayKind = (typeof PLAYS)[number]
export const isPlay = (kind: SceneryKind): kind is PlayKind => (PLAYS as readonly SceneryKind[]).includes(kind)
/** How they do it (running/playground.ts). [guess] */
export const PLAY = {
  /** How many are on each at once. */
  places: { swing: 2, seesaw: 2, sandpit: 3 } satisfies Record<PlayKind, number>,
  /** Two of those who come together are grown up, and the rest are children: so many of them play, at the most. */
  grown: 2,
  children: 2,
  /** Metres from the middle of a stretch of walk from which a child sees it and runs over the grass to it. */
  reachM: 34,
  /** Ticks of a turn: long enough to see a child go higher, seven seconds at the first speed. */
  ticks: 70,
  /** The longest a child waits for its turn; and so long it would rather wait for a swing than go to something else that is free. */
  waits: 70,
  swingFirst: 12,
  /** Metres from it within which whoever came with the child sits down on a bench. */
  benchM: 20,
} as const
/**
 * R362: what a plate can be screwed to, and the letters it takes. His own words, free, at any hour: in a quiet afternoon he had "no wish I could pay
 * for" (day-2, 2026-12-24). Whoever sits down there or stops to look reads it out.
 */
export const PLATES: ReadonlySet<SceneryKind> = new Set<SceneryKind>(['bench', 'statue', 'fountain', 'arch', 'topiary', 'trees', 'stone'])
/** 44 until 2026-12-27: "She wanted to see the other side. Then she walked home." was cut off at the forty-fourth (day-7, D313). */
export const PLATE_MAX = 72
export const FURNITURE = ['rack', 'pool', 'shade', 'post'] as const satisfies readonly SceneryKind[]
/**
 * On the island a pen's own things cost nothing and are there for looks (D101). There all four of them, $0.9M, brought 0.7 of a guest and $53K a day, one part in two
 * thousand of what the island takes (144 pens measured, 2026-12-26): "the small things of the zoo have become too small", and he left the new pens bare.
 */
export const forLooks = (park: { readonly about?: unknown }, kind: SceneryKind): boolean => park.about !== undefined && (FURNITURE as readonly SceneryKind[]).includes(kind)
/**
 * Where each is set by the button that sets all four at a rail (frontback/furnish.ts), in this order: metres along the rail from its middle, and in from
 * it. What drinks looks over the pool at the people; the tree, the tallest, stands at the side. [guess] And after how many rails furnished by hand there is such a button.
 */
export const FURNITURE_WHERE = {
  pool: { along: 0, inward: 21 },
  rack: { along: 15, inward: 9 },
  post: { along: -15, inward: 9 },
  shade: { along: -21, inward: 21 },
} as const satisfies Record<(typeof FURNITURE)[number], { readonly along: number; readonly inward: number }>
export const FURNISHED_BY_HAND = 2

/** What a piece brings back when it is taken up: all of it on the day it was laid, then half. */
export const SCENERY_SELLS = 0.5

/** What the scenery does for the guests (R300). A kind counts once for a walk, so a heap of them wins nothing. */
export const SCENERY_DOES = {
  /**
   * What is worth seeing from a walk, and the share more it draws to the pens at the end of that walk, each kind once.
   * [measured, tools/play/scenery.ts: at 0.015 all of it paid for itself in two days, where an animal takes five]
   */
  worth: ['fountain', 'arch', 'topiary', 'statue', 'garden'],
  worthShare: 0.01,
  /** It is seen from this many cells of the walk off, if nothing stands between. */
  seenCells: 2,
  /** So many beds of flowers within reach of one stretch of walk are a garden: it is worth seeing, and people sit down in it. */
  gardenBeds: 4,
  /** Metres from the middle of a stretch of walk to what is within reach of it: what stands at its edges, and just over them. */
  reachM: 16,
  /** A bench, a garden or a stall: a party that has walked so many cells since it last sat down sits, so long, and walks so many more. */
  restEvery: 10,
  restTicks: 22,
  restLegs: 10,
  /** $M each guest spends at a stall he passes, once a visit. */
  stallM: 0.0008,
  /** A walk with a lamp within reach of this share of it is lit: a share more come, and on an evening of his people still set out along it once the light has gone. */
  litShare: 0.75,
  litDraws: 0.04,
  /** In a pen, what stands this near the rail brings the animal to it, and each kind that does draws a share more. */
  closeM: 34,
  closeShare: 0.03,
} as const
/** R349, a statue that stands where the thing it shows happened: metres from the middle of that square it may stand, and the ticks people stop before it, each once. */
export const MOMENT = { spotM: 32, stopTicks: 18 } as const
export type Worth = (typeof SCENERY_DOES.worth)[number]

/** A spot is a quarter of a cell across: six metres of the walked world, sixteen to a cell (11 section 3). */
export const SPOT = { aCell: 4, metres: 6 } as const

/**
 * How tall what stood in the park already is to somebody looking across it, in metres of the walked world. The plan
 * draws a building far over life size to fill its ground; these are the heights a line of sight meets. [guess]
 */
export const STANDS_M = {
  building: { visitorCenter: 12, lab: 9, yard: 7, station: 8, control: 7, shelter: 9 } satisfies Record<BuildingKind, number>,
  /** A house of an area's heart, whose own height the zoo's rules do not know. */
  other: 12,
  ridge: 6,
  /** A tree of a wood: half its crown across, and its top. Under the crowns stand ferns and heliconia: nobody sees through. */
  tree: { half: 3.4, tall: 7.5 },
  /** Trees on a forest cell. */
  treesACell: 5,
} as const

/** What people at a platform look with, and at. [guess] */
export const LOOKS = {
  /** How many squares from its pen an animal sees another (frontback/looksOver.ts, and the hatchery's rule with it). */
  animals: 7,
  /** Metres of the eyes of those on a platform's steps and at its rail, and how far either side of its middle they stand. */
  eyeM: 2.2,
  aside: 7,
  /** What is seen of the works: how high it stands off the ground. A lane's keepers and their truck; a building's doors and roof. */
  lane: 1.8,
  building: { visitorCenter: 5, lab: 5, yard: 4.5, station: 5, control: 5, shelter: 5 } satisfies Record<BuildingKind, number>,
  /** Works are looked at in four places, this far either way of a cell's middle. */
  spread: 4,
  /** A lane under a walk: so far out from the walk's middle it comes to light on either side, and so far either way of its own. */
  crossing: { beside: 9, across: 2.5 },
  /** A glimpse between two trees is not a sight: works count as seen when more than this share of the looks reach them. */
  glimpse: 0.35,
} as const
