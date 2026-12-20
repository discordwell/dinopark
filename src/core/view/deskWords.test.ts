/**
 * The response screen's words (09 section 7.1: "Words, all of them"), held as tools/words.test.ts holds the screens
 * its eye reads: each judged plain, none a spoiler of the night (R32), and no more than 09 lists. The zoo has no town
 * road, so 09's "Main gates shut" is the island's and not here.
 */
import { describe, expect, it } from 'vitest'
import { WORDS_JUDGED } from '../data/words.ts'
import { SPOILERS } from './spoilers.ts'
import { EVACUATE, TOGGLE_WORD, UNIT_WORD } from './deskWords.ts'

const SCREEN = [...Object.values(UNIT_WORD), ...Object.values(TOGGLE_WORD), EVACUATE]
const tokens = (text: string): string[] => text.toLowerCase().split(/[^a-z']+/).filter((t) => t.length > 0)

describe('the response screen\'s words', () => {
  it('are 09\'s list, less the island\'s main gates: Keepers, Station, Helicopter, Stun, Lethal, Evacuate', () => {
    expect(SCREEN).toEqual(['Keepers', 'Station', 'Helicopter', 'Stun', 'Lethal', 'Evacuate'])
  })

  it('are each judged plain', () => {
    const judged = new Set(WORDS_JUDGED)
    expect(SCREEN.flatMap(tokens).filter((t) => !judged.has(t))).toEqual([])
  })

  it('hint at nothing of the night', () => {
    expect(SCREEN.filter((w) => SPOILERS.some((s) => w.toLowerCase().includes(s)))).toEqual([])
  })
})
