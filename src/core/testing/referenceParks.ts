/**
 * The test door's reference parks: their names, the one line the test page says of each, and how
 * each is built. Each is a scripted player's park in the new rules (src/core/frontback), built where it
 * is used (by the test page at load, by the tests and the tools) at the moment this build cuts to the
 * night, so no copy of one can go stale.
 */
import type { FbPark } from '../frontback/park.ts'
import { parkAtRound } from '../frontback/play.ts'
import type { PlayerName } from '../frontback/players.ts'
import { CUT_AFTER_ROUND } from '../view/fbFlow.ts'

// The three parks, picked again each time the cut moves (round thirteen: Series B's verdict, then the
// headline's): on seeds 1-60 for the three players, the shortest night's tour, the longest, and a park
// with pens no keeper reaches (.audit/r13/refparks5.jsonl on lane/builder, from .audit/r13/tools/refparks.ts:
// tours of 74, 161 and 79 cells against a median of 93; careful 58, with five hungry pens, gave the
// first-timer no ending in an hour).
export const REFERENCE_PARKS = {
  compact: "The careful player's park on seed 32 when the headline is read: nine animals with a tyrannosaur, every one kept; the night's tour is the shortest any player's park gives.",
  sprawling: "The optimiser's park on seed 3 when the headline is read: ten animals, a 63-cell path and an 89-cell lane; the night's tour is the longest.",
  exposed: "The optimiser's park on seed 30 when the headline is read: nine animals, two of them out of any keeper's reach, hungry.",
} as const

export type ReferenceParkName = keyof typeof REFERENCE_PARKS

export const REFERENCE_PARK_NAMES = Object.keys(REFERENCE_PARKS) as ReferenceParkName[]

export const isReferencePark = (name: string | null): name is ReferenceParkName => name !== null && Object.hasOwn(REFERENCE_PARKS, name)

/** Each park's scripted player and the seed whose site it was built on. */
export const REFERENCE_PLAYERS: Readonly<Record<ReferenceParkName, { readonly player: PlayerName; readonly seed: number }>> = {
  compact: { player: 'careful', seed: 32 },
  sprawling: { player: 'optimiser', seed: 3 },
  exposed: { player: 'optimiser', seed: 30 },
}

/** The scripted player's park the moment the cut round's verdict is read (the core's `parkAtRound`). */
export const parkAtTheCut = (seed: number, player: PlayerName): FbPark => parkAtRound(seed, player, CUT_AFTER_ROUND + 1)

export function referencePark(name: ReferenceParkName): { readonly seed: number; readonly park: FbPark } {
  const { player, seed } = REFERENCE_PLAYERS[name]
  return { seed, park: parkAtTheCut(seed, player) }
}
