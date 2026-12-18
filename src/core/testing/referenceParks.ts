/**
 * The test door's reference parks: their names, the one line the test page says of each, and how
 * each is built. Each is a scripted player's park in the new rules (src/core/frontback), built where it
 * is used (by the test page at load, by the tests and the tools) at the moment this build cuts to the
 * night, so no copy of one can go stale.
 */
import type { FbPark } from '../frontback/park.ts'
import { playGame } from '../frontback/play.ts'
import type { PlayerName } from '../frontback/players.ts'
import { CUT_AFTER_ROUND } from '../view/fbFlow.ts'

export const REFERENCE_PARKS = {
  compact: "The optimiser's park on seed 1 when Series A is read: four animals on the shortest path.",
  sprawling: "The advisor's follower's park on seed 1 when Series A is read: the same four animals, two keeper yards and the longest lane.",
  exposed: "The careful player's park on seed 1 when Series A is read: four animals and one yard, the cash kept back.",
} as const

export type ReferenceParkName = keyof typeof REFERENCE_PARKS

export const REFERENCE_PARK_NAMES = Object.keys(REFERENCE_PARKS) as ReferenceParkName[]

export const isReferencePark = (name: string | null): name is ReferenceParkName => name !== null && Object.hasOwn(REFERENCE_PARKS, name)

/** Each park's scripted player and the seed whose site it was built on. */
export const REFERENCE_PLAYERS: Readonly<Record<ReferenceParkName, { readonly player: PlayerName; readonly seed: number }>> = {
  compact: { player: 'optimiser', seed: 1 },
  sprawling: { player: 'follower', seed: 1 },
  exposed: { player: 'careful', seed: 1 },
}

/**
 * The scripted player's park the moment the round this build cuts after is decided and read: the
 * park the player's last verdict closes on, before any click of the next round. A game that ends
 * before it gives its last park.
 */
export function parkAtTheCut(seed: number, player: PlayerName): FbPark {
  let at: FbPark | null = null
  const game = playGame(seed, player, (before) => {
    if (at === null && before.round > CUT_AFTER_ROUND) at = before
  })
  return at ?? game.park
}

export function referencePark(name: ReferenceParkName): { readonly seed: number; readonly park: FbPark } {
  const { player, seed } = REFERENCE_PLAYERS[name]
  return { seed, park: parkAtTheCut(seed, player) }
}
