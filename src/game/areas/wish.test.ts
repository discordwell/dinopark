/** The animal he would want, from the first day on (playtest day-4, 2026-12-26). D148: "Why did it take until day 10 of the island to show me this?!" D155: "one egg in four, then one in sixteen", and he never learned why. */
import { expect, it } from 'vitest'
import { landIsle } from '../../core/areas/acts.ts'
import { nextStep } from '../../core/areas/goal.ts'
import type { Want } from '../../core/areas/state.ts'
import type { Genes } from '../../core/data/genes.ts'
import { wishSignHtml } from './breedUi.ts'
import { chanceSays, stepSays } from './breedWords.ts'

const KEVZILLA: Want = { species: 'tyrannosaurus', name: 'Kevzilla', genes: { crown: ['horns', 'horns'], marking: ['stripes', 'stripes'] } }

it('is asked for on the hatchery’s sign before the hatchery is ours, and stands there once it is drawn', () => {
  expect(wishSignHtml(null, false, () => null)).toContain('What animal would you want?')
  expect(wishSignHtml(KEVZILLA, false, () => null)).toContain('Kevzilla begins here')
  expect(wishSignHtml(KEVZILLA, true, () => null)).toContain('Kevzilla')
  // Ours, and nothing drawn: the page is on the strip and in the book by then.
  expect(wishSignHtml(null, true, () => null)).toBe('')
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
  expect(chanceSays(whole, 'tyrannosaurus', KEVZILLA.genes)).toBe('Marking one egg in four and horns one egg in four: both in the same egg, one egg in 16.')
})
