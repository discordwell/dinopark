/** R85: a drag with the walk tool lays a line of cells the way the pointer went. */
import { describe, expect, it } from 'vitest'
import { drawTo } from './isoPointer.ts'

describe('a drawn line', () => {
  it('fills the cells between two the pointer crossed, one side then the other, as a road is laid', () => {
    expect(drawTo([{ i: 0, j: 0 }], { i: 2, j: 1 })).toEqual([{ i: 0, j: 0 }, { i: 1, j: 0 }, { i: 2, j: 0 }, { i: 2, j: 1 }])
  })

  it('takes the line back when the pointer comes back over it', () => {
    const out = drawTo([{ i: 0, j: 0 }, { i: 1, j: 0 }, { i: 2, j: 0 }], { i: 1, j: 0 })
    expect(out).toEqual([{ i: 0, j: 0 }, { i: 1, j: 0 }])
  })

  it('starts where the press is when there is no line yet', () => {
    expect(drawTo([], { i: 4, j: 5 })).toEqual([{ i: 4, j: 5 }])
  })
})
