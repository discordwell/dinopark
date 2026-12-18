/** The fourth stranger's finding 7: one strongpoint showed "-$6.0M building" twice, for cash and for value, read as a double charge. */
import { describe, expect, it } from 'vitest'
import { barNotes, track } from './figures.ts'

describe('the top bar after a purchase', () => {
  it('notes one purchase once, on the score; the cash reads its new sum', () => {
    let cash = track(null, 40, true, '', 0, '', 4)
    let value = track(null, 200, true, '', 0, '', 4)
    cash = track(cash, 34, true, '', 1, 'building', 4)
    value = track(value, 194, true, '', 1, 'building', 4)
    const notes = barNotes(cash, value, 1.5)
    expect(notes.score).toEqual({ delta: -6, cause: 'building' })
    expect(notes.cash).toBeNull()
    expect(cash.value).toBe(34)
  })

  it('still notes the cash when only the cash moved, and nothing once the moment is past', () => {
    let cash = track(null, 40, true, '', 0, '', 4)
    const value = track(null, 200, true, '', 0, '', 4)
    cash = track(cash, 46, true, '', 1, 'removed', 4)
    expect(barNotes(cash, value, 1.5).cash).toEqual({ delta: 6, cause: 'removed' })
    expect(barNotes(cash, value, 6)).toEqual({ cash: null, score: null })
  })
})
