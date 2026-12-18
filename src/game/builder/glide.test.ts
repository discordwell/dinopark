/**
 * The gate's check:first-half could not point at a cell after the first animal was picked (round seven,
 * 8c5f47a): the view glided from the way in to the park, and a zoom made before the glide's first
 * moving frame was put back every frame, so the view never left the hall. The player's move ends a
 * glide at once.
 */
import { describe, expect, it } from 'vitest'
import { glideOn, type Glide } from './glide.ts'

const from = { target: { x: 0, z: 0 }, step: 6 }
const to = { target: { x: 100, z: 50 }, step: 4 }
const glide: Glide = { from, to, t: 0, seconds: 1 }

describe("the view's glide", () => {
  it('ends at once when the player zooms before it has moved', () => {
    const zoomed = { target: from.target, step: 7 }
    expect(glideOn(glide, 0, zoomed, from)).toBeNull()
    expect(glideOn({ ...glide, t: 0.5 }, 1 / 60, zoomed, from)).toBeNull()
  })

  it('stands still while no time passes, and arrives where it was going', () => {
    expect(glideOn(glide, 0, from, from)?.view).toEqual(from)
    const half = glideOn(glide, 0.5, from, from)!
    expect(half.view.step).toBeCloseTo(5)
    expect(half.view.target.x).toBeCloseTo(50)
    const end = glideOn(half.glide!, 0.6, half.view, half.view)!
    expect(end.glide).toBeNull()
    expect(end.view).toEqual(to)
  })
})
