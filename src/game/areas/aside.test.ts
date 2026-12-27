/** What gives way to what, before the click (D294). day-6: a yard's lane "had pushed the pen aside without a word". */
import { describe, expect, it } from 'vitest'
import { cornerUnder } from '../../core/areas/fits.ts'
import { KIND, N, W, type FbPark, type FbPiece } from '../../core/frontback/park.ts'
import { SW } from '../../core/frontback/pieces.ts'
import { asideFor, goesFor } from './aside.ts'

/** Open ground with a keepers' lane down column 10. */
const kind = Uint8Array.from({ length: N }, (_, c) => (c % W === 10 ? KIND.lane : KIND.free))
const site = { kind, owner: new Int16Array(N).fill(-1), terrain: new Array(N).fill('open'), pens: [], buildings: [], decor: [] } as unknown as FbPark
/** Where a thing three squares wide has room. */
const corners = Array.from({ length: N }, (_, c) => c).filter((c) => c % W <= W - 3 && c / W < 18 && [0, 1, 2].every((i) => c % W + i !== 10))

describe('a thing in the hand', () => {
  it('that has moved aside from the pointer says what is in the way there, and which squares of it', () => {
    const hover = 8 * W + 10, corner = cornerUnder(corners, 3, hover)
    expect(corner).not.toBe(7 * W + 9)
    expect(asideFor(site, 3, hover, corner)).toEqual({ what: 'the keepers’ lane', cells: [7 * W + 10, 8 * W + 10, 9 * W + 10] })
  })
  it('says nothing where it stands under the pointer, or where only it itself is there', () => {
    expect(asideFor(site, 3, 8 * W + 4, cornerUnder(corners, 3, 8 * W + 4))).toBeNull()
    // Carried two squares on: its own old ground is in nobody's way.
    const own = { ...site, kind: kind.map((k, c) => ([20, 21, 22].includes(c % W) && [7, 8, 9].includes(Math.floor(c / W)) ? KIND.pen : k)), owner: Int16Array.from({ length: N }, (_, c) => ([20, 21, 22].includes(c % W) && [7, 8, 9].includes(Math.floor(c / W)) ? 5 : -1)) } as unknown as FbPark
    expect(asideFor(own, 3, 8 * W + 21, 7 * W + 23, 5)).toBeNull()
  })
})

it('marks what a new way takes away of his own, where it stands', () => {
  const piece = (id: number, spot: number): FbPiece => ({ id, kind: 'bench', spot, turn: 'south', look: 0, ink: 0, day: 0 }) as FbPiece, was = { decor: [piece(1, 5 * SW + 7), piece(2, 5 * SW + 9)] }
  expect(goesFor(was, { decor: [was.decor[1]!] })).toEqual([5 * SW + 7])
  expect(goesFor(was, was)).toEqual([])
})
