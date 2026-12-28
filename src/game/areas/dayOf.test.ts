/** A pen of an area given another ground is laid again (R301): the area's day was kept by a key that did not know a pen's own look. */
import { expect, it } from 'vitest'
import { landIsle } from '../../core/areas/acts.ts'
import { onSite } from '../../core/areas/site.ts'
import { withKind } from '../../core/testing/isleWith.ts'
import type { Area } from '../../core/areas/state.ts'
import { fbExhibits, fbMeadow } from '../builder/fbScene.ts'
import { splitStill } from '../builder/still.ts'
import { areaEntities } from './areaEntities.ts'
import { areaDay } from './dayOf.ts'

it('draws a pen as the player has dressed it', () => {
  const dayOf = areaDay()
  const laid = (a: Area) => { const all = areaEntities(a); return dayOf(splitStill(all).still, fbExhibits(a.site), fbMeadow(a.site), all).park }
  const { area: plain } = withKind(landIsle(7, { cashM: 900, crates: [] }), 'stables'), id = plain.site.pens[0]!.id
  const out = onSite(plain, { type: 'dress', id, look: { fence: 0, ground: 2, plants: 1, sign: 0 } }, 0)
  if (!out.ok) throw new Error(JSON.stringify(out.refusal))
  const before = laid(plain)
  expect(laid(plain)).toBe(before)
  expect(laid(out.area)).not.toBe(before)
  expect(laid(out.area)).not.toEqual(before)
})
