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

/**
 * The three reference islands, chosen from the twenty on `node tools/island-cuts.ts` (core round twelve, step 3; chosen
 * again in round thirteen when the islands began to play sim.mjs's readings, R158): the thinnest, the richest, and the
 * one whose raptors stand behind fences.
 */
export const REFERENCE_ISLANDS = {
  thin: "The follower's island on seed 1, cut in month 15: $126M, five zones built of six taken, 23 wild raptors in three packs and the zoo's six in a pen; the least money of the twenty but the first-timers' (core eighteen, TOWER.view [5, 7]: the neglecter's seed 10, thin until then, now cuts in month 14 with $147M).",
  rich: "The follower's island on seed 7, cut in month 14: $143M, four zones built of five taken, 29 wild raptors in three packs among three herds, nine pens; the most raptors of the twenty (seed 19's follower has as many; core sixteen's lights let seed 11's first-timer breed 30, where it had 18, and it breeds 26 since core eighteen).",
  fenced: "The careful player's island on seed 3, cut in month 15: its seven pens, the zoo's raptors among them, inside the landing zone's fence, its pack of 11 in a fenced tours zone rated 7; four of its pens hold at night (eight and five until core eighteen's TOWER.view [5, 7]).",
} as const

export type ReferenceIslandName = keyof typeof REFERENCE_ISLANDS

export const REFERENCE_ISLAND_NAMES = Object.keys(REFERENCE_ISLANDS) as ReferenceIslandName[]

export const REFERENCE_ISLAND_PLAYERS: Readonly<Record<ReferenceIslandName, { readonly seed: number; readonly player: IslandPlayer }>> = {
  thin: { seed: 1, player: 'follower' },
  rich: { seed: 7, player: 'follower' },
  fenced: { seed: 3, player: 'careful' },
}

export function referenceIsland(name: ReferenceIslandName): IslandGame {
  const { seed, player } = REFERENCE_ISLAND_PLAYERS[name]
  return islandGameAtTheCut(seed, player)
}
