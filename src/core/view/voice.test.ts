import { expect, it } from 'vitest'
import type { Need } from '../frontback/players.ts'
import { NOTHING_SPOKEN, spokenNext, type Spoken } from './voice.ts'

const land: Need = { kind: 'land', plot: 0 }, open: Need = { kind: 'open' }, bowl: Need = { kind: 'bowl', pen: 3 }, eye: Need = { kind: 'eye', pen: 3 }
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
  expect(play([[bowl, 2], [open, 2], [bowl, 2]])).toEqual([false, false, false])
  let s = spokenNext(NOTHING_SPOKEN, land, 2, 0, false)
  s = spokenNext(s, land, 2, 1, true)
  s = spokenNext(s, open, 2, 0, false)
  expect(spokenNext(s, land, 2, 0, false).quiet).toBe(false)
})

// day-2, 2026-12-24: "Guests at Moss's front can see the works" on days 4, 5 and 6, after he had decided to live with it.
it('speaks of a spoiled view once for each pen, and again when there is something new to do about it', () => {
  expect(play([[eye, 4], [open, 4], [eye, 5], [open, 5], [eye, 9], [open, 9], [{ kind: 'eye', pen: 5 }, 9]])).toEqual([false, false, true, false, true, false, false])
  let s = NOTHING_SPOKEN
  const hear = (day: number, seconds: number, cure: string | null): boolean => { s = spokenNext(s, eye, day, 0, false, cure); s = spokenNext(s, eye, day, seconds, true, cure); return s.quiet }
  expect(hear(4, 5, null)).toBe(false)
  // Up for as long as it takes to read twice, it goes though nothing has changed.
  expect(hear(4, 12, null)).toBe(true)
  expect(hear(6, 5, 'wall')).toBe(false)
})
