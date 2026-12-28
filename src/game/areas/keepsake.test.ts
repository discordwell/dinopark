/** Where the photograph of the zoo's last evening can stand on the island (D295): day-6 "would have hung that up". */
import { expect, it } from 'vitest'
import type { Isle } from '../../core/areas/state.ts'
import { KIND, N, W, type FbPark, type FbPiece } from '../../core/frontback/park.ts'
import { spotUnder } from '../../core/frontback/pieces.ts'
import { photoAt, photoFits } from './keepsake.ts'

/** Open ground with a pen down column 10. */
const site = { kind: Uint8Array.from({ length: N }, (_, c) => (c % W === 10 ? KIND.pen : KIND.free)), terrain: new Array(N).fill('open'), decor: [] } as unknown as FbPark
const isle = (on: FbPark): Isle => ({ areas: [{ id: 'stables1@1,1', site: on }] }) as unknown as Isle, kept = { url: 'data:image/jpeg;base64,', says: 'Our last day with the town.' }

it('stands on free ground with room for both its posts, and on nothing that is planted there', () => {
  expect(photoFits(site, 100, 100)).toBe(true)
  // A post in the pen, though its middle is outside it.
  expect(photoFits(site, 237, 100)).toBe(false)
  const bench = { id: 1, kind: 'bench', spot: spotUnder(100, 100), turn: 'south', look: 0, ink: 0, day: 0 } as unknown as FbPiece
  expect(photoFits({ ...site, decor: [bench] }, 100, 100)).toBe(false)
})
it('is where he stood it, and on the hotel again where that ground is taken or that land is not his', () => {
  const at = { area: 'stables1@1,1', x: 100, z: 100 }
  expect(photoAt({ ...kept, at }, isle(site))).toEqual(at)
  expect(photoAt(kept, isle(site))).toBeNull()
  expect(photoAt({ ...kept, at: { ...at, area: 'moon' } }, isle(site))).toBeNull()
  expect(photoAt({ ...kept, at }, isle({ ...site, kind: new Uint8Array(N).fill(KIND.building) } as FbPark))).toBeNull()
})
