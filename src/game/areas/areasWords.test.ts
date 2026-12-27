import { expect, test } from 'vitest'
import { ANIMAL_NOTE, SAY } from './areasWords.ts'

test('an animal\'s card knows of the big night for some days (far-8, D270)', () => {
  expect(ANIMAL_NOTE.thatNight({ day: 14, out: true, met: true, held: true })).toBe('Out in the night of day 14. It stood before you, and you did not shoot.')
  expect(ANIMAL_NOTE.thatNight({ day: 14, out: true })).toBe('Out in the night of day 14.')
  expect(ANIMAL_NOTE.thatNight({ day: 14, struck: true, held: true })).toBe('In its pen in the night of day 14. You shot at it, and it lived.')
})

// Played by hand, 2026-12-23: the night's card named one man, and the morning after it three, as if two more had died in it (R160).
test('the morning after says apart whom the night’s card named and whom the cut took', () => {
  const man = (name: string, cut = false) => ({ name, building: -1, ...(cut ? { cut: true as const } : {}) })
  expect(SAY.morning([man('Okafor'), man('Reyes', true), man('Lindqvist', true)])).toMatch(/We lost Okafor in the night, and Reyes and Lindqvist as it began\.$/)
  expect(SAY.morning([man('Reyes', true)])).toMatch(/We lost Reyes as the night began\.$/)
  expect(SAY.morning([man('Okafor'), man('Vance')])).toMatch(/We lost Okafor and Vance\.$/)
  expect(SAY.morning([])).toMatch(/fences\.$/)
})
