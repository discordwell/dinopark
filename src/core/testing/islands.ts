/**
 * Islands at the cut (07 section 20's players on today's zoo), built where they are used from a seed and a player, as
 * `parkAtTheCut` builds the test parks: the twenty the night's tests and tools read, and the three reference islands
 * chosen from them, read as saved since core twenty (09 section 14, step 2). Nothing here reaches the plain address (src/core/island/plainAddress.test.ts).
 */
import { ISLAND_PLAYERS, type IslandPlayer } from '../data/islandPlayers.ts'
import { playIsland, type IslandGame, type SavedIsland } from '../island/play.ts'
import { zooSourceLive } from '../island/zoo.ts'
import { FENCED_ISLAND } from '../data/islands/fenced.ts'
import { RICH_ISLAND } from '../data/islands/rich.ts'
import { THIN_ISLAND } from '../data/islands/thin.ts'

export type { SavedIsland }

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
  thin: "The neglecter's island on seed 10, cut in month 14: $46M, five zones built of twelve taken, 11 wild raptors in two packs and the zoo's six in a pen; the least money of the twenty but the first-timers' (core eighteen, TOWER.view [5, 7] moved it to seed 1's follower; the investors' land beside the town, Hunt's guns and the pen tours, ISLAND_TOWN, HUNT.party and ISLAND_PEN_TOURS, moved it back).",
  rich: "The follower's island on seed 7, cut in month 14: $71M, four zones built of eight taken, 29 wild raptors in three packs among three herds, eight pens; the most raptors of the twenty but the first-timers' (core sixteen's lights let seed 11's first-timer breed 30, where it had 18; it breeds 11 since core eighteen).",
  fenced: "The careful player's island on seed 15, cut in month 15: its six pens, the zoo's raptors among them, inside the landing zone's fence, its pack of 11 in a fenced tours zone rated 7; three of its pens hold at night (seed 3's until core eighteen's investors' land, ISLAND_TOWN, left its two packs of 6 the largest, one unfenced).",
} as const

export type ReferenceIslandName = keyof typeof REFERENCE_ISLANDS

export const REFERENCE_ISLAND_NAMES = Object.keys(REFERENCE_ISLANDS) as ReferenceIslandName[]

export const REFERENCE_ISLAND_PLAYERS: Readonly<Record<ReferenceIslandName, { readonly seed: number; readonly player: IslandPlayer }>> = {
  thin: { seed: 10, player: 'neglect' },
  rich: { seed: 7, player: 'follower' },
  fenced: { seed: 15, player: 'careful' },
}

const SAVED: Readonly<Record<ReferenceIslandName, SavedIsland>> = { thin: THIN_ISLAND, rich: RICH_ISLAND, fenced: FENCED_ISLAND }

/**
 * The reference island at its cut as saved (09 section 14, step 2, core twenty: src/core/data/islands, written by
 * `node tools/reference-islands-save.ts`), so that the day's money (R187) and what follows it do not move the night's
 * test islands. islands.test.ts holds each one's hash; `islandGameAtTheCut` of its REFERENCE_ISLAND_PLAYERS is the
 * island the rules build today.
 */
export const referenceIsland = (name: ReferenceIslandName): SavedIsland => SAVED[name]
