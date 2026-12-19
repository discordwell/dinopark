/**
 * 07 step 10's last sentence: "A save made in rounds 4 to 6 opens at the lease with the zoo it holds." The six rounds'
 * run (fbSaving's own key) read by the island day when the island day holds no run of its own (round twenty-four,
 * step 3): one in rounds 1 to 3 goes on where it stands, the zoo being the same game; one in rounds 4 to 6 opens on the
 * island at the lease (core's islandAtTheLease), the zoo's run kept to round 4's opening, the move's moment; one at or
 * past the cut is the six rounds' night's, and is left to them.
 */
import { islandAtTheLease } from '../../core/island/fromRounds.ts'
import type { Island, ZooAtTheMove } from '../../core/island/state.ts'
import { atTheMove, flowReplay, MOVE_AT_ROUND, type FbRun } from '../../core/view/fbFlow.ts'

export type FromSixRounds =
  /** In rounds 1 to 3: the same run, played on where it stands. */
  | { readonly at: 'zoo'; readonly run: FbRun }
  /** In rounds 4 to 6: the run to round 4's opening (at the move), the zoo it lands at the lease, and the island it lands. */
  | { readonly at: 'lease'; readonly run: FbRun; readonly zoo: ZooAtTheMove; readonly island: Island }

/** The shortest start of `run` that stands at the move (round 4's letter, after round 3's verdict is read): the round only rises. */
function toTheMove(run: FbRun): FbRun {
  let lo = 0
  let hi = run.steps.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (flowReplay({ seed: run.seed, steps: run.steps.slice(0, mid) }).park.round >= MOVE_AT_ROUND) hi = mid
    else lo = mid + 1
  }
  // Round 4 begins at round 3's verdict; its letter comes with the verdict read, the run's next step.
  for (let n = lo; n <= run.steps.length; n++) {
    const prefix = { seed: run.seed, steps: run.steps.slice(0, n) }
    const at = flowReplay(prefix)
    if (atTheMove(at)) return prefix
    if (at.beat.kind !== 'verdict') break
  }
  throw new Error('toTheMove: round 4 opened on no letter')
}

/** What the island day makes of a run the six rounds saved; null for one at or past the cut. */
export function fromSixRounds(run: FbRun): FromSixRounds | null {
  const opened = islandAtTheLease(run)
  if (opened.ok) return { at: 'lease', run: toTheMove(run), zoo: opened.zoo, island: opened.island }
  return opened.why === 'zoo' ? { at: 'zoo', run } : null
}
