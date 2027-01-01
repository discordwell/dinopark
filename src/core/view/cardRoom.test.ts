/**
 * "40% fewer: too close to the airstrip. Move the pen." came in over the buttons half a second after the card had opened, and the press went to another (2026-12-31): what is still being worked out has its place from the first
 * picture on, and what is known is said there at once. Asked of the page by `tools/areas/threeRules.ts still`.
 */
import { describe, expect, it } from 'vitest'
import { whyHeld, whyStars } from './penReason.ts'
import { movedIf, type AnimalView, type HeldBack } from './runView.ts'

const held = (spares: 'works' | 'walk', plain: string, text: string): HeldBack => ({ icon: 'far', text, does: 'move', moves: { spares, plain } })
const card = (h: HeldBack): AnimalView => ({ held: h, fed: { is: true, text: 'Fed' }, broken: false, mendsIn: null }) as unknown as AnimalView
const far = held('walk', '30% fewer: too far from hotel rooms', '30% fewer: too far from hotel rooms. Move the pen.'), works = held('works', 'Staff areas in view.', 'Staff areas in view. Move the pen.')

describe('a card that tells him to move an animal where that helps', () => {
  it('says what is so before that is known, in the place of the whole line, and has nothing to press yet', () => {
    for (const h of [far, works]) {
      const now = movedIf(card(h), () => null).held
      expect(h.text.startsWith(now.text)).toBe(true)
      expect(now.room).toBe(h.text)
      expect(whyHeld({ held: now, broken: false, mendsIn: null })!.press).toBeNull()
    }
  })
  it('has its press once it helps', () => {
    expect(movedIf(card(far), () => true).held).toEqual(far)
  })
  it('leaves the line where it stood where nothing helps: a note, and no reason for a star that is missing', () => {
    const v = movedIf(card(far), () => false)
    expect(v.held).toMatchObject({ text: '30% fewer: too far from hotel rooms.', note: true })
    expect(whyHeld(v)!.press).toBeNull()
    expect(whyStars(v)).toBeNull()
    // Staff areas in view are why one is missing, and a press shows which they are.
    expect(whyStars(movedIf(card(works), () => false))).toEqual({ text: 'Staff areas in view.', press: { action: 'sees', data: {} } })
  })
})
