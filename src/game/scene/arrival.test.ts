/**
 * The way in at night (art/arrival, src/game/scene/arrival.ts): beyond the south wall at the hall,
 * and dark, so no light out there can be taken for the way out.
 */
import { describe, expect, test } from 'vitest'
import type { EntityView } from '../../contract/view.ts'
import { CELL_WORLD_METRES as M, SITE } from '../../core/data/scale.ts'
import { arrivalScenery } from './arrival.ts'
import { entityLights } from './night.ts'

const hall: EntityView = { key: 'building:visitorCenter', asset: 'building.visitor-center', at: { x: 264, y: 0, z: SITE.height * M - M / 2 }, facing: 0, clip: null, clipTime: 0, scale: 1, length: null, tint: 'none' }

describe('the way in at night', () => {
  test('stands outside the site, south of the hall, with the fallen gate on the hall’s line', () => {
    const way = arrivalScenery([hall])
    const gate = way.find((e) => e.asset === 'gate.site')!
    expect(gate.at.x).toBe(hall.at.x)
    expect(gate.at.z).toBeGreaterThan(SITE.height * M)
    // The join reaches back to the hall, and one bunch of balloons is caught on the hall's glass.
    for (const e of way.filter((e) => e.key !== 'border:join' && e.asset !== 'prop.balloons')) expect(e.at.z).toBeGreaterThanOrEqual(SITE.height * M)
  })

  test('carries no light at all', () => {
    expect(arrivalScenery([hall]).flatMap(entityLights)).toEqual([])
  })

  test('is not there without a hall, and is not added twice', () => {
    expect(arrivalScenery([])).toEqual([])
    const way = arrivalScenery([hall])
    expect(arrivalScenery([hall, ...way])).toEqual([])
  })
})
