import { expect, test } from 'vitest'
import { SAY } from './areasWords.ts'

// Played by hand, 2026-12-23: the night's card named one man, and the morning after it three, as if two more had died in it (R160).
test('the morning after says apart whom the night’s card named and whom the cut took', () => {
  const man = (name: string, cut = false) => ({ name, building: -1, ...(cut ? { cut: true as const } : {}) })
  expect(SAY.morning([man('Okafor'), man('Reyes', true), man('Lindqvist', true)])).toMatch(/We lost Okafor in the night, and Reyes and Lindqvist as it began\.$/)
  expect(SAY.morning([man('Reyes', true)])).toMatch(/We lost Reyes as the night began\.$/)
  expect(SAY.morning([man('Okafor'), man('Vance')])).toMatch(/We lost Okafor and Vance\.$/)
  expect(SAY.morning([])).toMatch(/fences\.$/)
})
