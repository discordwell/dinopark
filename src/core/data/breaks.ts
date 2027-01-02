/**
 * What sets off a small break, whose fault a death in it was, what it does to the visitors, and the Maneater (R450, R451;
 * notes/design/round-15/small-break.md). Every length here is in months; `MONTH_TICKS` is the one line that says how long one is. What
 * happens on the control screen itself is control.ts's, in seconds. Measured by tools/play/unrest.ts.
 */
import type { SpeciesId } from '../../contract/park.ts'
import type { FenceKind } from './frontBack.ts'
import { RUN_CLOCK } from './running.ts'

/** A month on the clock: 108 seconds at the first speed (R441). */
export const MONTH_TICKS = RUN_CLOCK.monthTicks

/**
 * An animal's unrest climbs each month by its temper, and faster by what it lacks. Its fence says how high it can climb: at the top it
 * goes. Behind a strong fence it climbs only while it is hungry or a ride is about it. So whoever feeds them, gives them room and a fence
 * that is high enough has few of these, and sees each one coming in the Threat window.
 */
export const UNREST = {
  temper: { gallimimus: 0.1, stegosaurus: 0.08, triceratops: 0.1, diplodocus: 0.05, dilophosaurus: 0.22, velociraptor: 0.28, tyrannosaurus: 0.25 } satisfies Readonly<Record<SpeciesId, number>>,
  /** How many times as fast with nobody who feeds it, and with a ride's trains or cabins about it. */
  hungry: 3,
  stirred: 2,
  /** A Maneater's. */
  maneater: 2,
  /** What a plant-eater, or whoever is behind a strong fence, loses in a month in which it lacks nothing: all of a plant-eater's temper. Food does not calm what hunts. */
  calms: 0.1,
  /** The command center close by: its people see it at the fence, and are there. */
  watched: 0.5,
  height: { wire: 1, electric: 2, moat: 3 } satisfies Readonly<Record<FenceKind, number>>,
  /** At the top it goes at some moment within so many months, its own each time. */
  within: 0.6,
  /** The Threat window names everybody who may go within so many months; and nobody goes whom it has not named for so many (the coordinating session, 2026-12-29: Louie got out, and it had named five others). */
  tells: 2,
  named: 0.5,
  /** The one that is owed him, the first of all, is at its top after so many months; and whoever was out in the great night begins so high after it. */
  owed: 0.5,
  night: 0.5,
  /** Another that is this near its own top goes with it. */
  with: 0.94,
  /** After a break nobody goes for so many months, and the others are so much quieter. */
  rests: 2,
  quieter: 0.7,
  /** It is reckoned so many times a month. */
  steps: 30,
  /** On the island, for whoever has met none there: one that hurts nobody by itself goes in this month, so that nobody comes to the great one without having sat at the screen (the coordinating session, 2026-12-27). */
  islandFirst: 3,
} as const

/** Why one got out, as it is kept with the escape and said of it afterwards: the storm that cut the fences' power, hunger, a ride's trains or its cabins, that it has killed, a wire fence, or that it was the first of all, which always comes. */
export type Cause = 'storm' | 'hungry' | 'stirred' | 'cabins' | 'maneater' | 'wire' | 'first'

/** Whose fault a death was (R450), worked out by the rules for each one. */
export const FAULT = {
  /** Seconds before a death in which a team that had the animal in reach of a live round counts as having had it. */
  looksBack: 15,
  /** And seconds a team needs from having it in reach to its first round. */
  aims: 1.5,
  /** The station of a well-kept park: squares from the place it happened, seconds until it is sent, metres a second. Whoever dies sooner than its men could have dropped the animal could have been saved by nobody. */
  station: { cells: 6, sent: 4 },
} as const
export type Fault = 'hard' | 'moderate' | 'little'

/**
 * The weight on visitors: what the first death of a break takes off, what each further one does, and the months until it is gone. "It's
 * like a hefty moodlet that will tank your guest numbers until it slowly resolves" (the owner, 2026-12-27). A new one is added to what is
 * left of the old, and lasts as long as the longer of the two.
 */
export const WEIGHT: Readonly<Record<Fault, { readonly first: number; readonly more: number; readonly months: number }>> & { readonly most: number } = {
  little: { first: 0.03, more: 0.02, months: 2 },
  moderate: { first: 0.1, more: 0.05, months: 4 },
  hard: { first: 0.3, more: 0.1, months: 8 },
  /** "If you're doing okay this shouldn't be game-ending by itself." */
  most: 0.6,
}
/** What people tell of one that walked home behind its keepers with nobody hurt and no dart in it, and of any other break in which nobody was hurt: so many more come, and for so many months. */
export const TOLD = { led: { share: 0.12, months: 2 }, clean: { share: 0.05, months: 1 } } as const

/**
 * An animal that has killed a guest (R451): "it gains a tag 'Maneater / Maneater x <number of people it's killed>' and a very high danger
 * rating". Two separate escapes with a death in each, and it is put down.
 */
export const MANEATER = {
  putDownAfter: 2,
  /** Those who come for nothing else while one lives: so many more visitors, who pay so many times the price, whom the weight does not keep away; for each further Maneater half as many again of the one before. */
  thrill: { more: 0.03, pays: 3, next: 0.5 },
  /** At its rail as it gets out, so many of them stand; they run only once it is this near, and go so many seconds after the others when they are sent. */
  rail: { stand: 7, seesM: 16, lateSeconds: 5 },
} as const
