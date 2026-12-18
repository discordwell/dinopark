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

// The three parks are the core lane's picks of 09:52Z (round twelve), measured at this cut on seeds
// 1-60 for the three players: the shortest night's tour, the longest, and the one pen no keeper reaches.
export const REFERENCE_PARKS = {
  compact: "The optimiser's park on seed 13 when Series A is read: four animals, every one kept, on a 17-cell path; the night's tour is about the shortest any player's park gives.",
  sprawling: "The advisor's follower's park on seed 33 when Series A is read: the same four animals, two keeper yards, a 23-cell path and a 40-cell lane; the night's tour is about the longest.",
  exposed: "The optimiser's park on seed 44 when Series A is read: four animals, and the gallimimus's pen out of any keeper's reach, hungry.",
} as const

export type ReferenceParkName = keyof typeof REFERENCE_PARKS

export const REFERENCE_PARK_NAMES = Object.keys(REFERENCE_PARKS) as ReferenceParkName[]

export const isReferencePark = (name: string | null): name is ReferenceParkName => name !== null && Object.hasOwn(REFERENCE_PARKS, name)

/** Each park's scripted player and the seed whose site it was built on. */
export const REFERENCE_PLAYERS: Readonly<Record<ReferenceParkName, { readonly player: PlayerName; readonly seed: number }>> = {
  compact: { player: 'optimiser', seed: 13 },
  sprawling: { player: 'follower', seed: 33 },
  exposed: { player: 'optimiser', seed: 44 },
}

/** The scripted player's park the moment Series A's verdict is read (the core's `parkAtRound`). */
export const parkAtTheCut = (seed: number, player: PlayerName): FbPark => parkAtRound(seed, player, CUT_AFTER_ROUND + 1)

export function referencePark(name: ReferenceParkName): { readonly seed: number; readonly park: FbPark } {
  const { player, seed } = REFERENCE_PLAYERS[name]
  return { seed, park: parkAtTheCut(seed, player) }
}
