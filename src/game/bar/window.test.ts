import { describe, expect, it } from 'vitest'
import type { Rect } from '../builder/boxPlace.ts'
import { BAR_CSS, BAR_HIGH, NARROW, NEWS_HIGH, WINDOW } from './style.ts'
import { createOwnMoment } from '../areas/hisOwn.ts'
import { STANDS_OUT, WINDOW_CSS, besideIt, createHeldBack, createHold } from './window.ts'

// The alarm lay over an animal's Move and Sell in a small window: the rule for it stood in the sheet that comes first, and lost to the plain one (2026-12-29).
it('keeps a window\'s foot clear of the news where that lies on the bar: the last word on it, in the order the sheets are laid', () => {
  const said = [...(BAR_CSS + WINDOW_CSS).matchAll(/(@container page \(max-width:(\d+)px\)\{)?\[data-win\]\{--b-foot:(\d+)px\}/g)].map((m) => [m[2] === undefined ? null : Number(m[2]), Number(m[3])])
  expect(said).toEqual([[null, BAR_HIGH], [NARROW, BAR_HIGH + NEWS_HIGH]])
})

// Two strangers of 2026-12-29 held "Electric fence $1.0M" for a button that cannot be pressed: under the pointer it was white words on nearly white.
it('keeps the ground of a button that stands out while the pointer is on it', () => {
  const pale = [...WINDOW_CSS.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, , does]) => does!.includes('background:var(--b-act-over)')).map(([, of]) => of!)
  expect(pale.length).toBeGreaterThan(0)
  for (const of of pale) for (const kind of STANDS_OUT.split(',')) expect(/:not\((.*?)\):hover/.exec(of)?.[1]?.split(',')).toContain(kind)
})

const PAGE: Rect = { left: 8, top: 8, right: 1272, bottom: 748 }, { wide: W, high: H } = WINDOW
const box = (x: number, y: number, side: number): Rect => ({ left: x, top: y, right: x + side, bottom: y + side })
const lies = (at: { readonly x: number; readonly y: number }, of: Rect): boolean => at.x < of.right && at.x + W > of.left && at.y < of.bottom && at.y + H > of.top

// Player a of 2026-12-30: the last fence bought, the Threat window was shorter, and the press on its "?" hit the land.
it('keeps the head of a window that stands on the bar where it is while the pointer is over it, or over the ground it left', () => {
  const FOOT = 740, high = (h: number, top = FOOT - h): Rect => ({ left: 500, right: 800, top, bottom: top + h }), hold = createHold()
  expect(hold.at({ x: 400, y: 600 }, high(400), FOOT)).toBeNull()
  // Over its last row, which goes; on the way up to its head; and over the head.
  expect(hold.at({ x: 600, y: 700 }, high(400), FOOT)).toBe(340)
  expect(hold.at({ x: 600, y: 700 }, high(220), FOOT)).toBe(340)
  expect(hold.at({ x: 600, y: 650 }, high(220, 340), FOOT)).toBe(340)
  expect(hold.at({ x: 780, y: 350 }, high(220, 340), FOOT)).toBe(340)
  // It never reaches over the bar, however much it says then.
  expect(hold.at({ x: 780, y: 350 }, high(460, 340), FOOT)).toBe(280)
  expect(hold.at({ x: 100, y: 100 }, high(220, 340), FOOT)).toBeNull()
})

// Newcomers B, C and D of 2027-01-02: the morning is quiet for ten seconds, and a press on the letters in them was a dark button and no window.
it('holds a window back while the morning is quiet, and not from whoever presses for it: with his press the quiet is over', () => {
  const own = createOwnMoment(), held = createHeldBack()
  own.quiet(10)
  held.page(own.hushes(0.3))
  expect([held.holds(), own.hushes(0.3)]).toEqual([true, true])
  held.asks()
  own.asked(0.3)
  expect([held.holds(), own.hushes(0.3)]).toEqual([false, false])
  // While something of his own has the page, what stood open waits; what he presses for then does not; and the next time it waits again.
  for (const _ of [1, 2]) {
    held.page(true)
    expect(held.holds()).toBe(true)
    held.asks()
    held.page(true)
    expect(held.holds()).toBe(false)
    held.page(false)
  }
})

describe('where a window opens', () => {
  it('never lies over the thing it speaks of while a side of it has room, and is always whole on the page', () => {
    for (let x = 0; x <= 1160; x += 40) for (let y = 0; y <= 700; y += 50) {
      const of = box(x, y, 120), at = besideIt(W, H, of, PAGE), where = `${x},${y}`
      expect(lies(at, of), where).toBe(false)
      expect(at.x >= PAGE.left && at.x + W <= PAGE.right && at.y >= PAGE.top && at.y + H <= PAGE.bottom, where).toBe(true)
    }
  })

  it('stands at the right of it first, its head level with the thing’s', () => {
    expect(besideIt(W, H, box(300, 120, 100), PAGE)).toEqual({ x: 414, y: 120 })
    expect(besideIt(W, H, box(1000, 120, 100), PAGE).x).toBeLessThan(1000 - W)
  })

  it('is on the page with a thing larger than the page, or off it', () => {
    for (const of of [{ left: -400, top: -200, right: 1700, bottom: 1200 }, box(-900, 300, 100), box(2000, -500, 100)]) {
      const at = besideIt(W, H, of, PAGE)
      expect(at.x >= PAGE.left && at.x + W <= PAGE.right && at.y >= PAGE.top && at.y + H <= PAGE.bottom).toBe(true)
    }
  })

  it('fits the smallest page the game is made for', () => {
    const small: Rect = { left: 8, top: 8, right: 1092, bottom: 648 }, at = besideIt(W, H, box(500, 300, 90), small)
    expect(at.y + H).toBeLessThanOrEqual(small.bottom)
  })
})
