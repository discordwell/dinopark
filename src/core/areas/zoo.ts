/**
 * What the zoo hands the island at the move (R273): its money, its animals in crates by name and coat with what the player
 * had done with each, and the kinds of escape it had met. And, for looking at the island by itself, the zoo a scripted
 * player leaves at the lease.
 */
import type { CaseKind } from '../control/state.ts'
import { MOVE_CLOCK } from '../data/theMove.ts'
import type { FbPark } from '../frontback/park.ts'
import { parkAtRound } from '../frontback/play.ts'
import { zooAtTheMove } from '../island/zoo.ts'
import type { ZooLeft } from './state.ts'

export const zooLeft = (park: FbPark, cashM: number, met: readonly CaseKind[] = []): ZooLeft => ({
  cashM, met,
  crates: park.pens.map((p) => ({ species: p.species, name: p.name, ...(p.coat ? { coat: p.coat } : {}), ...(park.attention[p.id] ? { care: park.attention[p.id]! } : {}) })),
})

/** The follower's zoo at the end of round 3, moved at the lease with no lobbyists: `?areas=1`, and the measuring tools. */
export function landingZoo(seed: number): ZooLeft {
  const park = parkAtRound(seed, 'follower', 3)
  return zooLeft(park, zooAtTheMove(park, MOVE_CLOCK.nothingGreatMonth + MOVE_CLOCK.leaseAfter, false).cashM, ['first', 'hunter'])
}
