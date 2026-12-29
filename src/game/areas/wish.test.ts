/** The animal he would want, from the first day on (playtest day-4, 2026-12-26). D148: "Why did it take until day 10 of the island to show me this?!" D155: "one egg in four, then one in sixteen", and he never learned why. */
import { describe, expect, it } from 'vitest'
import { areaAct, landIsle } from '../../core/areas/acts.ts'
import { mayChoose, nextStep } from '../../core/areas/goal.ts'
import { thingsReady } from '../../core/areas/pace.ts'
import { readIsle } from '../../core/areas/reading.ts'
import type { Isle, Want } from '../../core/areas/state.ts'
import { squareAt } from '../../core/data/squares.ts'
import type { Genes } from '../../core/data/genes.ts'
import { goalHtml, wishSignHtml } from './breedUi.ts'
import { youngTab } from './broodUi.ts'
import { stepSays } from './breedWords.ts'

const KEVZILLA: Want = { species: 'tyrannosaurus', name: 'Kevzilla', genes: { crown: ['horns', 'horns'], marking: ['stripes', 'stripes'] } }

describe('what he breeds toward', () => {
  const bare = { ...landIsle(4, { cashM: 0, crates: [] }), cashM: 200 }, bought = areaAct(bare, { do: 'zone', use: 'hatchery', squares: [squareAt(3, 2), squareAt(4, 2), squareAt(5, 2)] })
  if (!bought.ok) throw new Error(JSON.stringify(bought.refusal))
  const { isle } = bought, zone = readIsle(isle).areas.find((a) => a.brood)!
  const use = { near: () => '', spare: () => [], calls: () => false, looks: () => null, month: () => 'May', pages: () => false, rests: () => null }

  it('can be chosen from the day his breeding zone is bought, before there is an egg, and first of all in the zone’s list', () => {
    expect([mayChoose(bare), mayChoose(isle)]).toEqual([false, true])
    const list = youngTab(zone, use, [], goalHtml(null, () => null))
    expect(list.indexOf('data-b="want"')).toBeGreaterThan(0)
    expect(list.indexOf('data-b="want"')).toBeLessThan(list.indexOf('Breeding pairs'))
    expect(goalHtml(KEVZILLA, () => null)).toContain('Kevzilla')
  })
  it('is asked for by nobody: not on the zone’s sign, and by no voice, even when the first has hatched', () => {
    expect(wishSignHtml(null, () => null)).toBe('')
    expect(wishSignHtml(KEVZILLA, () => null)).toContain('Kevzilla')
    const hatched = { ...isle, bred: { ...isle.bred, kin: [{ k: 1, name: 'Pebble', species: 'triceratops', of: [2, 3], born: 0 } as unknown as Isle['bred']['kin'][number]] } }
    expect(thingsReady(hatched, zone.area.id) as readonly string[]).not.toContain('want')
  })
})

it('says what to do now with one number, and the steps after it only for whoever presses for them', () => {
  const both: Genes = { crown: ['horns', null], marking: ['stripes', null] }
  const isle = landIsle(1, { cashM: 100, crates: [{ species: 'tyrannosaurus', name: 'Sprout', genes: both }, { species: 'tyrannosaurus', name: 'Moss', genes: both }] })
  const alone = stepSays(nextStep(isle, { ...KEVZILLA, genes: { crown: ['horns', 'horns'] } }), 'tyrannosaurus', false), whole = stepSays(nextStep(isle, KEVZILLA), 'tyrannosaurus', false)
  expect(alone).toEqual({ wants: '', now: 'Breed Sprout with Moss: 1 egg in 4.', then: [] })
  expect(whole.now).toMatch(/^Breed Sprout with Moss/)
  expect(whole.now.match(/\d+ egg in \d+/g)).toHaveLength(1)
  expect(whole.then.length).toBeGreaterThan(0)
})
