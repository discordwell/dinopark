/**
 * The numbers of a small escape on the control screen (docs/design/round-12/control-screen.md, R248 to R250),
 * played by src/core/control in world metres and tenths of a second. All of them this lane's, tuned by
 * tools/play/control.ts and by hand on the screen; a value the owner named is marked his.
 */
import type { SpeciesId } from '../../contract/park.ts'

export const CONTROL_TICKS = 10
export const ticks = (seconds: number): number => Math.round(seconds * CONTROL_TICKS)

/** What an animal is like when it is out: what it goes for, and what turns it. */
export type Nature =
  /** Goes for people and for noise, will not face armed men it can see, hides and comes round. */
  | 'hunter'
  /** Goes for noise and people; nothing it can see turns it. */
  | 'tyrant'
  /** Wanders to where the food is; noise close by sends it off at a run through whatever is there. */
  | 'grazer'
  /** Runs from everything, toward the gate and out. */
  | 'runner'

export interface Wild {
  readonly nature: Nature
  /** Metres a second going somewhere, and running. */
  readonly walk: number
  readonly run: number
  /** Darts that put it to sleep (a small one) or slow it to be led (a large one); rounds that kill a small one, or send a large one home hurt. */
  readonly darts: number
  readonly rounds: number
  readonly large: boolean
  /** Metres within which it hurts someone. */
  readonly reach: number
  /** Seconds it stays over someone it has pulled down. */
  readonly worry: number
  /** $M for the vet when it goes home hurt; and the share of its price a new one costs when it is lost. */
  readonly vetM: number
}

export const WILD: Readonly<Record<SpeciesId, Wild>> = {
  velociraptor: { nature: 'hunter', walk: 6.5, run: 15, darts: 1, rounds: 1, large: false, reach: 3.5, worry: 2.4, vetM: 0 },
  dilophosaurus: { nature: 'hunter', walk: 6, run: 13.5, darts: 1, rounds: 1, large: false, reach: 3.5, worry: 3, vetM: 0 },
  gallimimus: { nature: 'runner', walk: 7, run: 16, darts: 1, rounds: 1, large: false, reach: 0, worry: 0, vetM: 0 },
  stegosaurus: { nature: 'grazer', walk: 4, run: 11, darts: 3, rounds: 3, large: true, reach: 7, worry: 0, vetM: 1.5 },
  triceratops: { nature: 'grazer', walk: 4.2, run: 12.5, darts: 3, rounds: 3, large: true, reach: 7, worry: 0, vetM: 1.5 },
  diplodocus: { nature: 'grazer', walk: 3.8, run: 8, darts: 4, rounds: 4, large: true, reach: 9, worry: 0, vetM: 2 },
  tyrannosaurus: { nature: 'tyrant', walk: 6.5, run: 11.5, darts: 4, rounds: 5, large: true, reach: 7, worry: 2.5, vetM: 4 },
}

export const SENSES = {
  /** Seconds it stands at its open gate before it goes: a hunter or a large one, and one that runs. */
  wakes: 3,
  bolts: 1,
  /** Metres an animal sees a person, a truck or men in the open; and men in cover (they show themselves by shooting). */
  prey: 65,
  men: 52,
  covered: 13,
  /** Metres it hears men running, whatever stands between. */
  steps: 36,
  /** Seconds between two thoughts. */
  thinks: 0.4,
  /** Rain: how much of a sight or a sound is left. */
  rain: 0.6,
  /** Seconds a thing heard stays in its head. */
  remembers: 12,
  /** Seconds it stands with its head up at a new sound before it goes. */
  listens: [0.7, 1.3],
  /** Seconds it takes no notice of a parked engine it has been to look at. */
  bored: 22,
} as const

/** How far a thing is heard, in metres, and how often it sounds, in seconds. */
export const NOISE = {
  /** A truck driving, and one standing with its engine on. */
  engine: { metres: 105, every: 1.4 },
  idle: { metres: 85, every: 2.6 },
  shot: { metres: 190 },
  dart: { metres: 14 },
  rotor: { metres: 75, every: 0.9 },
  scream: { metres: 80, every: 1.8 },
} as const

export const HUNTER = {
  /** Armed men it sees this near send it into cover; people this near to them it leaves alone. */
  menM: 45,
  guardM: 20,
  /** A truck coming this near, or the helicopter, does too. */
  truckM: 34,
  /** One coming straight at it, much sooner. */
  straightM: 78,
  rotorM: 62,
  /** What has just sent it running does so again only from this share of the way, for this many seconds: it learns what it can outrun. */
  usedTo: 0.42,
  usedFor: 9,
  /** Running for cover it still takes someone this near, when no armed men stand by. */
  snatchM: 15,
  /** It hides this near or far, and lies still this long. */
  hideM: [40, 140],
  /** And this far from what it hides from. */
  clearOf: 44,
  lurks: [2.4, 5],
  /** Put up again within `again` seconds, this many times: it runs this far, right away from them, and comes round to the people. */
  again: 16,
  leaves: 2,
  leavesM: [95, 135, 180, 225],
  leavesOf: 78,
  /** Seconds it runs at someone it no longer sees. */
  persists: 2.2,
  /** Armed men this near, with nowhere to go, and it goes through them. */
  cornerM: 20,
  /** How much nearer it lets men come after each person it has had. */
  bolder: 0.82,
  /** It has had enough after this many, or this many seconds. */
  sated: 10,
  tires: 120,
  /** With nobody about it goes home after this many. */
  bores: 45,
} as const

export const PAIR = {
  /** The one that shows itself stands off men by this much, and leaves them behind by this much. */
  standsOff: 62,
  apart: 220,
} as const

export const GRAZER = {
  /** Metres at which it takes fright: a truck driving, men walking up in the open, the helicopter, people screaming. */
  truckM: 58,
  menM: 15,
  rotorM: 60,
  screamM: 22,
  shotM: 110,
  /** Seconds it stands with its head up before it runs, and runs. */
  startles: 0.9,
  runs: [4.2, 6],
  /** Seconds it is easily frightened after a fright, and the share of the distance that is enough then. */
  nervous: 9,
  nerve: 1.35,
  /** With this many people pressed round it within `pressM`, it takes fright by itself: the chance a second. */
  pressed: 6,
  pressM: 17,
  pressChance: 0.06,
  /** The keepers' feed is smelt within this, and it follows them this close. */
  feedM: 34,
  followM: 9,
  /** What a dart leaves of its pace. */
  drugged: 0.62,
  tires: 135,
} as const

export const RUNNER = {
  /** It keeps this far from anything of the park's, and from people. */
  shyM: 58,
  guestsM: 26,
  /** It looks back after a run, for this long: it stands still then. */
  runs: [2.6, 4],
  looks: [1.3, 2.2],
  /** In this many seconds it stands twice as long to look. */
  tires: 34,
  feedM: 20,
} as const

export const TYRANT = {
  /** It goes for men it sees within this, a truck driving within this. */
  menM: 48,
  truckM: 80,
  /** Men it goes through: how many go down, and how far past them it runs. */
  throws: [1, 2],
  past: 26,
  sated: 9,
  tires: 130,
} as const

/** Quiet and close to its own open gate, an animal goes in: metres, and seconds of quiet. */
export const HOME = { metres: 30, quiet: 2.6 } as const

export const DRUG = {
  /** Seconds a dart takes to put a small one down, and how long it then sleeps before it is up again. */
  takes: 4.5,
  sleeps: 48,
  /** Seconds a large one, slowed, stays slow before it shakes it off. */
  slowed: 60,
} as const

export const TEAM = {
  men: 4,
  /** Metres a second: the truck on a road, men running. */
  truck: 24,
  foot: 5.2,
  /** Seconds to get down, to get back aboard. */
  down: 0.9,
  aboard: 1.4,
  /** A place this far or nearer is walked to. */
  walks: 58,
  /** Set down, men take cover within this many metres when there is any. */
  coverM: 20,
  /** Set down somewhere, they step out to an animal at someone within this, no farther than `leash` from where they were put. */
  helps: 66,
  leash: 34,
  /** Seconds a team takes to rope an animal asleep, sent at it: the keepers are quicker. */
  ropes: 9,
  /** Sent at an animal, the truck stops this short of it; one that only runs, within this share of their reach: nobody is hurt by it, and from farther off no dart comes there. */
  stops: 46,
  stopsReach: 0.8,
  /** From the truck they fire darts too, this much worse than on their feet (day-2, 2026-12-24: it drove up beside a runner twice, and by the time they were down it was gone). */
  aboardHits: 0.6,
} as const

export const KEEPERS = { men: 2, cart: 17, foot: 4.6, loads: 3.6, leads: 5.6, loadM: 6, volley: 0.4 } as const

export const HELI = {
  speed: 46,
  /** Seconds to lift off, over the ground before it must go back, and on the pad after. */
  lifts: 1.6,
  fuel: 34,
  fills: 16,
  sees: 88,
} as const

/** How the men shoot: metres, seconds between volleys, and the chance of a hit on an animal standing, walking, running. */
export const ARMS = {
  stun: { metres: 39, every: 2.6, hit: [0.96, 0.7, 0.14] },
  lethal: { metres: 62, every: 1.7, hit: [0.97, 0.72, 0.3] },
  /** Men it has not seen, in cover, take their time: standing, walking, running. */
  hidden: [0.98, 0.9, 0.6],
  /** The gunner in the helicopter's door. */
  door: { stun: { metres: 38, every: 2.4, hit: [0.62, 0.32, 0.08] }, lethal: { metres: 52, every: 1.6, hit: [0.7, 0.4, 0.16] } },
  rain: 0.85,
} as const

export const GUESTS = {
  /** How many are about when it starts, and how many more walk in every so often until they are sent out. */
  about: 26,
  comes: 3,
  every: 11,
  most: 38,
  walk: 1.6,
  leaves: 3.6,
  runs: 5.8,
  /** They see an animal that hunts this far off, a harmless one running at them this near. */
  sees: 44,
  dodges: 13,
  /** A quiet one they come up to from this far. */
  gathers: 75,
  /** Seconds they run once they no longer see it. */
  panics: 5.5,
  /**
   * Word that something hunts is out goes round this far from it, in so many seconds to each: a stranger saw them queue on, thirty steps
   * from a raptor, till it lay asleep (breeds-4, 1000). Of ten, so many get clear of it, so many get behind something, and the rest stand
   * stock still. They do so again when it has come this much nearer, and stroll on once it is that far off, or taken.
   */
  knows: 105,
  hears: [0.6, 4],
  clears: 4,
  hides: 4,
  nearer: 25,
  off: 150,
  /** Metres a second, to get clear or behind something; the share of its look within which what hunts sees one who hides, and one who stands still. */
  hurries: 4,
  hidden: 0.4,
  still: 0.7,
} as const

/** The park's own eyes: cameras on its buildings, metres; what its people see. */
export const SIGHT = { camera: 64, guest: 42, men: 62, truck: 50 } as const

/** $M. */
export const BILL = {
  team: 0.1,
  keepers: 0.05,
  helicopter: 0.4,
  guestHurt: 0.7,
  manHurt: 0.4,
  /** A guest sent home gets the ticket back and a little more. */
  sentHome: 0.03,
  /** A new animal in a lost one's place, as a share of its price; and what the county asks for one that got away. */
  lost: 0.3,
  away: 1,
} as const

/** A small escape is over by itself: at this many seconds whatever is still out is called home. */
export const LASTS = { most: 180, after: 1.2 } as const
