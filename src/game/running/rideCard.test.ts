/** isle-4b, step 1921: the words over a ride card's buttons grew as a piece of track was let go, the buttons slid down, and the next click fell on another. */
import { expect, it } from 'vitest'
import { liftedBy } from './rideCard.ts'

it('keeps the button under the pointer where it is while the words over it change, and goes back once the pointer has left', () => {
  // A card whose top belongs at 100: its button stands under words so many pixels high.
  const PLACE = 100
  let lifted = 0
  const frame = (words: number, over: boolean, button = true): number => {
    const was = PLACE + lifted + shown, now = PLACE + words
    lifted = liftedBy(lifted, over, over && button ? was - now : null)
    shown = words
    return PLACE + lifted + words
  }
  let shown = 40
  const at = frame(40, true)
  for (const words of [60, 60, 58, 90, 20, 40, 75]) expect(frame(words, true)).toBe(at)
  // On the card, on no button: it does not jump back under the hand.
  expect(frame(75, true, false)).toBe(at)
  expect(frame(75, false)).toBe(PLACE + 75)
})
