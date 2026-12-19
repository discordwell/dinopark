/**
 * The exit condition behind `pnpm proof:shapes`: a linear park and a sprawling park, built on the
 * same seed with the same animals and money, become levels that differ in the numbers the proof's
 * README tables. If the generator ever flattens the two into one shape, this fails.
 */
import { describe, expect, it } from 'vitest'
import { seedOf } from '../../src/core/ids.ts'
import { levelNumbers, turnsOf, walkFaults, walkNumbers } from './numbers.ts'
import { LINEAR_SHAPE, SPRAWLING_SHAPE } from './plans.ts'
import { BEATS, playShape } from './play.ts'
import type { SiteCell } from '../../src/contract/ids.ts'

describe('a linear and a sprawling park as levels', () => {
  const seed = seedOf(1)
  const linear = playShape(LINEAR_SHAPE, seed)
  const sprawling = playShape(SPRAWLING_SHAPE, seed)
  const a = levelNumbers(linear.start.level)
  const b = levelNumbers(sprawling.start.level)

  it('are built from the same animals, fences and money', () => {
    const pens = (r: typeof linear) => r.built.park.pens.map((p) => `${p.species}:${p.tier}`).sort()
    expect(pens(sprawling)).toEqual(pens(linear))
    // The same rounds, and the same money raised before the park opens. A round raised later pays
    // on each park's own takings (R75's Series B), so its amount differs by design.
    const kinds = (r: typeof linear) => r.built.park.rounds.map((round) => round.kind)
    const raisedBeforeOpening = (r: typeof linear) =>
      r.built.park.rounds.filter((round) => round.kind === 'seed' || round.kind === 'seriesA')
    expect(kinds(sprawling)).toEqual(kinds(linear))
    expect(raisedBeforeOpening(sprawling)).toEqual(raisedBeforeOpening(linear))
    expect(sprawling.built.park.views.length).toBe(linear.built.park.views.length)
  })

  it('both play through the breach past every photographed beat', () => {
    for (const run of [linear, sprawling]) {
      expect(run.final.act).toBe('ending')
      for (const beat of BEATS) expect(run.beats[beat].act).toBe('breach')
    }
  })

  it('walk as their shapes: no spur to nothing, and the loop walks less of its route twice', () => {
    expect(walkFaults(walkNumbers(linear.built.park), walkNumbers(sprawling.built.park))).toEqual([])
  })

  it('differ in route, stations and the ground the route covers', () => {
    // R99 (2026-12-18, gameplay round seven): the route calls at each exhibit once and its legs follow
    // the guests' walk, so the linear park's route winds with its walk (tour 44 -> 48 cells, turns 14 ->
    // 19) and the sprawling one's goes straighter (20 -> 16 turns, 67 cells). The shapes still differ by
    // length and by the ground the route covers, not by its turns: proof is asked to confirm.
    expect(b.tourCells).toBeGreaterThan(a.tourCells)
    expect(b.distinctTourCells).toBeGreaterThanOrEqual(1.4 * a.distinctTourCells)
    expect(b.stations).toBeGreaterThan(a.stations)
    // The span share's 1.5 times is deleted: it tested R85, which R112 withdrew (its lane has ended).
    expect(b.groundShare).toBeGreaterThan(a.groundShare)
    // The farthest job's lead is deleted (round fifteen): with the rifle at the door (05 rule 1) the linear park's five
    // jobs reach its far end as the sprawling one's seven do (14.1 and 13.9 cells on seed 1; 8.6 and 15.3 while R122's
    // unarmed stretch held the linear park's to four). The shapes still differ by the tour, the ground and the estimate.
    expect(b.estimateMinutes).toBeGreaterThan(a.estimateMinutes)
  })
})

describe('the walk as a route (R85)', () => {
  const cells = (...xs: number[]) => xs as SiteCell[]
  const view = (cell: number) => ({ cells: cells(cell) }) as unknown as Parameters<typeof walkNumbers>[0]['views'][number]

  it('counts a spur to a platform as a dead end and a spur to nothing as a blind one', () => {
    // 1 -> 2 -> 3 and back to 1: the spur's tip 3 is the platform's cell; then 1 -> 4 and back: nothing at 4.
    const w = walkNumbers({ walk: cells(1, 2, 3, 2, 1, 4, 1), views: [view(3)] })
    expect(w).toEqual({ walkCells: 7, walkedAgain: 3, deadEnds: 2, blindEnds: 1 })
  })

  it('finds a blind end, and a loop that saves nothing, as faults', () => {
    const tree = { walkCells: 9, walkedAgain: 4, deadEnds: 2, blindEnds: 0 }
    expect(walkFaults(tree, { ...tree, walkedAgain: 2 })).toEqual([])
    expect(walkFaults(tree, { ...tree, walkedAgain: 2, blindEnds: 1 })).toHaveLength(1)
    expect(walkFaults(tree, { ...tree, walkedAgain: 4 })).toHaveLength(1)
  })
})

describe('turnsOf', () => {
  it('counts changes of direction and ignores standing still', () => {
    // (0,0) east to (2,0), south to (2,1), stand, south to (2,2), west to (1,2): two turns.
    const cells = [0, 1, 2, 32, 32, 62, 61] as SiteCell[]
    expect(turnsOf(cells)).toBe(2)
  })
})
