/** What the pointer says on a sign of the zoo's bar that has nothing under it yet: when it will have (the coordinator, 2026-12-28; a stranger tried four grey signs one after another and learned nothing). */
import { describe, expect, it } from 'vitest'
import { playRunning } from '../../core/running/play.ts'
import { hasKeepers } from '../../core/frontback/rules.ts'
import { palette } from '../../core/frontback/view.ts'
import { animalView } from '../../core/view/runView.ts'
import { rowOf } from '../../core/view/threatRows.ts'
import { SIGNS } from '../bar/look.ts'
import { grouped } from '../builder/shelves.ts'
import { zooPages, zooWhen } from './zooBar.ts'

describe('a sign that has nothing under it yet', () => {
  it('says the goal or the animal it comes with, and has something once that is here', () => {
    const seen = new Set<string>()
    for (const days of [0.01, 0.5, 1.5, 2.5, 4]) {
      const { park } = playRunning(5, 'careful', { days, leaves: true }).run, houses = palette(park).some((p) => p.ready && p.part.type === 'building')
      for (const sign of ['land', 'houses'] as const) {
        const says = zooWhen(sign, park), has = zooPages(sign, park, [], houses, null).length > 0
        if (park.round === 0) { expect(says).toBe('after your first goal'); expect(has).toBe(false); seen.add(`${sign} before`) }
        if (park.round === 1) { expect(has).toBe(true); seen.add(`${sign} after`) }
      }
    }
    expect([...seen].sort()).toEqual(['houses after', 'houses before', 'land after', 'land before'])
  })
  /** jobs-3, a 74, 2026-12-29: the goal was met, and until he opened the letter the bar stood grey and said "after your first goal". */
  it('has what comes with a goal as soon as that is met, with the letter still on its way or unopened', () => {
    const seen = new Set<string>()
    playRunning(5, 'careful', { days: 6, leaves: true, post: 'waits', onTick(run) {
      const { park } = run, met = park.record.some((x) => x.met)
      if (park.round !== 0 || run.tick % 40 !== 0) return
      const houses = palette(park).some((p) => p.ready && p.part.type === 'building')
      for (const sign of ['land', 'houses'] as const) expect(zooPages(sign, park, [], houses, null).length > 0, `${sign}, ${met ? 'met' : 'not met'}, ${run.tick}`).toBe(met || (sign === 'houses' && hasKeepers(park)))
      const p = park.pens[0]
      if (p) {
        // The electric fence is one of them: grey in the Threat list and on the card till then, with when it comes.
        const rich = { ...run, park: { ...park, cashM: 50 } } as typeof run, row = rowOf(rich, p.id)!, card = animalView(rich, p.id, null, { signs: [], mends: [], need: { kind: 'open' } })!
        expect([row.later, card.fenceLater]).toEqual(met ? [undefined, undefined] : ['after your first goal', 'after your first goal'])
        expect([row.fence !== null, card.fence !== null]).toEqual([met, met])
      }
      seen.add(`${met ? 'met' : 'not met'}, letter ${run.sealed ? 'unopened' : 'none'}`)
    } })
    expect([...seen].sort()).toEqual(['met, letter none', 'met, letter unopened', 'not met, letter none'])
  }, 60_000)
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
