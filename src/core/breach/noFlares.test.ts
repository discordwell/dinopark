// R153 (2026-12-19, 05 decision 9; the coordinator's (B) at 08:46Z): the flares go with nothing in their place, and
// contain is not offered until the shell is built. Stranger Q: the flare "lit itself at the first crate and F did nothing".
import { describe, expect, test } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { PublicPark } from '../../contract/park.ts'
import { seedOf } from '../ids.ts'
import { generateBreachLevel } from '../../level/generate.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { startBreach } from './start.ts'

describe('R153: no flares, and no contain until the shell', () => {
  test('a level made for a park past the contain line does not offer contain', () => {
    const park = buildPark(PLANS.THRILL_SEEKER)
    const past: PublicPark = { ...park, ipo: { ...park.ipo, pastContainLine: true } }
    expect(generateBreachLevel(past, riskOf(PLANS.THRILL_SEEKER), seedOf(1)).ending.containOffered).toBe(false)
  })

  test('the night holds no flare: not in the input, the kit at the cut, or the level', () => {
    const park = buildPark(PLANS.THRILL_SEEKER)
    const level = generateBreachLevel(park, riskOf(PLANS.THRILL_SEEKER), seedOf(1))
    const b = startBreach(park, riskOf(PLANS.THRILL_SEEKER), level)
    expect(IDLE_INPUT).not.toHaveProperty('flare')
    expect(level.start).toEqual({ rounds: level.start.rounds })
    for (const key of ['flares', 'flaredStations', 'activeFlares']) expect(b).not.toHaveProperty(key)
  })
})
