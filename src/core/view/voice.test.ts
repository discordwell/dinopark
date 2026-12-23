import { expect, it } from 'vitest'
import type { Need } from '../frontback/players.ts'
import { NOTHING_SPOKEN, spokenNext, type Spoken } from './voice.ts'

const land: Need = { kind: 'land', plot: 0 }, open: Need = { kind: 'open' }, eye: Need = { kind: 'eye', pen: 3 }
/** Each need up for five seconds on its day; whether he kept quiet about each. */
const play = (needs: readonly (readonly [Need, number])[]): boolean[] => {
  let s: Spoken = NOTHING_SPOKEN
  return needs.map(([need, day]) => { s = spokenNext(s, need, day, 0, false); s = spokenNext(s, need, day, 5, true); return s.quiet })
}

// zoo-1, zoo-2: "We need more room. Click the sale sign", again and again from day 2 on.
it('says what the purse brings once for each reason, and again only days later', () => {
  expect(play([[land, 2], [open, 2], [land, 2], [open, 3], [land, 4], [open, 4], [land, 6]])).toEqual([false, false, true, false, true, false, false])
  expect(play([[land, 2], [open, 2], [{ kind: 'land', plot: 1 }, 2]])).toEqual([false, false, false])
})

it('says what is wrong with a pen whenever it is so, and counts nothing said that nobody could have read', () => {
  expect(play([[eye, 2], [open, 2], [eye, 2]])).toEqual([false, false, false])
  let s = spokenNext(NOTHING_SPOKEN, land, 2, 0, false)
  s = spokenNext(s, land, 2, 1, true)
  s = spokenNext(s, open, 2, 0, false)
  expect(spokenNext(s, land, 2, 0, false).quiet).toBe(false)
})
