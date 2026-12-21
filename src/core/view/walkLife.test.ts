/**
 * The walk's life at night (src/core/view/walkLife.ts `nightLife`): the night's pieces stand where the day laid them, a
 * piece on a fixture only the night has is left out and not moved, and a banner post beside a standing kiosk comes down.
 * R212 (ruling S): the jobs' boxes, drawn each frame and so never among the scenery, count as such a fixture: on
 * sprawling a Pip sign stood in job 0's case, and once the Pip signs had bodies it would have closed the box.
 */
import { describe, expect, it } from 'vitest'
import type { EntityView } from '../../contract/view.ts'
import { SITE } from '../data/scale.ts'
import { meadowOf } from './parkPlan.ts'
import { buildPark, PLANS } from '../../testing/parks.ts'
import { nightLife, walkLife } from './walkLife.ts'
import { referenceWayPark } from '../testing/wayParks.ts'
import { breachScenery } from './firstPersonView.ts'

const park = buildPark(PLANS.THRILL_SEEKER)
const site = { width: SITE.width, height: SITE.height, cellWorldMetres: 24 }
const meadow = meadowOf(park)
const thing = (key: string, asset: EntityView['asset'], at: { x: number; z: number }): EntityView =>
  ({ key, asset, at: { x: at.x, y: 0, z: at.z }, facing: 0, clip: null, clipTime: 0, scale: 1, length: null, tint: 'none' }) as EntityView

describe('the walk and the meadow at night, laid as the day lays them', () => {
  it("the night's walk pieces stand where the day laid them, and a piece on a night-only fixture is left out, not moved", () => {
    const night = walkLife(site, meadow).night
    expect(night.length).toBeGreaterThan(0)
    const { laid } = nightLife(site, meadow, [], [])
    expect(laid).toEqual(night)
    const first = night[0]!
    const blocked = nightLife(site, meadow, [thing('relay:0', 'relay.box', first.at)], []).laid
    expect(blocked.some((n) => n.key === first.key)).toBe(false)
    expect(blocked.length).toBe(laid.length - 1)
    // The same for a job's box the scenery never draws.
    const boxed = nightLife(site, meadow, [], [{ x: first.at.x + 1, z: first.at.z }]).laid
    expect(boxed.some((n) => n.key === first.key)).toBe(false)
    expect(boxed.length).toBe(laid.length - 1)
  })

  // Round nine (look, 2026-12-18): the banner survey never saw the walk's kiosks, so a stall stood lit with a battery banner beside it.
  it('a banner post beside a lit kiosk comes down and the kiosk stays; a banner away from every kiosk stands', () => {
    const kiosk = walkLife(site, meadow).night.find((e) => e.asset === 'prop.ices')!
    expect(kiosk).toBeDefined()
    const post = (key: string, dx: number) => ({ ...thing(key, 'prop.lamp', { x: kiosk.at.x + dx, z: kiosk.at.z }), clip: 'dead' }) as EntityView
    const { down, laid } = nightLife(site, meadow, [post('banner:0', 1), post('banner:1', 400)], [])
    expect(down).toEqual(['banner:0'])
    expect(laid.some((e) => e.key === kiosk.key)).toBe(true)
  })

  it("R212: no piece of the walk's life stands within reach of a job's box on the three test parks", () => {
    for (const name of ['compact', 'sprawling', 'exposed'] as const) {
      for (const act of [referenceWayPark(name).today, referenceWayPark(name).act]) {
        const life = breachScenery(act.level, act.park, act.risk).life!
        for (const r of act.level.relays) for (const e of life.laid) expect(Math.hypot(e.at.x - r.box.x, e.at.z - r.box.z), `${name} job ${r.id} ${e.key}`).toBeGreaterThan(1.5)
      }
    }
  }, 120_000)
})
