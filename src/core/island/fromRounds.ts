/**
 * A save made in rounds 4 to 6 opens at the lease with the zoo it holds (07's build order, step 10's last sentence). The
 * builder's save is its run (`FbRun`: the seed and every step, replayed on a reload, src/game/app/fbSaving.ts). Once
 * the island replaces rounds 4 to 6, a run saved inside them opens at the lease, which is the licence (07 section 9: "The
 * licence is the lease"): its steps are replayed to the park as round 4 opened, and that zoo lands on the island as a
 * player's who moves at the lease does (zoo.ts `zooAtTheMove`, the lobbyists unpaid: the move came after these saves).
 * What the run did inside rounds 4 to 6 is the island's to do again; the zoo of rounds 1 to 3 is kept whole. Landing
 * with the zoo as saved instead (its later pens as crates, its later grants spent) put 3 of 30 follower saves on seeds
 * 1 to 10 in debt at the landing, unable to open a crate. A run still in rounds 1 to 3 opens where it stands; a run at
 * or past the cut is the night's and the morning's. Nothing calls this yet (step 10 wires it).
 */
import { MOVE_CLOCK } from '../data/theMove.ts'
import type { FbPark } from '../frontback/park.ts'
import { flowReplay, type FbRun } from '../view/fbFlow.ts'
import { islandStart } from './start.ts'
import type { Island, ZooAtTheMove } from './state.ts'
import { zooAtTheMove } from './zoo.ts'

/** The round (from 0) the island replaces from: round 4, the licence, is the lease (07 section 9). */
export const FIRST_ISLAND_ROUND = 3

export type FromRounds =
  | { readonly ok: true; readonly zoo: ZooAtTheMove; readonly island: Island }
  /** 'zoo': the run is in rounds 1 to 3 and opens there; 'night': it is at or past the cut. */
  | { readonly ok: false; readonly why: 'zoo' | 'night' }

/** The park as round 4 opened in the run: the shortest replayed prefix whose park is in it (the round only rises). */
function parkAtTheLicence(run: FbRun): FbPark {
  let lo = 0
  let hi = run.steps.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (flowReplay({ seed: run.seed, steps: run.steps.slice(0, mid) }).park.round >= FIRST_ISLAND_ROUND) hi = mid
    else lo = mid + 1
  }
  return flowReplay({ seed: run.seed, steps: run.steps.slice(0, lo) }).park
}

export function islandAtTheLease(run: FbRun): FromRounds {
  const saved = flowReplay(run).park
  if (saved.attack !== null) return { ok: false, why: 'night' }
  if (saved.round < FIRST_ISLAND_ROUND) return { ok: false, why: 'zoo' }
  const lease = MOVE_CLOCK.nothingGreatMonth + MOVE_CLOCK.leaseAfter
  const zoo = zooAtTheMove(parkAtTheLicence(run), lease, false)
  return { ok: true, zoo, island: islandStart(run.seed, zoo) }
}
