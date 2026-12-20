/**
 * Round twenty-four, step 3 (07 step 10's last sentence): a run the six rounds saved, read by the island day. A
 * follower's run saved in round 5 opens at the lease: the zoo's run stops at the move, and the island is the one core's
 * islandAtTheLease lands. One saved in round 2 goes on as it stands; one at the cut is left to the six rounds' night.
 */
import { describe, expect, it } from 'vitest'
import { islandAtTheLease } from '../../core/island/fromRounds.ts'
import { playFollower } from '../../core/testing/fbPlay.ts'
import { atTheMove, flowReplay, type Flow } from '../../core/view/fbFlow.ts'
import { fromSixRounds } from './fromSixRounds.ts'

const SEED = 4
const inRound = (round: number) => (f: Flow): boolean => f.park.round === round && f.beat.kind === 'build' && f.steps.at(-1)?.kind === 'act'

describe('a six rounds save in the island day', () => {
  it('opens a run saved in rounds 4 to 6 at the lease, its zoo at the move', () => {
    const five = playFollower(SEED, inRound(4))
    const run = { seed: SEED, steps: five.steps }
    const got = fromSixRounds(run)
    if (got?.at !== 'lease') throw new Error(`not at the lease: ${got?.at}`)
    expect(atTheMove(flowReplay(got.run))).toBe(true)
    expect(got.run.steps).toEqual(run.steps.slice(0, got.run.steps.length))
    const want = islandAtTheLease(run)
    expect(want.ok && got.island).toEqual(want.ok && want.island)
    expect(got.island.month).toBe(0)
  }, 240_000)

  it('plays a run in rounds 1 to 3 on where it stands, and leaves one at the cut to the six rounds', () => {
    const two = playFollower(SEED, inRound(1))
    expect(fromSixRounds({ seed: SEED, steps: two.steps })).toEqual({ at: 'zoo', run: { seed: SEED, steps: two.steps } })
    expect(fromSixRounds({ seed: SEED, steps: playFollower(SEED, (f) => f.beat.kind === 'end').steps })).toBeNull()
  }, 240_000)
})
