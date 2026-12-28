/** isle-4b, step 1921: the words over a ride card's buttons grew as a piece of track was let go, the buttons slid down, and the next click fell on another. */
import { expect, it } from 'vitest'
import { besideBy, besideTop, liftedBy } from './rideCard.ts'

it('does not jump aside and back as a piece of track is picked up and let go', () => {
  // Pixels to spare under it, card by card: as it opens, with a piece's rows, without them, with them again.
  for (const [open, rows] of [[120, 90], [60, 90], [-40, 90], [97, 130]] as const) {
    const at: boolean[] = []
    let beside: boolean | null = null
    for (const more of [0, rows, 0, rows, 0]) at.push((beside = besideBy(beside, open - more)))
    expect(at.filter((x, i) => i > 0 && x !== at[i - 1]).length, `${open}`).toBeLessThanOrEqual(open === 97 ? 1 : 0)
  }
})

// day-7, 2026-12-27 (D375): "The ride's card cuts a piece out of the board at the top": all of it left of the card's right edge was gone.
it('stands under the board where there is room', () => {
  const board = { left: 347, top: 8, right: 933, bottom: 166 }, x = [230, 530] as const
  // While it rides the card is short; whole it is long, and goes up as far as it must and no further.
  expect(besideTop(345, 700, 118, x, board)).toBe(174)
  expect(besideTop(560, 700, 118, x, board)).toBe(148)
  expect(besideTop(760, 700, 118, x, board)).toBe(8)
  // Beside the board it stands where it stood.
  expect(besideTop(345, 700, 118, [10, 310], board)).toBe(118)
})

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
