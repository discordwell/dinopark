/**
 * Islands at the cut (07 section 20's players on today's zoo), built where they are used from a seed and a player, as
 * `parkAtTheCut` builds the test parks, so no copy can go stale: the twenty the night's tests and tools read, and the
 * three reference islands chosen from them. Nothing here reaches the plain address (src/core/island/plainAddress.test.ts).
 */
import { ISLAND_PLAYERS, type IslandPlayer } from '../data/islandPlayers.ts'
import { playIsland, type IslandGame } from '../island/play.ts'
import { zooSourceLive } from '../island/zoo.ts'

/** One scripted player's island on a seed, from the landing to the cut, landed with today's zoo for that player and seed. */
export const islandGameAtTheCut = (seed: number, player: IslandPlayer): IslandGame => playIsland(player, seed, zooSourceLive(player, seed))

/** The twenty: seeds 1 to 20, the six players in 07 section 20's order in turn (each player on three or four seeds). */
export const TWENTY_ISLANDS: readonly { readonly seed: number; readonly player: IslandPlayer }[] = Array.from({ length: 20 }, (_, i) => ({
  seed: i + 1,
  player: ISLAND_PLAYERS[i % ISLAND_PLAYERS.length]!,
}))
