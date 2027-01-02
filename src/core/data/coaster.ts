/**
 * Every number of the coaster (notes/design/11-something-to-build.md section 2b, R324 to R326). The rules that read them live
 * in src/core/frontback/coaster.ts (the track and its speed), coasterAct.ts (where it may go and what it costs) and
 * answers.ts (what the animals do); the words are src/core/view/coasterWords.ts's.
 *
 * A length is in squares (24 m of the walked world), a height in steps of `stepM`, a speed in metres a second. [11] is
 * written in the design; everything else is a guess until tools/play/coasters.ts or a player has tried it.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { AT_GLASS } from './tunnel.ts'

export const COASTER_LOOKS = ['timber', 'steel'] as const
export type CoasterLook = (typeof COASTER_LOOKS)[number]

export const COASTER = {
  /** The round whose letter it can come after at the soonest: the gondola's, so that a line is known first. */
  round: 1,
  /** $M lying about at which it comes, with every kind bought that can be. [11] */
  comesAtM: 30,
  /** And at which it is spoken of a second time, a day later, to somebody who has laid none. */
  againM: 45,
  /** Metres a step of height has. */
  stepM: 4,
  /** Steps: the station's own, the least and the most of a track. */
  up: { station: 2, least: 1, most: 11 },
  /** Steps a square of track may rise and fall by. */
  rise: 3,
  fall: 5,
  /** Squares between two posts at most. [11] */
  post: 6,
  /** Squares between two posts where there is room. */
  postWanted: 2,
  /** $M: what the cheapest whole one costs, station, a train and the way home. "$40M" stood on its tile, and a small one cost $32.7M (d 61 of the fourth jobs, 2026-12-30). [measured: 17.6 to 20.0 on fourteen grounds] */
  leastM: 18,
  /** $M: the station with its first train, a square of track, each step it stands over the lowest, a square of chain, another train. [11] */
  priceM: { station: 8, square: 0.6, step: 0.1, chain: 0.6, train: 2.5 },
  /** $M a piece costs that is laid into a standing coaster, over its price. */
  changeM: 0.2,
  /** Of what is taken out of a standing one, and of the whole sold. [11, as a line] */
  sellShare: 0.5,
  /** A drawing set down costs this share of what is in it. [11: "at half its price"] */
  drawingShare: 0.5,
  /** What it costs of its worth to take one apart and send it along when the zoo is left: there it stands for nothing. */
  shipShare: 0.25,
  /** Squares the shortest whole one has. */
  least: 14,
} as const

/** Metres a track has to be over what stands there: the ground's own trees, a walk and the people on it, a lane, a pen, and another track. */
export const COASTER_CLEAR = { woods: 9, path: 7, lane: 7, pen: 11, track: 7 } as const

export const COASTER_RUN = {
  g: 9.8,
  /** What each metre of track eats, in metres of height, and more by the square of the speed. */
  rubs: 0.02,
  drag: 0.00006,
  /** Metres a second: out of the station and on the chain; and the least a train goes by itself. Under that a chain takes it. */
  chain: 6.5,
  least: 4,
  /** A brake, coming home and on a piece that has one (D380): metres a second a second; and the share of what a curve bears that it holds the train to. */
  brakes: 13,
  held: 0.96,
  /** The clock runs a train so many times faster than its speed says, as it runs a day in two minutes. */
  faster: 3,
  /** Ticks a train stands in the station. */
  standTicks: 30,
  /** Ticks between two trains, at least, over the stand. */
  apart: 24,
  /** How full a month's trains are at best, one with another: people come when they like, and some trains leave with seats free. [measured; 0.8 while the trains stood at night, for as many people] */
  full: 0.69,
  /** Squares from one train to the next where they stand one behind the other. */
  queue: 1.75,
  /** A train's cars, the seats in each that are drawn, and the people a train takes. */
  cars: 7,
  seats: 4,
  people: 56,
  /** How long a party waits, in times from one train to the next; and trains' worth of people already waiting at which nobody joins them. */
  patience: 2.2,
  lineFor: { tour: 2, hop: 2 },
  trainsMost: 3,
} as const

export const COASTER_THRILL = {
  base: 0.5,
  /** The longest fall, by the metre; every other over `fallFrom` metres, by the metre. */
  best: 0.05,
  other: 0.018,
  fallFrom: 7,
  /** The top speed, by the metre a second over `speedFrom`. */
  speedFrom: 12,
  speed: 0.07,
  /** A rise that lifts one out of the seat: under this share of one's weight. The first few, each worth less. */
  lift: 0.35,
  lifts: [0.5, 0.4, 0.3, 0.2, 0.1],
  /** A curve that presses: from this many times one's weight sideways; rough from `rough`, which takes away. */
  press: 0.6,
  pressed: 0.12,
  pressedMost: 0.6,
  rough: 1.75,
  roughs: 0.5,
  most: 10,
} as const

/** What each kind does as the train goes by. [11] */
export const ANSWERS = ['races', 'roars', 'charges', 'swings', 'peers', 'runs', 'flies', 'looks', ...AT_GLASS] as const
export type AnswerKind = (typeof ANSWERS)[number]

export interface AnswerSpec {
  readonly does: AnswerKind
  /** Thrill for being there at all, and for each square it keeps up, to at most so many. */
  readonly worth: number
  readonly aSquare: number
  readonly squares: number
  /** Metres of track between which it cares. */
  readonly from: number
  readonly to: number
  /** Metres a second to which it is all it can be, and from which it is half that: past it, or too fast to see. */
  readonly slow: number
  readonly fast: number
  /** How much sooner it tries its fence while the coaster runs. */
  readonly stirs: number
}
/** By species; `other` for one that is not here. */
export const COASTER_ANSWERS: Readonly<Record<SpeciesId | 'other' | 'pteranodon', AnswerSpec>> = {
  velociraptor: { does: 'races', worth: 0.5, aSquare: 0.28, squares: 8, from: 0, to: 13, slow: 17, fast: 25, stirs: 0.9 },
  dilophosaurus: { does: 'races', worth: 0.4, aSquare: 0.22, squares: 7, from: 0, to: 13, slow: 16, fast: 24, stirs: 0.8 },
  tyrannosaurus: { does: 'roars', worth: 2.6, aSquare: 0, squares: 0, from: 0, to: 17, slow: 9, fast: 19, stirs: 0.8 },
  triceratops: { does: 'charges', worth: 0.6, aSquare: 0.25, squares: 4, from: 0, to: 9, slow: 15, fast: 24, stirs: 0.7 },
  stegosaurus: { does: 'swings', worth: 1.1, aSquare: 0, squares: 0, from: 0, to: 9, slow: 13, fast: 22, stirs: 0.5 },
  diplodocus: { does: 'peers', worth: 1.5, aSquare: 0, squares: 0, from: 11, to: 21, slow: 12, fast: 22, stirs: 0.3 },
  gallimimus: { does: 'runs', worth: 0.3, aSquare: 0.22, squares: 6, from: 0, to: 13, slow: 21, fast: 28, stirs: 0.5 },
  pteranodon: { does: 'flies', worth: 0.6, aSquare: 0.25, squares: 6, from: 7, to: 30, slow: 19, fast: 28, stirs: 0.4 },
  other: { does: 'looks', worth: 0.4, aSquare: 0, squares: 0, from: 0, to: 21, slow: 14, fast: 26, stirs: 0.2 },
}
export const COASTER_ANSWER = {
  /** Squares between the track and its fence within which it comes by itself; and to which it comes when something of its own stands `own` squares from there. [11: two] */
  near: 1,
  far: 2,
  own: 2.4,
  /** What the second of a kind counts, and the third of that again: a whole flock in one net is never worth two. */
  again: 0.5,
  /** A race goes on over a gap in the fence line of this many squares. */
  gap: 1.5,
  /** A whole herd or pack on its range that answers as one: so many times what one of them is, from `full` heads on. (R383) */
  herd: 1.4, full: 8,
} as const

export const COASTER_SEES = {
  /** Metres a second from which what goes by counts half. [11] */
  fast: 15,
  fastShare: 0.5,
} as const

/** Up to this Thrill families love a coaster, and from this the bold do: what its card says, a little inside of where COASTER_TASTE has them come and go. */
export const COASTER_CROWDS = { families: 4.4, bold: 5.6 } as const
export const COASTER_TASTE = {
  /** Families ride up to about here, the bold from about here; over `few` hardly anybody. [11: above 9 only a few dare] */
  families: 5,
  bold: 5,
  soft: 1,
  few: 9,
  fewShare: 0.15,
  share: { families: 0.45, bold: 0.3, any: 0.25 },
} as const

export const COASTER_DRAW = {
  /** Guests a day for each point of Thrill and of View. */
  thrill: 34,
  view: 12,
  /** $M a ride is worth, for each point. */
  worthM: { thrill: 0.0011, view: 0.0004 },
  /** $M a day: the coaster, and each train of it. */
  upkeepM: 0.7,
  trainUpkeepM: 0.15,
} as const

/** How far its feet stand to each side under rails so high, metres, as the art draws them: timber on two always, steel on one under rails lower than `one`. */
export const COASTER_FEET = { timber: { least: 2.42, by: 0.083, most: 5.9 }, steel: { one: 7, by: 0.33, most: 5.45 } } as const
export const feetApart = (look: CoasterLook, high: number): number =>
  look === 'steel' ? (high > COASTER_FEET.steel.one ? Math.min(COASTER_FEET.steel.most, high * COASTER_FEET.steel.by) : 0) : Math.min(COASTER_FEET.timber.most, COASTER_FEET.timber.least + COASTER_FEET.timber.by * high)

/** Months a new coaster has been open before the bad news can come (R325; two till 2027-01-01, R468). */
export const COASTER_ENJOYED_DAYS = 1
