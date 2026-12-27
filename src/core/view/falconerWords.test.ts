/** day-7, 2026-12-27 (D384), of Sorrel and Fig, who fly: "No keeper's sentence for these two, only colours, 'Watch it fly' and 'Sell'." */
import { expect, it } from 'vitest'
import type { SpeciesId } from '../../contract/park.ts'
import type { Area } from '../areas/state.ts'
import { falconerSays } from './falconerWords.ts'
import { SPOILERS } from './spoilers.ts'

type Net = Parameters<typeof falconerSays>[1]
const cliffs = (names: readonly string[], under: readonly (readonly [string, SpeciesId])[] = [], painted: readonly string[] = []): Pick<Area, 'sky' | 'site'> => ({
  sky: { masts: [], lookouts: [], flyers: names.map((name, i) => ({ id: i + 1, name, ...(painted.includes(name) ? { coat: 'rust' } : {}) })) }, site: { pens: under.map(([name, species], i) => ({ id: 50 + i, name, species })) } as unknown as Area['site'],
})
const net = (water: boolean, under = 0): Net => ({ water, pens: Array.from({ length: under }, (_, i) => ({ id: 50 + i, species: 'tyrannosaurus' as const })) })
const all = (a: Pick<Area, 'sky' | 'site'>, r: Net): readonly string[] => Array.from({ length: 60 }, (_, day) => falconerSays(a, r, 1, day)!)

it('has another thing to say of it every day, and on one day never the same of two of them', () => {
  for (const names of [['Sorrel'], ['Sorrel', 'Fig'], ['Sorrel', 'Fig', 'Gorse', 'Finch', 'Plum']]) {
    const a = cliffs(names), r = net(true)
    for (let day = 0; day < 40; day++) {
      const today = names.map((n, i) => falconerSays(a, r, i + 1, day)!.replaceAll(n, '*'))
      expect(new Set(today).size).toBe(names.length)
      expect(falconerSays(a, r, 1, day + 1)).not.toBe(falconerSays(a, r, 1, day))
      names.forEach((n, i) => expect(falconerSays(a, r, i + 1, day)).toContain(n))
    }
  }
  expect(falconerSays(cliffs(['Sorrel']), net(true), 9, 3)).toBeNull()
})

it('says only what is so: no fish without water, nobody beside one that is alone, nobody under an empty net', () => {
  const dry = all(cliffs(['Sorrel']), net(false)).join(' ')
  expect(dry).not.toMatch(/fish|null|undefined/)
  expect(dry).toContain('the whole sky to itself')
  const two = all(cliffs(['Sorrel', 'Fig'], [['Puddle', 'tyrannosaurus']], ['Sorrel']), net(true, 1)).join(' ')
  expect(two).toContain('Sorrel and Fig turn the same way')
  expect(two).toContain('Sorrel sits on the mast and looks down at Puddle')
  expect(two).toContain('Before, I only said that I could')
  expect(two).not.toContain('the whole sky to itself')
})

it('points nowhere by day', () => {
  for (const text of all(cliffs(['Sorrel', 'Fig', 'Gorse'], [['Puddle', 'tyrannosaurus']]), net(true, 1))) for (const word of [...SPOILERS, 'gun', 'radio', 'danger', 'die', 'dead', 'guard']) expect(text.toLowerCase(), text).not.toMatch(new RegExp(`\\b${word}\\b`))
})
