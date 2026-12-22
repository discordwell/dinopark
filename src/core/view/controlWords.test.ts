/** The control screen's words: seven, each judged plain, none a spoiler of the night (R32). */
import { describe, expect, it } from 'vitest'
import { WORDS_JUDGED } from '../data/words.ts'
import { ARMS_WORD, CREW_WORD, EVACUATE, LAB_CREW } from './controlWords.ts'
import { SPOILERS } from './spoilers.ts'

const SCREEN = [...Object.values(CREW_WORD), LAB_CREW, ...Object.values(ARMS_WORD), EVACUATE]

describe('the control screen\'s words', () => {
  it('are seven, judged plain, and hint at nothing of the night', () => {
    expect(SCREEN).toEqual(['Keepers', 'Station', 'Helicopter', 'Lab', 'Stun', 'Lethal', 'Evacuate'])
    const judged = new Set(WORDS_JUDGED)
    expect(SCREEN.filter((w) => !judged.has(w.toLowerCase()))).toEqual([])
    expect(SCREEN.filter((w) => SPOILERS.some((s) => w.toLowerCase().includes(s)))).toEqual([])
  })
})
