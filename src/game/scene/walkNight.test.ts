import { describe, expect, it } from 'vitest'
import type { EntityView } from '../../contract/view.ts'
import { SITE } from '../../core/data/scale.ts'
import { meadowOf } from '../../core/view/parkPlan.ts'
import { nightLife } from '../../core/view/walkLife.ts'
import { buildPark, PLANS } from '../../testing/parks.ts'
import { walkNight } from './walkNight.ts'

const park = buildPark(PLANS.THRILL_SEEKER)
const site = { width: SITE.width, height: SITE.height, cellWorldMetres: 24 }
const meadow = meadowOf(park)

describe('the walk and the meadow at night, drawn as the rules leave them (R212)', () => {
  it("draws the rules' pieces and takes down the banners they name, and lays the meadow's flowers", () => {
    const kiosk = nightLife(site, meadow, [], []).laid.find((e) => e.asset === 'prop.ices')!
    const post = (key: string, dx: number) => ({ key, asset: 'prop.lamp', at: { x: kiosk.at.x + dx, y: 0, z: kiosk.at.z }, facing: 0, clip: 'dead', clipTime: 0, scale: 1, length: null, tint: 'none' }) as EntityView
    const given = [post('banner:0', 1), post('banner:1', 400)]
    const life = nightLife(site, meadow, given, [])
    const { standing, laid } = walkNight(site, meadow, given, life)
    expect(standing.map((e) => e.key)).toEqual(['banner:1'])
    for (const e of life.laid) expect(laid.some((n) => n.key === `night:${e.key}` && n.at.x === e.at.x && n.at.z === e.at.z)).toBe(true)
    expect(laid.some((e) => e.asset === 'plant.meadow')).toBe(true)
  })

})
