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
import { beforeTheGatesName } from '../breach/wayBodies.ts'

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

  // Map night round four (the coordinating session's ruling O, R208): bunting and its swallowtails stood 7 m before the town
  // gate's name on compact and exposed; where the night keeps out (in front of its names) none of the walk's life stands.
  it("none of the walk's life where the night keeps it out; the rest where the day laid it", () => {
    const night = walkLife(site, meadow).night
    const flags = night.find((e) => e.asset === 'prop.flags')!
    const near = (p: { x: number; z: number }) => Math.abs(p.x - flags.at.x) < 3 && Math.abs(p.z - flags.at.z) < 3
    const all = nightLife(site, meadow, [], []).laid
    const cleared = nightLife(site, meadow, [], [], near).laid
    expect(all.some((e) => e.key === flags.key)).toBe(true)
    expect(cleared.some((e) => e.key === flags.key)).toBe(false)
    expect(cleared.some((e) => near(e.at))).toBe(false)
    expect(cleared).toEqual(all.filter((e) => !near(e.at)))
  })

  // The merge of the map night's round four with R212: the walk's life left out before the gate's names is left out by the
  // rules, so neither its picture nor its body stands there (the game once took it out only where it drew it).
  it("map night (R208) with R212: none of the walk's life, nor a body of it, stands before the town gate's names on the three test parks", () => {
    let before = 0
    for (const name of ['compact', 'sprawling', 'exposed'] as const) {
      const { act } = referenceWayPark(name)
      const way = act.level.way!
      const laid = breachScenery(act.level, act.park, act.risk).life!.laid
      expect(laid.filter((e) => beforeTheGatesName(way, e.at)).map((e) => e.key), name).toEqual([])
      const bodies = act.level.geometry.colliders.filter((c) => c.id.startsWith('body:') && laid.every((e) => !c.id.includes(e.key)))
      for (const c of bodies) expect(c.id.startsWith('body:stall:') || c.id.startsWith('body:table:') || c.id.startsWith('body:pole:') || c.id.startsWith('body:signpost:'), `${name} ${c.id}`).toBe(false)
      before += walkLife({ ...site, cellWorldMetres: act.level.cellWorldMetres }, meadowOf(act.park)).night.filter((e) => beforeTheGatesName(way, e.at)).length
    }
    // The day laid some there: the case is met on these parks.
    expect(before).toBeGreaterThan(0)
  }, 120_000)

  it("R212: no piece of the walk's life stands within reach of a job's box on the three test parks", () => {
    for (const name of ['compact', 'sprawling', 'exposed'] as const) {
      for (const act of [referenceWayPark(name).today, referenceWayPark(name).act]) {
        const life = breachScenery(act.level, act.park, act.risk).life!
        for (const r of act.level.relays) for (const e of life.laid) expect(Math.hypot(e.at.x - r.box.x, e.at.z - r.box.z), `${name} job ${r.id} ${e.key}`).toBeGreaterThan(1.5)
      }
    }
  }, 120_000)
})
