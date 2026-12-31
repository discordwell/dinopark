/** The control screen's words: few, each judged plain, none a spoiler of the night (R32). */
import { describe, expect, it } from 'vitest'
import { WORDS_JUDGED } from '../data/words.ts'
import type { Danger } from '../control/forecast.ts'
import type { Arms } from '../control/state.ts'
import { weightOf } from '../running/weight.ts'
import * as WORDS from './controlWords.ts'
import { SPOILERS } from './spoilers.ts'

const SCREEN = [WORDS.TEAM_WORD, ...Object.values(WORDS.ARMS_WORD), WORDS.CLEAR.says]
/** Every sentence of it, one that takes a name or a number with one. */
const said = (of: unknown): string[] => (typeof of === 'string' ? [of] : typeof of === 'function' ? [String((of as (it: string) => string)('Hazel'))] : Object.values(of as object).flatMap(said))

describe('the control screen\'s words', () => {
  it('are few, and judged plain', () => {
    expect(SCREEN).toEqual(['Guards', 'Stun', 'Lethal', 'Clear'])
    const judged = new Set(WORDS_JUDGED)
    expect(SCREEN.filter((w) => !judged.has(w.toLowerCase()))).toEqual([])
  })
  // Numbers alone over animals and trucks were read as health, metres or shots by people who had never seen the game (2026-12-28).
  it('say of every number of seconds over an animal what comes when it is over, in three words at most', () => {
    const over: Record<Danger['kind'] | Arms, string> = WORDS.WILL
    expect(Object.values(over).filter((w) => !/ in$/.test(w) || w.split(' ').length > 3)).toEqual([])
    expect([WORDS.STILL_IN(1), WORDS.STILL_IN(2, true)]).toEqual(['1 in danger', '2 leaving'])
  })
  // "4 dead, $0": the bill read as cheap, while guests stayed away for months (2026-12-28).
  it('say on the bill what the dead cost besides money', () => {
    const { share, months } = weightOf(['hard', 'moderate'])
    expect(WORDS.GUESTS_AWAY(share, months)).toBe('−35% guests for 8 months')
  })
  it('hint at nothing of the night, and praise nobody', () => {
    const all = said({ ...WORDS })
    expect(all.length).toBeGreaterThan(20)
    expect(all.filter((w) => SPOILERS.some((s) => w.toLowerCase().includes(s)))).toEqual([])
    expect(all.filter((w) => /well done|good|great|nice|perfect|bravo|!/i.test(w))).toEqual([])
  })
})
