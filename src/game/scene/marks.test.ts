import { describe, expect, it } from 'vitest'
import { MARK_REACH } from '../../core/data/look.ts'
import { markShows } from './marks.ts'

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
