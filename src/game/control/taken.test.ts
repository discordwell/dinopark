import { expect, it } from 'vitest'
import { TURNS_SOUND, takenAs } from './taken.ts'
import { BEATS, TURN_SECONDS } from './turn.ts'

// 2027-01-02: the red line pressed once more as the chair turned was answered with a refusal; and as the glass came up a click counted, and the key C did not.
it('a press as the chair turns is not refused, and the glass takes whatever comes from the moment it comes up', () => {
  for (let t = 0; t < BEATS.into[0]; t += 0.1) expect(takenAs('there', t)).toBe('turns')
  for (let t = BEATS.into[0]; t <= TURN_SECONDS; t += 0.1) expect(takenAs('there', t)).toBe('glass')
  expect(takenAs('fight', 0)).toBe('glass')
  expect(takenAs('back', 1)).toBe('turns')
  expect(TURNS_SOUND).not.toBe('ui.refuse')
})
