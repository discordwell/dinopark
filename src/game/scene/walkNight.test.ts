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
    const { laid } = walkNight(site, meadow, [])
    for (const e of night) expect(laid.some((n) => n.key === `night:${e.key}` && n.at.x === e.at.x && n.at.z === e.at.z)).toBe(true)
    const first = night[0]!
    const box = { key: 'relay:0', asset: 'relay.box', at: first.at, facing: 0, clip: null, clipTime: 0, scale: 1, length: null, tint: 'none' } as EntityView
    const blocked = walkNight(site, meadow, [box]).laid
    expect(blocked.some((n) => n.key === `night:${first.key}`)).toBe(false)
    expect(blocked.length).toBe(laid.length - 1)
  })

  // Round nine (look, 2026-12-18): the banner survey never saw the walk's kiosks, so a stall stood lit with a battery banner beside it.
  it('a banner post beside a lit kiosk comes down and the kiosk stays; a banner away from every kiosk stands', () => {
    const kiosk = walkLife(site, meadow).night.find((e) => e.asset === 'prop.ices')!
    expect(kiosk).toBeDefined()
    const post = (key: string, dx: number) => ({ key, asset: 'prop.lamp', at: { x: kiosk.at.x + dx, y: 0, z: kiosk.at.z }, facing: 0, clip: 'dead', clipTime: 0, scale: 1, length: null, tint: 'none' }) as EntityView
    const { standing, laid } = walkNight(site, meadow, [post('banner:0', 1), post('banner:1', 400)])
    expect(standing.map((e) => e.key)).toEqual(['banner:1'])
    expect(laid.some((e) => e.key === `night:${kiosk.key}`)).toBe(true)
  })
})
