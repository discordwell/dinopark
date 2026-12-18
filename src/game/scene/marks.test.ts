import { describe, expect, it } from 'vitest'
import { FAR_LIGHTS, LEAD_POINTER, MARK_REACH } from '../../core/data/look.ts'
import { edgePointer, markShows } from './marks.ts'

describe('which marks a frame draws', () => {
  // Found by both strangers through the test door (round nine): the fence's red dashes on the horizon in
  // every direction read as eyes watching, and one shot at them. Far fences show no mark; near ones do.
  it('shows a fence only near, and the other kinds as far as the kit prints them', () => {
    expect(markShows('fence', MARK_REACH.fenceMetres - 1)).toBe(true)
    expect(markShows('fence', 60)).toBe(false)
    expect(markShows('fault', 100)).toBe(true)
    expect(markShows('walk', 100)).toBe(true)
  })
})

describe('the lead off the frame', () => {
  // Found by stranger B through the test door (round nine): the red diamond hid whenever the relay was
  // off the frame or far, for minutes. The lead now always has a mark: its own, or a chevron.
  it('is a chevron at the edge towards it, at the side to turn to when behind, and over it when too far', () => {
    expect(edgePointer(0.2, 0.1, false, 40)).toBeNull()
    const right = edgePointer(3, 0, false, 40)!
    expect(right.x).toBeCloseTo(LEAD_POINTER.edgeX)
    expect(right.ux).toBeCloseTo(1)
    // Behind and a little to the left on the projection (which flips behind you): turn right.
    expect(edgePointer(-0.3, 0.2, true, 40)!.ux).toBe(1)
    const far = edgePointer(0.2, 0.1, false, FAR_LIGHTS.reach + 10)!
    expect(far.x).toBeCloseTo(0.2)
    expect(far.uy).toBe(-1)
  })
})
