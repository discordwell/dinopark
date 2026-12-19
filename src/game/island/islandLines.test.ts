/** The assistant on the island (07 section 2): one line at a time, each said once, none lost, none cut short. */
import { describe, expect, it } from 'vitest'
import { atTheCut, away, due, heard, linesAfter, monthEnd, noLines } from './islandLines.ts'

const long = { id: 'landing', text: Array.from({ length: 39 }, () => 'word').join(' ') }
const short = { id: 'crates', text: "This one's ours. Drop the crates here." }

describe('the island\'s lines', () => {
  it('say a line once, ever', () => {
    let s = due(noLines, short)
    s = away(s)
    s = due(s, short)
    expect(s.up).toBeNull()
  })

  it('hold a line due while another is up until the first has been read, then show it', () => {
    let s = due(noLines, long)
    s = due(s, short)
    expect(s.up?.line.id).toBe('landing')
    s = linesAfter(s, 5)
    expect(s.up?.line.id).toBe('landing')
    s = linesAfter(s, 10)
    expect(s.up?.line.id).toBe('crates')
  })

  it('put a line away on a click on it, and bring the next at once', () => {
    let s = due(due(noLines, long), short)
    s = away(s)
    expect(s.up?.line.id).toBe('crates')
  })

  it("keep a line come just before the month's end, and let a read one go", () => {
    let s = linesAfter(due(noLines, short), 1)
    s = monthEnd(s)
    expect(s.up?.line.id).toBe('crates')
    s = monthEnd(linesAfter(s, 10))
    expect(s.up).toBeNull()
  })

  // Round four: a reloaded island said every old line again, one after another, from the first click on.
  it('opened from a save, say nothing already due, and still say a new one', () => {
    let s = heard(due(due(noLines, long), short))
    expect(s.up).toBeNull()
    s = due(due(s, short), long)
    expect(s.up).toBeNull()
    s = due(s, { id: 'restaurant', text: 'Dinosaur on the menu!' })
    expect(s.up?.line.id).toBe('restaurant')
  })

  // R185: where the night takes the screen the cut adds no line; on the test page its one line stays.
  it('at the cut: nothing waits, and only a page where nothing follows puts a line up', () => {
    const s = due(due(noLines, long), short)
    const handed = atTheCut(s, null)
    expect(handed.waiting).toEqual([])
    expect(handed.up?.line.id).toBe('landing')
    expect(linesAfter(handed, 60).up?.line.id).toBe('landing')
    const alone = atTheCut(s, { id: 'dayOver', text: 'The day is over.' })
    expect(linesAfter(alone, 600).up?.line.id).toBe('dayOver')
  })
})
