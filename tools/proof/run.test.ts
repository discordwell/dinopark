/** Unit `proof`: the pure helpers a run is played and replayed by (run.ts), and the player against the Node engine. */
import { describe, expect, it } from 'vitest'
import { seedOf } from '../../src/core/ids.ts'
import { proofPlayer } from './player.ts'
import { jsonDiff, nodeEngine, overBudget, playRun, replayTranscript } from './run.ts'

describe('jsonDiff', () => {
  it('is null for equal values, key order aside', () => {
    expect(jsonDiff({ a: 1, b: [1, { c: 'x' }] }, { b: [1, { c: 'x' }], a: 1 })).toBeNull()
  })

  it('names the first differing path and both values', () => {
    expect(jsonDiff({ a: { b: [1, 2] } }, { a: { b: [1, 3] } })).toBe('$.a.b[1]: 2 != 3')
    expect(jsonDiff({ a: 1 }, { a: 1, z: null })).toBe('$.z: missing != null')
    expect(jsonDiff([1], [1, 2])).toBe('$.length: 1 != 2')
    expect(jsonDiff({ a: [] }, { a: {} })).toBe('$.a: array != object')
  })
})

describe('overBudget', () => {
  it('is spent at either limit', () => {
    const budget = { moves: 10, clockSeconds: 60 }
    expect(overBudget(budget, 9, 59.9)).toBe(false)
    expect(overBudget(budget, 10, 0)).toBe(true)
    expect(overBudget(budget, 0, 60)).toBe(true)
  })
})

describe("the proof's player in Node", () => {
  // r1: all five acts in order, through the same calls the page makes, and a transcript that replays.
  it('r1: plays seed 1 from the seed act to the ending, and its transcript replays to the same state', async () => {
    const seed = seedOf(1)
    // Each time the player steps into a station, by station. Gameplay saw it go in and out of one
    // about 25 times in a row on seed 1 (asks/proof.md, 2026-12-18 01:46Z): fodder farther off than
    // it fires sent it in, and its goal walked it out again.
    const entries = new Map<number, number>()
    const run = await playRun(seed, nodeEngine(seed), proofPlayer(), { moves: 20_000, clockSeconds: 7200 }, {
      afterMove(before, after) {
        if (before.act !== 'breach' || after.act !== 'breach') return
        const into = after.breach.player.inside
        if (into !== null && before.breach.player.inside !== into) entries.set(into, (entries.get(into) ?? 0) + 1)
      },
    })
    expect(run.ended).toBe(true)
    expect(Math.max(0, ...entries.values()), JSON.stringify([...entries])).toBeLessThanOrEqual(5)
    expect(run.acts.map((a) => a.act)).toEqual(['seed', 'demoDay', 'build', 'operations', 'ipo', 'breach', 'ending'])
    const replayed = await replayTranscript(run.transcript, seed)
    expect(jsonDiff(run.final, replayed)).toBeNull()
  }, 60_000)

  // A relay's solid case keeps the body 2 m off its box: the player held use only nearer than 2 m,
  // so on seed 3's second relay it pushed on the case for 6,700 moves and died there twice.
  it('r2: on seed 3 the player reaches every relay it walks to, and ends in under 4,000 moves', async () => {
    const seed = seedOf(3)
    const run = await playRun(seed, nodeEngine(seed), proofPlayer(), { moves: 20_000, clockSeconds: 7200 })
    expect(run.ended).toBe(true)
    expect(run.moves).toBeLessThan(4000)
  }, 60_000)
})
