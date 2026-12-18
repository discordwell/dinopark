import { describe, expect, it } from 'vitest'
import { tuneReport } from './tune-report.ts'

describe('ten minutes of the day\'s tune', () => {
  // Round two's brief: in ten minutes of an open park the tune must not repeat itself more than a few
  // bars at a time, and must have more to say than one motif on one instrument in one key.
  it('in an open park repeats nothing for more than a few bars, and moves through instruments, keys and rests', () => {
    for (const seed of [1, 2, 3]) {
      const r = tuneReport(10, 1, seed)
      expect(r.longestWholeRepeatBars).toBeLessThanOrEqual(3)
      expect(r.longestRepeatBars).toBeLessThanOrEqual(4)
      expect(Object.keys(r.leads).length).toBeGreaterThanOrEqual(3)
      expect(Object.keys(r.keys).length).toBeGreaterThanOrEqual(3)
      // Its themes come back: fewer themes than sections.
      expect(r.themes).toBeLessThan(r.sections)
      expect(r.longestRestSeconds).toBeGreaterThanOrEqual(10)
    }
  })

  // Found measuring round one's tune: the seed round (the first minutes of every game) had no melody at
  // all, only six bars of broken chord that came round for ten minutes, twenty bars at a time.
  it('in the seed round has a melody of its own, sparse, and no long loop of accompaniment', () => {
    const r = tuneReport(10, 0.15, 1)
    expect(r.leads.marimba ?? 0).toBeGreaterThan(50)
    expect(r.longestWholeRepeatBars).toBeLessThanOrEqual(6)
  })
})
