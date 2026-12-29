import { describe, expect, it } from 'vitest'
import { asideFrom, besideHand, clearOf, intoRoom, underPanel, type Rect } from './boxPlace.ts'

// Seen on the page, 2026-12-27 (R410): the empty post hid what the last of the six said, for a corner of his words lay by the line it is when nothing is in it.
it('is covered by a panel and by what is right beside it, and by none that has nothing in it', () => {
  const post: Rect = { left: 920, top: 276, right: 1272, bottom: 276 }
  expect(underPanel([post], 1034, 274)).toBe(false)
  expect(underPanel([{ ...post, bottom: 420 }], 1034, 274)).toBe(true)
  expect(underPanel([{ ...post, bottom: 420 }], 900, 300)).toBe(false)
})

const page = { w: 1280, h: 800 }
/** The island's panels at 1280 by 800: the tools, the calendar, the money, what a heart asks for. */
const PANELS: Rect[] = [{ left: 8, top: 62, right: 240, bottom: 452 }, { left: 347, top: 8, right: 933, bottom: 164 }, { left: 1066, top: 8, right: 1272, bottom: 274 }, { left: 1066, top: 284, right: 1272, bottom: 350 }]
const meet = (a: Rect, b: Rect): boolean => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top

describe("the hand's box", () => {
  // isle-1: "the bubble with the numbers often covers the very pen I am placing"; isle-2, step 1035: it lay under the money.
  it('covers neither the ground in hand nor a panel, wherever the hand is', () => {
    let was = 0
    for (let x = 250; x < 1060; x += 30) for (let y = 180; y < 760; y += 30) {
      const held = { left: x - 90, top: y - 50, right: x + 90, bottom: y + 50 }, at = besideHand(330, 130, held, PANELS, page, was)
      was = at.side
      const box = { left: at.x, top: at.y, right: at.x + 330, bottom: at.y + 130 }
      for (const p of [held, ...PANELS]) expect(meet(box, p), `at ${x},${y}`).toBe(false)
      expect(box.left >= 0 && box.top >= 0 && box.right <= page.w && box.bottom <= page.h).toBe(true)
    }
  })
  it('stays on its side while there is room there', () => {
    const held = { left: 500, top: 400, right: 640, bottom: 480 }
    expect(besideHand(200, 100, held, PANELS, page, 1).side).toBe(1)
    expect(besideHand(200, 100, held, PANELS, page, 0).side).toBe(0)
  })
  // 1100 by 700 with the largest words, an animal breaking out, the hand in the corner beside the tray: "Part of Cliffs. Move the" lay under the tray, and "map there to" was to be read (2026-12-29).
  it('goes over the panels where they stand on every side of the hand', () => {
    const small = { w: 1100, h: 700 }, bar = { left: 0, top: 631, right: 1100, bottom: 700 }, tray = { left: 0, top: 487, right: 860, bottom: 631 }, news = { left: 410, top: 424, right: 1100, bottom: 487 }
    const held = { left: 890, top: 520, right: 1010, bottom: 610 }, at = besideHand(430, 80, held, [bar, tray, news], small), box = { left: at.x, top: at.y, right: at.x + 430, bottom: at.y + 80 }
    for (const p of [held, bar, tray, news]) expect(meet(box, p)).toBe(false)
  })
})

// day-7, 2026-12-27 (D333): the end of its coaster lay under the money.
it('brings the end of what is drawn out from under a panel, no further than it must, and stands still where it is seen', () => {
  const room: Rect = { left: 248, top: 172, right: 1058, bottom: 710 }
  expect(intoRoom([{ x: 600, y: 400 }, { x: 700, y: 440 }], room)).toEqual({ dx: 0, dy: 0 })
  expect(intoRoom([{ x: 1100, y: 200 }, { x: 1130, y: 230 }], room)).toEqual({ dx: -72, dy: 0 })
  expect(intoRoom([{ x: 100, y: 740 }, { x: 160, y: 700 }], room)).toEqual({ dx: 148, dy: -30 })
  // More round it than the room holds: the end itself.
  expect(intoRoom([{ x: 1100, y: 400 }, { x: 100, y: 400 }, { x: 1300, y: 400 }], room)).toEqual({ dx: -42, dy: 0 })
  expect(intoRoom([], room)).toEqual({ dx: 0, dy: 0 })
})

// isle-2, step 966: Pippin's card opened over the list of animals, which showed through the window onto him.
it('a card keeps off the lists at the left as it keeps off the money at the right', () => {
  expect(clearOf(8, 300, 272, 420, PANELS, page.w)).toBe(250)
  expect(clearOf(1000, 100, 272, 420, PANELS, page.w)).toBe(1066 - 272 - 10)
  expect(clearOf(500, 300, 272, 420, PANELS, page.w)).toBe(500)
})

describe('the map, for a card that opens (day-4, D114: "the map slides each time, so what I want is behind the clock")', () => {
  const card: Rect = { left: 212, top: 118, right: 512, bottom: 640 }, room: Rect = { left: 212, top: 118, right: 1056, bottom: 710 }
  const under = (of: readonly { x: number; y: number }[], by: { dx: number; dy: number }): boolean => of.some((p) => p.x + by.dx > card.left && p.x + by.dx < card.right && p.y + by.dy > card.top && p.y + by.dy < card.bottom)
  it('stays where it is while nothing of what the card is about lies under it, behind the clock or not', () => {
    expect(asideFrom([{ x: 700, y: 300 }, { x: 1200, y: 60 }], card, room, page)).toEqual({ dx: 0, dy: 0 })
  })
  it('goes no further than it must', () => {
    const line = [{ x: 480, y: 300 }, { x: 640, y: 360 }, { x: 800, y: 420 }], by = asideFrom(line, card, room, page)
    expect(under(line, by)).toBe(false)
    expect(Math.hypot(by.dx, by.dy)).toBeLessThan(50)
  })
  it('brings what is nowhere on the page into the room beside the card', () => {
    const far = [{ x: -900, y: 300 }, { x: -760, y: 340 }], by = asideFrom(far, card, room, page)
    expect(under(far, by)).toBe(false)
    for (const p of far) { expect(p.x + by.dx).toBeGreaterThan(0); expect(p.x + by.dx).toBeLessThan(1056) }
  })
})
