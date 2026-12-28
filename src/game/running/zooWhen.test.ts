/** What the pointer says on a sign of the zoo's bar that has nothing under it yet: when it will have (the coordinator, 2026-12-28; a stranger tried four grey signs one after another and learned nothing). */
import { describe, expect, it } from 'vitest'
import { playRunning } from '../../core/running/play.ts'
import { palette } from '../../core/frontback/view.ts'
import { SIGNS } from '../bar/look.ts'
import { grouped } from '../builder/shelves.ts'
import { zooPages, zooWhen } from './zooBar.ts'

describe('a sign that has nothing under it yet', () => {
  it('says the letter or the animal it comes with, and has something once that is here', () => {
    const seen = new Set<string>()
    for (const days of [0.01, 0.5, 1.5, 2.5, 4]) {
      const { park } = playRunning(5, 'careful', { days, leaves: true }).run, houses = palette(park).some((p) => p.ready && p.part.type === 'building')
      for (const sign of ['land', 'houses'] as const) {
        const says = zooWhen(sign, park), has = zooPages(sign, park, [], houses, null).length > 0
        if (park.round === 0) { expect(says).toBe('with the second letter'); expect(has).toBe(false); seen.add(`${sign} before`) }
        if (park.round === 1) { expect(has).toBe(true); seen.add(`${sign} after`) }
      }
    }
    expect([...seen].sort()).toEqual(['houses after', 'houses before', 'land after', 'land before'])
  })
  it('tells nothing of the year in which the evenings come', () => {
    const { park } = playRunning(5, 'careful', { days: 0.01 }).run
    for (const sign of SIGNS) expect(zooWhen(sign, park) ?? '').not.toMatch(/year|leave|move|ministry|island|night/i)
  })
})

it('his rides stand before what can be had, each group under its word; one group alone has none', () => {
  const tile = (id: string, his?: true) => ({ id, name: id, icon: '', price: '', ...(his ? { his } : {}) }), words = { his: 'Yours', fresh: 'New' }
  expect(grouped([tile('lay'), tile('one', true), tile('coaster'), tile('two', true)], words).map((t) => [t.id, t.under])).toEqual([['one', 'Yours'], ['two', undefined], ['lay', 'New'], ['coaster', undefined]])
  expect(grouped([tile('lay'), tile('coaster')], words).every((t) => t.under === undefined)).toBe(true)
})
