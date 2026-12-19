/**
 * Where the island's first screen starts. `landingZoo` is the test door's (`?island=1&seed=N`): the core's own zoo for
 * a seed (src/core/island/zoo.ts `zooSourceLive`, the follower's zoo at the end of round 3) moved at the lease with no
 * lobbyists, as a player who finished the zoo's three rounds and moved at once would land. `zooFromMove` is the move's
 * (asks/builder.md): what the move's last state carried, as the island takes it.
 */
import { MOVE_CLOCK } from '../../core/data/theMove.ts'
import { leaseMonth, type MoveState } from '../../core/frontback/move.ts'
import type { ZooAtTheMove } from '../../core/island/state.ts'
import { cratesOf, zooSourceLive } from '../../core/island/zoo.ts'

/** The lease's month on the clock with no lobbyists paid (the move's own leaseMonth for a player who paid none). */
export const LEASE_PLAIN = MOVE_CLOCK.nothingGreatMonth + MOVE_CLOCK.leaseAfter

export function landingZoo(seed: number): ZooAtTheMove {
  return zooSourceLive('follower', seed)(LEASE_PLAIN, false)
}

/**
 * The move's end, carried to the island: its cash as the move's last card says it, the zoo's animals as crates (the
 * core's cratesOf), the lease's month and the month the player moved. Null until the move is made.
 */
export function zooFromMove(s: MoveState): ZooAtTheMove | null {
  if (!s.moved) return null
  return { cashM: s.moved.cashM, crates: cratesOf(s.park), leaseMonth: leaseMonth(s), movedMonth: s.moved.month }
}
