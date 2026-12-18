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

// The three parks, picked again each time the cut moves (round thirteen: Series B's verdict, the
// headline's, then the IPO's own cut inside the Ice Age project): on seeds 1-60 for the optimiser and the
// careful player, the shortest night's tour, the longest, and a park with pens no keeper reaches
// (.audit/r13/refparks6.jsonl on lane/builder, from .audit/r13/tools/refparks.ts: tours of 82, 207 and 89
// cells against a median of 94).
export const REFERENCE_PARKS = {
  compact: "The optimiser's park on seed 4 at the IPO's cut: ten animals, every one kept; the night's tour is about the shortest any player's park gives.",
  sprawling: "The careful player's park on seed 33 at the IPO's cut: twelve animals, an 87-cell path and an 88-cell lane; the night's tour is the longest.",
  exposed: "The optimiser's park on seed 16 at the IPO's cut: twelve animals, two of them out of any keeper's reach, hungry.",
} as const

export type ReferenceParkName = keyof typeof REFERENCE_PARKS

export const REFERENCE_PARK_NAMES = Object.keys(REFERENCE_PARKS) as ReferenceParkName[]

export const isReferencePark = (name: string | null): name is ReferenceParkName => name !== null && Object.hasOwn(REFERENCE_PARKS, name)

/** Each park's scripted player and the seed whose site it was built on. */
export const REFERENCE_PLAYERS: Readonly<Record<ReferenceParkName, { readonly player: PlayerName; readonly seed: number }>> = {
  compact: { player: 'optimiser', seed: 4 },
  sprawling: { player: 'careful', seed: 33 },
  exposed: { player: 'optimiser', seed: 16 },
}

/** The scripted player's park the moment the cut round's verdict is read (the core's `parkAtRound`). */
export const parkAtTheCut = (seed: number, player: PlayerName): FbPark => parkAtRound(seed, player, CUT_AFTER_ROUND + 1)

export function referencePark(name: ReferenceParkName): { readonly seed: number; readonly park: FbPark } {
  const { player, seed } = REFERENCE_PLAYERS[name]
  return { seed, park: parkAtTheCut(seed, player) }
}
