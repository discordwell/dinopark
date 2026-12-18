import { describe, expect, it } from 'vitest'
import type { EntityView } from '../../contract/view.ts'
import { SITE } from '../../core/data/scale.ts'
import { meadowOf } from '../../core/view/builderView.ts'
import { buildPark, PLANS } from '../../testing/parks.ts'
import { walkLife } from '../builder/walkLife.ts'
import { walkNight } from './walkNight.ts'

const park = buildPark(PLANS.THRILL_SEEKER)
const site = { width: SITE.width, height: SITE.height, cellWorldMetres: 24 }
const meadow = meadowOf(park)

describe('the walk and the meadow at night, laid as the day lays them', () => {
  it('the night\'s walk pieces stand where the day laid them, and a piece on a night-only fixture is left out, not moved', () => {
    const night = walkLife(site, meadow).night
    expect(night.length).toBeGreaterThan(0)
    const laid = walkNight(site, meadow, [])
    for (const e of night) expect(laid.some((n) => n.key === `night:${e.key}` && n.at.x === e.at.x && n.at.z === e.at.z)).toBe(true)
    const first = night[0]!
    const box = { key: 'relay:0', asset: 'relay.box', at: first.at, facing: 0, clip: null, clipTime: 0, scale: 1, length: null, tint: 'none' } as EntityView
    const blocked = walkNight(site, meadow, [box])
    expect(blocked.some((n) => n.key === `night:${first.key}`)).toBe(false)
    expect(blocked.length).toBe(laid.length - 1)
  })
})
