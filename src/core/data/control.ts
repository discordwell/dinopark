/**
 * The numbers of a small break (notes/design/round-15/small-break.md; R450, R451), played by src/core/control in world metres and tenths
 * of a second. There are no dice in it: what is in reach and in line is hit, so that the seconds on the screen are true. Tuned by
 * tools/play/control.ts and by hand on the screen; a value the owner named is marked his.
 */
import type { SpeciesId } from '../../contract/park.ts'

export const CONTROL_TICKS = 10
export const ticks = (seconds: number): number => Math.round(seconds * CONTROL_TICKS)

/** What an animal is like when it is out: what it goes for, and what turns it. */
export type Nature =
  /** Goes for the nearest person it can reach, for one who runs before one who walks. */
  | 'hunter'
  /** Goes for the most people, and for men who fire at it; a gate holds it for a while only. */
  | 'tyrant'
  /** Goes to where people are and hurts nobody, until something frightens it: then it bolts through whoever stands there. */
  | 'grazer'
  /** Makes for the way out, away from whatever it sees of the park's. */
  | 'runner'

export interface Wild {
  readonly nature: Nature
  /** Metres a second going somewhere, and at its fastest. */
  readonly walk: number
  readonly run: number
  /** Darts that put it to sleep, and live rounds that kill it. */
  readonly darts: number
  readonly rounds: number
  readonly large: boolean
  /** Metres within which it has somebody. */
  readonly reach: number
  /** $M for the vet when it lives with a round in it. */
  readonly vetM: number
}

export const WILD: Readonly<Record<SpeciesId, Wild>> = {
  velociraptor: { nature: 'hunter', walk: 4.2, run: 8.4, darts: 2, rounds: 1, large: false, reach: 3.5, vetM: 0 },
  dilophosaurus: { nature: 'hunter', walk: 3.9, run: 7.2, darts: 2, rounds: 1, large: false, reach: 3.5, vetM: 0 },
  gallimimus: { nature: 'runner', walk: 4.2, run: 9, darts: 1, rounds: 1, large: false, reach: 0, vetM: 0 },
  stegosaurus: { nature: 'grazer', walk: 2.4, run: 6.6, darts: 3, rounds: 3, large: true, reach: 5, vetM: 1.5 },
  triceratops: { nature: 'grazer', walk: 2.5, run: 7.5, darts: 3, rounds: 3, large: true, reach: 5, vetM: 1.5 },
  diplodocus: { nature: 'grazer', walk: 2.3, run: 5, darts: 4, rounds: 4, large: true, reach: 6, vetM: 2 },
  tyrannosaurus: { nature: 'tyrant', walk: 3.9, run: 6, darts: 5, rounds: 5, large: true, reach: 6, vetM: 4 },
}

export const HUNT = {
  /** Seconds it stands at its open gate before it goes. */
  wakes: 2.5,
  /** Metres from whom it is after at which it runs. How hard the screen is goes by it: since CLEAR clears and guards drive to where they meet it (2026-12-31) a beginner who uses both loses one guest where he lost four; with 130 it is about as many as before (301 escapes: 497, 295, 77 and 123 dead with nobody there, a first-timer, a good one and a newcomer, 474, 265, 55 and 113 before). */
  runsM: 45,
  /** How near one who runs counts to it beside one who walks, and one who stands stock still or hides. */
  runner: 0.8,
  still: 1.3,
  hidden: 1.6,
  /** How much nearer another has to be for it to turn from the one it is after. */
  turns: 0.6,
  /** Seconds it stays over somebody it has pulled down. */
  over: 10,
  /** It has had enough after so many, and goes home. */
  enough: 4,
  /** With nobody it can reach it goes home after so many seconds. */
  bores: 12,
  /** The share of its pace that its last dart leaves it. */
  drugged: 0.5,
  thinks: 0.5,
} as const

export const TYRANT = {
  enough: 5,
  /** Metres from which men who fire at it are gone for, how many of them go down, and seconds until it does so again. */
  menM: 45,
  throws: 1,
  again: 12,
  /** People this near to each other are one crowd to it. */
  crowdM: 24,
} as const

export const QUIET = {
  /** It is not missed at once: it is found at most so many metres from its gate, and this near to the people it is making for. */
  strayed: 160,
  amongM: 14,
  /** People within so many metres press it, from so many on; pressed by twice as many it bears it for so many seconds, by more or fewer in proportion. */
  pressM: 17,
  /** Within so many they are drawn as if they touched it, for it is drawn larger than it is; they stand in the way of its charge, and are counted and sent away. With the ring at `pressM` "nobody is near" stood under six who did (two players of 2026-12-31). */
  nearM: 26,
  pressed: 3,
  bears: 24,
  /** Seconds in which it grows calm again with nobody by it. */
  calms: 12,
  /** An engine this near, and a shot this near, frighten it at once. */
  engineM: 48,
  shotM: 90,
  /** Seconds it stands with its head up, its line shown, before it bolts; and metres it goes. */
  startles: 2,
  boltM: 75,
  /** Seconds after which nothing frightens it anew. */
  spent: 6,
  /** People this near to its line as it comes are under it: a share of its reach. Never more than so many in one go. */
  under: 0.8,
  most: 2,
  /** Seconds after which it has had enough of it all, and walks home. */
  tires: 150,
} as const

export const RUNNER = {
  /** It keeps this far from anything of the park's that it sees. */
  shyM: 50,
  /** It runs so many seconds, then stands and looks for so many. */
  runs: 3.5,
  looks: 2,
  /** It tires: after so many seconds it stands twice as long. */
  tires: 35,
  /** Metres of way from the gate out at which it is when the alarm goes. */
  fromGate: [260, 400],
} as const

export const GUNS = {
  /** Metres a volley reaches, and seconds between two. */
  stun: { metres: 40, every: 4 },
  lethal: { metres: 60, every: 2.5 },
  /** Seconds the darts need once enough are in. */
  takes: 6.5,
  /** Seconds to change from the one to the other. */
  changes: 1.5,
  /** What rain leaves of a reach. */
  rain: 0.8,
  /** Guests this near to a live round run. */
  frightensM: 60,
} as const

export const TEAM = {
  men: 4,
  most: 4,
  /** Metres a second: the truck on a road, men on foot. */
  truck: 14.4,
  foot: 3.6,
  /** Seconds to get down, and to be aboard again. */
  down: 1.5,
  aboard: 1,
  /** They stop and get down within this share of their reach, so that it is not out of it again at its next step. */
  stops: 0.8,
  /** They drive to where what hunts will be, so much of the way it has to go till they are there; at the most so many metres on. (Till 2026-12-31 to where it was: with nobody left for it to stand over it walked on before them, "reach Otto in 186 s".) */
  leads: 1,
  leadsM: 60,
  /** And short of a quiet one by so many metres: from there they walk. */
  shortM: 60,
} as const

/** They come by themselves: to a quiet one that nothing presses, with feed, and it follows them home. */
export const KEEPERS = { men: 2, cart: 10, leads: 3.4, waitsM: 34, feedM: 30, followM: 9 } as const

export const GUESTS = {
  about: 26,
  walk: 1,
  /** Told to get away they go so fast, and so fast from what they see. (3.4 until 2026-12-31: "the guests went slowly".) */
  leaves: 4.2,
  runs: 4.2,
  /** They see what hunts so far off, and one that bolts at them. */
  sees: 44,
  dodges: 14,
  /** Seconds they run once they no longer see it. */
  panics: 8,
  /** A house this near is run into. */
  houseM: 60,
  /** They come up to a quiet one from so far. */
  gathers: 75,
  /** Word that something hunts is out goes round so far, in so many seconds: of ten so many get clear, so many get behind something, and the rest stand stock still; again when it is so much nearer. */
  knows: 105,
  hears: [1, 6],
  clears: 4,
  hides: 4,
  nearer: 25,
  off: 150,
  hurries: 2.6,
} as const

export const GATES = {
  /** As many as a park has at most, no wider than this, no nearer to each other, and only where the way round is so long. */
  most: 6,
  wideM: 36,
  apartM: 60,
  roundM: 90,
  /** Seconds to shut, and to open. */
  moves: 2,
  /** Seconds a tyrannosaur stands before one before it is through. */
  holds: 10,
} as const

/** A call to get away: to whoever is within a ring of ground, by the way that leads away from what is out. */
export const CLEAR = {
  metres: 40,
  /** Within so many metres of whom it is after: the ring that is drawn. Its number is of those of them who may still be had: who have not gone so many metres yet, or have it nearer than that behind them (it runs from HUNT.runsM on; of those farther off who were on their way one in fifty died, 2026-12-31). */
  ringM: 25,
  goneM: 8,
  closeM: 60,
  /** Seconds from one call to the next; and for which its ring is drawn at the most, and nobody comes up to a quiet one again. */
  every: 6,
  holds: 12,
  /** Metres that what hunts has to run to them, and from a quiet one, at which they are far enough: with 110 the nearest corner was, and it came after them (a player of 2026-12-31); and what a metre nearer to it counts beside a metre of way: more than one, so that nobody goes past it to be sooner away. */
  farM: 240,
  quietM: 80,
  nearer: 1.5,
  /** A step by which it has less far to run to them costs so many times as much: in a corner they had walked back past it (a player of 2026-12-31). */
  back: 4,
  /** Metres round what hunts through which nobody goes who can help it, and how many times as long a metre is close by it. */
  shunM: 45,
  shuns: 9,
  /** They go so much farther for a house than for its edge, and a metre nearer to it counts only so much there: behind a door he is safe. */
  houseM: 35,
  house: 0.5,
} as const

/** $M. */
export const BILL = {
  team: 0.1,
  keepers: 0.05,
  manHurt: 0.4,
  /** What the county asks for one that got away. */
  away: 1,
} as const

/** It is over by itself: at so many seconds whatever is still out goes home; and so many after the last of them is taken, a few more where one walks home behind the keepers, to be seen. */
export const LASTS = { most: 180, after: 2.5, led: 5 } as const
