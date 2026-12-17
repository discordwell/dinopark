/** R38: small people walk the walk, placed from the walk and the clock alone. */
import { describe, expect, it } from 'vitest'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { cellCentreWorld } from '../ids.ts'
import { buildPark, PLANS } from '../../testing/parks.ts'
import { walkers } from './guests.ts'

describe('guests on the walk', () => {
  const walk = buildPark(PLANS.THRILL_SEEKER).walk

  it('the same walk and time place the same crowd; a later time moves it', () => {
    expect(walkers(walk, M, 12.5)).toEqual(walkers(walk, M, 12.5))
    expect(walkers(walk, M, 13)).not.toEqual(walkers(walk, M, 12.5))
    expect(walkers(walk, M, 0).length).toBeGreaterThan(walk.length)
  })

  it('every guest stands on the walk, within its cells', () => {
    const centres = walk.map((c) => cellCentreWorld(c, M))
    for (const t of [0, 7.3, 29.9]) {
      for (const g of walkers(walk, M, t)) {
        const near = Math.min(...centres.map((c) => Math.max(Math.abs(c.x - g.x), Math.abs(c.z - g.z))))
        expect(near).toBeLessThanOrEqual(M / 2)
      }
    }
  })

  it('no walk, no guests', () => {
    expect(walkers([], M, 3)).toEqual([])
  })
})
