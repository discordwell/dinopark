/** day-4, D242: he wrote NOT SMALL and LASER CHICKEN, the box took eight letters of each without a word, and NOT SMAL and LASER CH stood on the signs. */
import { expect, it } from 'vitest'
import { NAME_FULL } from '../../core/view/noWords.ts'
import { isOver } from './fullName.ts'

const letter = { key: 'L', ctrlKey: false, metaKey: false }
it('is told as he writes the letter there is no room for, and at no other key', () => {
  const box = { value: 'NOT SMAL', maxLength: 8 }
  expect(isOver(box, letter, 0)).toBe(true)
  expect(NAME_FULL(8)).toContain('8 letters')
  expect(isOver({ ...box, value: 'NOT SMA' }, letter, 0)).toBe(false)
  // Written over what is marked it has room; and what is no letter wants none.
  expect(isOver(box, letter, 8)).toBe(false)
  for (const key of ['Backspace', 'Enter', 'ArrowLeft', 'Escape']) expect(isOver(box, { ...letter, key }, 0)).toBe(false)
  expect(isOver(box, { ...letter, ctrlKey: true }, 0)).toBe(false)
  // A plate's own line is no name.
  expect(isOver({ value: 'x'.repeat(60), maxLength: 60 }, letter, 0)).toBe(false)
})
