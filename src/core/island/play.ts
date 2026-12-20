/**
 * A scripted island from the landing to the cut (07 section 20): a player's clicks month by month through the screen's
 * own clicks (islandClick, 07 step 10's check), then the month's end, until the Ice Age's Nth part or the last letter's bell.
 */
import { PLAYER_RULES, ISLAND_STYLE, type IslandPlayer } from '../data/islandPlayers.ts'
import { MOVE_CLOCK } from '../data/theMove.ts'
import { ISLAND_READINGS, type IslandReadings } from '../data/island.ts'
import { planMonth } from './players.ts'
import { islandStart } from './start.ts'
import type { Island, IslandAct, MonthReport, ZooAtTheMove } from './state.ts'
import { islandClick } from './view.ts'

/** What the zoo hands the island when the player moves in a given month of the clock, with the lobbyists paid or not. */
export type ZooSource = (movedMonth: number, lobbied: boolean) => ZooAtTheMove

export interface IslandGame {
  readonly player: IslandPlayer
  readonly seed: number
  readonly zoo: ZooAtTheMove
  /** The island at the cut. */
  readonly island: Island
  /** The island as it landed. */
  readonly landed: Island
  readonly months: readonly MonthReport[]
  /** The clicks made each month, and the zone of each take, in order. */
  readonly clicks: readonly (readonly IslandAct[])[]
}

/** A test island as saved (09 section 14, step 2; src/core/data/islands): its player, seed and island at the cut. */
export type SavedIsland = Pick<IslandGame, 'player' | 'seed' | 'island'>

/** The month of the clock each player moves on: the careful player waits for the clock's end; the rest go at the lease. */
export function movesAt(player: IslandPlayer, lease: number): number {
  return PLAYER_RULES.movesAtClockEnd.includes(player) ? MOVE_CLOCK.months : lease
}
export const lobbiesOf = (player: IslandPlayer, seed: number): boolean => PLAYER_RULES.lobbiesOnOddSeeds.includes(player) && seed % 2 === 1
const leaseOf = (lobbied: boolean): number => MOVE_CLOCK.nothingGreatMonth + MOVE_CLOCK.leaseAfter - (lobbied ? MOVE_CLOCK.lobbyCutsMonths : 0)

/** The zoo a player lands with on a seed (any player but the optimiser, who tries every month: see playIsland). */
export function zooOf(player: Exclude<IslandPlayer, 'optimiser'>, seed: number, source: ZooSource): ZooAtTheMove {
  const lobbied = lobbiesOf(player, seed)
  return source(movesAt(player, leaseOf(lobbied)), lobbied)
}

function playFrom(player: IslandPlayer, seed: number, zoo: ZooAtTheMove, readings: IslandReadings): IslandGame {
  const landed = islandStart(seed, zoo, readings)
  let island = landed
  const months: MonthReport[] = []
  const clicks: IslandAct[][] = []
  const waits = ISLAND_STYLE[player].waits
  // R187 (ISLAND_COSTS on): a forced sale ends the day with no night (Island.debt.sold).
  while (!island.cut && island.debt?.sold == null && island.month < PLAYER_RULES.monthsMost) {
    const made: IslandAct[] = []
    for (const a of planMonth(player, island)) {
      if (island.cut) break
      const r = islandClick(island, a)
      if (!r.ok) {
        if (waits && r.refusal.code === 'cash') break
        continue
      }
      island = r.island
      made.push(a)
    }
    clicks.push(made)
    if (island.cut) break
    // 07 step 10's check (core sixteen): every click, the month's end too, is the screen's own (islandClick).
    const end = islandClick(island, { do: 'endMonth' })
    if (!end.ok) throw new Error(`playIsland: the month's end refused (${end.refusal.code})`)
    island = end.island
    months.push(end.month!)
  }
  if (!island.cut && island.debt?.sold == null) island = { ...island, cut: { month: island.month, by: 'bell' } }
  return { player, seed, zoo, island, landed, months, clicks }
}

/** The last month's net. */
export const earningOf = (g: IslandGame): number => g.months[g.months.length - 1]?.netM ?? 0

/**
 * One player's island on a seed, from the zoo `source` hands over. The optimiser tries every month from the lease to the
 * clock's end and moves on the one that leaves it most money: what it holds at the cut and six months of what it then earns.
 */
export function playIsland(player: IslandPlayer, seed: number, source: ZooSource, readings: IslandReadings = ISLAND_READINGS): IslandGame {
  if (player !== 'optimiser') return playFrom(player, seed, zooOf(player, seed, source), readings)
  const lobbied = lobbiesOf(player, seed)
  const lease = leaseOf(lobbied)
  let top: IslandGame | null = null
  let topScore = -Infinity
  for (let m = lease; m <= MOVE_CLOCK.months; m++) {
    const g = playFrom(player, seed, source(m, lobbied), readings)
    const score = g.island.cashM + PLAYER_RULES.optimiserEarningMonths * earningOf(g)
    if (top === null || score > topScore) { top = g; topScore = score }
  }
  return top!
}

