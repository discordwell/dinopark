/**
 * 07's build order, step 10's last sentence: a save made in rounds 4 to 6 opens at the lease with the zoo it holds. The
 * builder's save is its run; a scripted follower's run is saved in the licence round (round 4) and in round 5, in
 * round 2, and at the cut, and each is opened.
 */
import { describe, expect, it } from 'vitest'
import { MOVE_CLOCK } from '../data/theMove.ts'
import { readPark } from '../frontback/rules.ts'
import { playFollower } from '../testing/fbPlay.ts'
import type { Flow } from '../view/fbFlow.ts'
import { islandAtTheLease } from './fromRounds.ts'
import { landingPriceM } from './start.ts'
import { zooAtTheMove } from './zoo.ts'

const SEED = 4
const played = (stop: (f: Flow) => boolean): Flow => playFollower(SEED, stop)
const inRound = (round: number) => (f: Flow): boolean => f.park.round === round && f.beat.kind === 'build' && f.steps.at(-1)?.kind === 'act'

describe('a save made in rounds 4 to 6 (07 step 10)', () => {
  it('opens at the lease (the licence) with the zoo as round 4 opened, as a player who moves at the lease lands', () => {
    const opening = played((f) => f.park.round === 3)
    const lease = MOVE_CLOCK.nothingGreatMonth + MOVE_CLOCK.leaseAfter
    const want = zooAtTheMove(opening.park, lease, false)
    const four = played(inRound(3))
    const five = played(inRound(4))
    expect([four.park.round, five.park.round]).toEqual([3, 4])
    for (const f of [four, five]) {
      const opened = islandAtTheLease({ seed: SEED, steps: f.steps })
      if (!opened.ok) throw new Error(opened.why)
      expect(opened.zoo).toEqual(want)
      expect(opened.zoo.crates.map((c) => c.name)).toEqual(readPark({ ...opening.park, round: 2 }).pens.map((p) => p.pen.name))
      const island = opened.island
      expect([island.month, island.seed, island.lease]).toEqual([0, SEED, { leaseMonth: lease, movedMonth: lease }])
      expect(island.cashM).toBeCloseTo(want.cashM - landingPriceM(island.zones[island.landing]!))
      // It can open its crates: the island never lands in debt from a save (seed 4's round 4 save, as saved, would).
      expect(island.cashM).toBeGreaterThan(island.crates.length)
    }
  }, 120_000)

  it('leaves a run in the zoo where it stands, and a run at the cut to the night', () => {
    expect(islandAtTheLease({ seed: SEED, steps: played(inRound(1)).steps })).toEqual({ ok: false, why: 'zoo' })
    expect(islandAtTheLease({ seed: SEED, steps: played((f) => f.beat.kind === 'end').steps })).toEqual({ ok: false, why: 'night' })
  }, 240_000)
})
