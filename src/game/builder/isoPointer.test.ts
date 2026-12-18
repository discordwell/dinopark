/** R85: a drag with the walk tool lays a line of cells the way the pointer went. */
import { describe, expect, it } from 'vitest'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { drawTo, panBy } from './isoPointer.ts'

describe('the pan keys', () => {
  const far = (v: { x: number; z: number }) => Math.hypot(v.x, v.z)
  it('never move the view further in one slow frame than in a quick one (a stranger at three frames a second was thrown to the map edge)', () => {
    const quick = far(panBy(1, 0, PLAN_LOOK.panStepSeconds, 4))
    expect(quick).toBeGreaterThan(0)
    expect(far(panBy(1, 0, 0.35, 4))).toBeCloseTo(quick, 6)
    expect(far(panBy(1, 0, 5, 4))).toBeCloseTo(quick, 6)
  })
  it('move a held key steadily: the same distance each frame of the same length', () => {
    const a = panBy(0, 1, 1 / 60, 4), b = panBy(0, 1, 1 / 60, 4)
    expect(a).toEqual(b)
    expect(far(panBy(0, 1, 1 / 30, 4))).toBeCloseTo(2 * far(a), 6)
  })
})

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
