/** R93, R94: the week's moves and the danger are drawn as marks with few words, and nothing when there is none. */
import { describe, expect, it } from 'vitest'
import type { PenPlan } from '../../contract/view.ts'
import { escapeMark, moveNote, riskNote, seriesBCard } from './danger.ts'

const words = (html: string) => html.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean)
const pen = (weekChance: number, breakoutCostM: number) => ({ weekChance, breakoutCostM }) as unknown as PenPlan

describe('the danger on screen', () => {
  it("marks a pen's chance with a ring, its percent and its cost, and nothing once the week is over", () => {
    expect(words(escapeMark(pen(0.59, 13.6)))).toEqual(['59%', '-$13.6M'])
    expect(escapeMark(pen(0.59, 13.6))).toContain('212deg')
    expect(escapeMark(pen(0, 13.6))).toBe('')
  })

  it('says what the part in hand risks in one word, risk taken off as a gain', () => {
    expect(words(riskNote({ weekCostM: 3.2, pen: null, chance: 0.86 }))).toEqual(['Risk', '-$3.2M', '86%'])
    expect(riskNote({ weekCostM: -35.8, pen: null, chance: null })).toMatch(/class="[^"]*\bup\b/)
    expect(words(riskNote({ weekCostM: -35.8, pen: null, chance: null }))).toEqual(['Safer', '+$35.8M'])
    expect(riskNote(null)).toBe('')
  })

  it("names each move of the value's cause in a word, and Series B by its money", () => {
    expect(words(moveNote({ day: 2, deltaM: 68.2, word: 'Series B' }))).toEqual(['+$68.2M', 'Series', 'B'])
    expect(words(seriesBCard({ amountM: 61.98, title: 'Series B', line: '$62M from the board. Build with it before day 3.' }))).toEqual(['Series', 'B', '$62.0M'])
  })
})
