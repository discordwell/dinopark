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
import { chanceSays, stepSays } from './breedWords.ts'

const KEVZILLA: Want = { species: 'tyrannosaurus', name: 'Kevzilla', genes: { crown: ['horns', 'horns'], marking: ['stripes', 'stripes'] } }

describe('what he breeds toward', () => {
  const bare = { ...landIsle(4, { cashM: 0, crates: [] }), cashM: 200 }, bought = areaAct(bare, { do: 'zone', use: 'hatchery', squares: [squareAt(3, 2), squareAt(4, 2), squareAt(5, 2)] })
  if (!bought.ok) throw new Error(JSON.stringify(bought.refusal))
  const { isle } = bought, zone = readIsle(isle).areas.find((a) => a.brood)!
  const use = { near: () => '', spare: () => [], calls: () => false, looks: () => null, pages: () => false, rests: () => null }

  it('can be chosen from the day his breeding zone is bought, before there is an egg, and first of all in the zone’s list', () => {
    expect([mayChoose(bare), mayChoose(isle)]).toEqual([false, true])
    const list = youngTab(zone, use, [], goalHtml(null, () => null))
    expect(list.indexOf('data-b="want"')).toBeGreaterThan(0)
    expect(list.indexOf('data-b="want"')).toBeLessThan(list.indexOf('Pairs, '))
    expect(goalHtml(KEVZILLA, () => null)).toContain('Kevzilla')
  })
  it('is asked for by nobody: not on the zone’s sign, and by no voice, even when the first has hatched', () => {
    expect(wishSignHtml(null, () => null)).toBe('')
    expect(wishSignHtml(KEVZILLA, () => null)).toContain('Kevzilla')
    const hatched = { ...isle, bred: { ...isle.bred, kin: [{ k: 1, name: 'Pebble', species: 'triceratops', of: [2, 3], born: 0 } as unknown as Isle['bred']['kin'][number]] } }
    expect(thingsReady(hatched, zone.area.id) as readonly string[]).not.toContain('want')
  })
})

it('says why it is one egg in sixteen: two things, each one egg in four', () => {
  const both: Genes = { crown: ['horns', null], marking: ['stripes', null] }
  const isle = landIsle(1, { cashM: 100, crates: [{ species: 'tyrannosaurus', name: 'Sprout', genes: both }, { species: 'tyrannosaurus', name: 'Moss', genes: both }] })
  const step = nextStep(isle, KEVZILLA)
  if (step.kind !== 'pair') throw new Error(step.kind)
  const alone = nextStep(isle, { ...KEVZILLA, genes: { crown: ['horns', 'horns'] } })
  // One thing alone wants no more words than its number.
  expect(stepSays(alone, 'tyrannosaurus', false)).toContain('one egg in four')
  expect(chanceSays(alone, 'tyrannosaurus', { crown: ['horns', 'horns'] })).toBe('')
  const whole = { ...step, first: null, then: null }
  expect(chanceSays(whole, 'tyrannosaurus', KEVZILLA.genes)).toBe('Both at once: marking one egg in four, horns one egg in four.')
})
