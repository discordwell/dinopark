/**
 * The zoo's side of the move, as the island takes it (07 rule 11, sections 4 and 9): the zoo at the end of round 3
 * (Series B, the zoo's last; 07 section 16), its money with what it earned each month the player waited after the lease,
 * less round 4's grant (the rounds the island replaces) and the lobbyists, and its animals as crates, each carrying the
 * zoo's count for it (rule 15).
 */
import type { ZooSource } from './play.ts'
import { BRIDGE, ROUNDS } from '../data/frontBack.ts'
import { ISLAND_ATTENTION } from '../data/island.ts'
import type { IslandPlayer } from '../data/islandPlayers.ts'
import { MOVE_CLOCK } from '../data/theMove.ts'
import { attentionOf } from '../frontback/attention.ts'
import { cutOf } from '../frontback/cut.ts'
import { monthNetM } from '../frontback/move.ts'
import type { FbPark } from '../frontback/park.ts'
import { parkAtRound } from '../frontback/play.ts'
import type { PlayerName } from '../frontback/players.ts'
import { readPark } from '../frontback/rules.ts'
import type { Crate, ZooAtTheMove } from './state.ts'

/** The zoo's own scripted player for each island player: the three the zoo has, the follower's zoo for the rest (sim.mjs's choice). */
export const zooPlayerOf = (p: IslandPlayer): PlayerName => (p === 'optimiser' || p === 'careful' ? p : 'follower')

/** Round 4's grant as it opened (the whole after a round 3 met by its deadline, BRIDGE's shares after a bridge or a miss). */
function round4GrantM(park: FbPark): number {
  const r3 = park.record.find((r) => r.round === 2)
  const share = !r3 ? 1 : r3.met ? (r3.bridged ? BRIDGE.nextGrantShare : 1) : BRIDGE.secondMissGrantShare
  return ROUNDS[3]!.grantM * share
}

/** The zoo's animals as crates: one a pen, its heads as the night counts them, its stars and the zoo's attention points. */
export function cratesOf(park: FbPark): Crate[] {
  const read = readPark({ ...park, round: 2 })
  const cut = cutOf(park)
  return read.pens.map((p) => ({
    species: p.pen.species,
    heads: cut.pens.find((c) => c.id === p.pen.id)?.count ?? 1,
    name: p.pen.name,
    stars: p.stars,
    attention: p.stars * ISLAND_ATTENTION.crateStar + attentionOf(park.attention[p.pen.id]) * ISLAND_ATTENTION.zooPoint,
    ...(p.pen.coat ? { coat: p.pen.coat } : {}),
  }))
}

/** What the zoo at the end of round 3 hands the island when the player moves in `movedMonth` of the clock. */
export function zooAtTheMove(park: FbPark, movedMonth: number, lobbied: boolean): ZooAtTheMove {
  const leaseMonth = MOVE_CLOCK.nothingGreatMonth + MOVE_CLOCK.leaseAfter - (lobbied ? MOVE_CLOCK.lobbyCutsMonths : 0)
  return {
    cashM: park.cashM - round4GrantM(park) + movedMonth * monthNetM(park) - (lobbied ? MOVE_CLOCK.lobbyM : 0),
    crates: cratesOf(park),
    leaseMonth,
    movedMonth,
  }
}

/** Today's zoo for a player and seed (parkAtRound(seed, player, 3)), played once. */
export function zooSourceLive(player: IslandPlayer, seed: number): ZooSource {
  const park = parkAtRound(seed, zooPlayerOf(player), 3)
  return (movedMonth, lobbied) => zooAtTheMove(park, movedMonth, lobbied)
}
