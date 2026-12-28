/** The control screen's words: few, each judged plain, none a spoiler of the night (R32). */
import { describe, expect, it } from 'vitest'
import { WORDS_JUDGED } from '../data/words.ts'
import * as WORDS from './controlWords.ts'
import { SPOILERS } from './spoilers.ts'

const SCREEN = [WORDS.TEAM_WORD, WORDS.LAB_CREW, WORDS.GUARDS, ...Object.values(WORDS.ARMS_WORD), WORDS.CLEAR.says]
/** Every sentence of it, one that takes a name with a name. */
const said = (of: unknown): string[] => (typeof of === 'string' ? [of] : typeof of === 'function' ? [String((of as (it: string) => string)('Hazel'))] : Object.values(of as object).flatMap(said))

describe('the control screen\'s words', () => {
  it('are few, and judged plain', () => {
    expect(SCREEN).toEqual(['Station', 'Lab', 'Guards', 'Stun', 'Lethal', 'Clear'])
    const judged = new Set(WORDS_JUDGED)
    expect(SCREEN.filter((w) => !judged.has(w.toLowerCase()))).toEqual([])
  })
  it('hint at nothing of the night, and praise nobody', () => {
    const all = said({ ...WORDS })
    expect(all.length).toBeGreaterThan(20)
    expect(all.filter((w) => SPOILERS.some((s) => w.toLowerCase().includes(s)))).toEqual([])
    expect(all.filter((w) => /well done|good|great|nice|perfect|bravo|!/i.test(w))).toEqual([])
  })
})
