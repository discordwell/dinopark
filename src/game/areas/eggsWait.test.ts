/** Eggs that wait for him are told of wherever he is, and not louder the more there are (2026-12-29). */
import { expect, it } from 'vitest'
import type { Clutch, Isle } from '../../core/areas/state.ts'
import { clutches, done, landing, pairOn, settled, until } from '../../core/testing/nursery.ts'
import { readIsle } from '../../core/areas/reading.ts'
import { broodSigns, eggLetters, eggNews, eggsOf } from './eggsWait.ts'

const ONE = until(settled(pairOn('triceratops', {}, {})), (i) => clutches(i).length > 0), first = clutches(ONE)[0]!
/** The same with so many clutches on the lamps. */
const lying = (n: number): Isle => ({ ...ONE, areas: ONE.areas.map((a) => (a.brood ? { ...a, brood: { ...a.brood, clutches: Array.from({ length: n }, (_, i): Clutch => ({ ...first, key: 50 + i })) } } : a)) })
const nobody = (): boolean => false

it('a clutch that waits has a letter that leads to it, a line in the bar and a sign from over the whole island; once he has chosen, none of them', () => {
  const [letter] = eggLetters(ONE)
  expect(eggsOf(ONE, letter!.key)).toEqual({ area: 'landing', clutch: first.key })
  expect(eggNews(ONE, nobody, () => {})).not.toBeNull()
  // He has had it before him: the letter is there yet, and the bar is still.
  expect(eggNews(ONE, () => true, () => {})).toBeNull()
  const signs = (i: Isle) => broodSigns(readIsle(i).areas, 'landing', true, (c) => !c.settled)
  expect(signs(ONE).map((s) => s.does)).toEqual([{ b: 'lamp', area: 'landing', id: String(first.key) }])
  const chosen = done(ONE, { do: 'egg', area: 'landing', clutch: first.key, egg: 0 })
  expect([eggLetters(chosen), eggNews(chosen, nobody, () => {}), signs(chosen)]).toEqual([[], null, []])
})

it('two clutches have a letter each; more are one letter and one line, which open the window of their house', () => {
  expect([1, 2, 3, 10].map((n) => eggLetters(lying(n)).length)).toEqual([1, 2, 1, 1])
  const many = lying(6), [letter] = eggLetters(many), led: unknown[] = []
  expect(letter!.says).toBe('6 clutches: choose eggs')
  expect(eggsOf(many, letter!.key)).toEqual({ area: 'landing', clutch: null })
  eggNews(many, nobody, (at) => led.push(at))!.go!()
  expect(led).toEqual([{ area: 'landing', clutch: null }])
  // One clutch more is no new letter.
  expect(eggLetters(lying(7))[0]!.key).toBe(letter!.key)
  expect(eggsOf({ ...many, areas: many.areas.map((a) => (a === landing(many) ? { ...a, brood: { ...a.brood!, clutches: [] } } : a)) }, letter!.key)).toBeNull()
})
