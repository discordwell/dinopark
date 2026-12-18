import { expect, it } from 'vitest'
import { seedOf } from '../ids.ts'
import { PERSONAS } from '../scripted/personas.ts'
import { cutCases } from './cutMoments.ts'
import { nightLine } from './night.ts'

// R109's ground: the cut can come at any moment. A dozen moments of each scripted player's first half on seed 3.
it.each(PERSONAS)('the cut at a dozen moments of %s on seed 3 starts a night the skilled player ends', (persona) => {
  const cases = cutCases(persona, seedOf(3))
  expect(cases.length).toBeGreaterThanOrEqual(12)
  for (const c of cases) {
    const line = `${persona} seed 3, ${c.moment}: ${nightLine(c.night)}${c.supplied.length ? ` (supplied ${c.supplied.map((s) => s.what).join(', ')})` : ''}`
    expect(c.night.ending, line).not.toBeNull()
  }
}, 900_000)
