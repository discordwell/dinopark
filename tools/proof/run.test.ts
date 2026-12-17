/** Unit `proof`: the pure helpers behind `pnpm play:headless`, and the player against the Node engine. */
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
    const run = await playRun(seed, nodeEngine(seed), proofPlayer(), { moves: 20_000, clockSeconds: 7200 })
    expect(run.ended).toBe(true)
    expect(run.acts.map((a) => a.act)).toEqual(['seed', 'demoDay', 'build', 'operations', 'ipo', 'breach', 'ending'])
    const replayed = await replayTranscript(run.transcript, seed)
    expect(jsonDiff(run.final, replayed)).toBeNull()
  }, 60_000)
})
