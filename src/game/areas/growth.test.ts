/** What grows on the open ground (core/frontback/growth.ts) as an area's day draws it: every clump, at its place, and none on what he built. */
import { expect, it } from 'vitest'
import { areaSpec } from '../../core/data/areas.ts'
import { growthOf } from '../../core/frontback/growth.ts'
import { newArea } from '../../core/areas/site.ts'
import { withEmpty } from '../../core/areas/empty.ts'
import { fbExhibits, fbMeadow } from '../builder/fbScene.ts'
import { splitStill } from '../builder/still.ts'
import { areaEntities } from './areaEntities.ts'
import { areaDay } from './dayOf.ts'

it('is drawn whole on an area as it is bought', () => {
  const area = newArea(7, 'stables', 0), site = withEmpty(area.site), all = areaEntities(area), { still } = splitStill(all), day = areaDay(areaSpec(area.id).land)(still, fbExhibits(site), fbMeadow(site), all)
  const grown = growthOf(area.site, area.ride ?? []), drawn = day.park.filter((e) => e.asset === 'growth.clump')
  const open = area.site.terrain.filter((t) => t === 'open').length
  expect(grown.length).toBeGreaterThan(open / 14)
  expect(grown.length).toBeLessThan(open / 4)
  expect(drawn.map((e) => `${e.at.x.toFixed(2)},${e.at.z.toFixed(2)}`).sort()).toEqual(grown.map((g) => `${g.at.x.toFixed(2)},${g.at.z.toFixed(2)}`).sort())
})
