/** The control screen's frame of ground (R249). It cannot be moved by hand, so an animal outside it can be neither watched nor sent to. */
import { expect, it } from 'vitest'
import { REFERENCE_PARK_NAMES, referencePark } from '../testing/referenceParks.ts'
import { caseOf } from '../control/cases.ts'
import { commander } from '../control/commanders.ts'
import { giveOrder, startEscape, stepEscape } from '../control/escape.ts'
import type { CaseKind } from '../control/state.ts'
import { lensOf, meantOn, onScreen, widened } from './controlFrame.ts'

const GLASS = { x: 26, y: 40, w: 1228, h: 648 }

it('keeps every animal somebody sees in the frame (exposed: one ran off its edge to the gate and slept there, out of the picture)', () => {
  let stepped = 0
  for (const name of REFERENCE_PARK_NAMES) for (const kind of ['hunter', 'runner', 'two'] as CaseKind[]) for (const seed of [2 * 7919, 4 * 7919]) for (const who of ['idle', 'good'] as const) {
    const { park } = referencePark(name)
    const c = caseOf(park, kind, seed)
    if (!c) continue
    const e = startEscape(park, c), orders = commander(who)
    let lens = lensOf(e, GLASS, 2.75)
    while (!e.over) {
      for (const o of orders(e)) giveOrder(e, o)
      stepEscape(e)
      const wide = widened(e, lens, GLASS, 2.75)
      if (wide) {
        // It only steps out, and all it showed it still shows.
        expect(wide.k).toBeLessThanOrEqual(lens.k)
        lens = wide
        stepped++
      }
      for (const b of e.beasts) if (b.fate === null && b.seen) {
        const p = onScreen(lens, b.at)
        expect(p.x > 0 && p.x < 1280 && p.y > 0 && p.y < 728, `${name} ${kind} ${who}: ${b.name} at ${p.x.toFixed(0)}, ${p.y.toFixed(0)}`).toBe(true)
      }
    }
  }
  expect(stepped).toBeGreaterThan(0)
}, 60_000)

it('takes a click on a card for that card while the glass still comes up, though it has grown since he saw it there (day-3: his first two clicks were lost)', () => {
  const full = { w: 1280, h: 800 }, card = { x: 200, y: 710, w: 160, h: 70 }
  // The glass at three frames of the turn, and the card's middle as the first of them showed it.
  const [saw, then, now] = [{ x: 254, y: 133, w: 771, h: 482 }, { x: 190, y: 100, w: 900, h: 560 }, { x: 84, y: 46, w: 1106, h: 700 }]
  const click = { x: saw!.x + ((card.x + card.w / 2) / full.w) * saw!.w, y: saw!.y + ((card.y + card.h / 2) / full.h) * saw!.h }
  const onCard = (p: { x: number; y: number }): boolean => p.x > card.x && p.x < card.x + card.w && p.y > card.y && p.y < card.y + card.h
  const may = meantOn(now!, [saw!, then!], full, click)
  expect(onCard(may[0]!)).toBe(false)
  expect(may.some(onCard)).toBe(true)
  // With the glass at rest a point of the page is that point of it, and no other.
  expect(meantOn(null, [saw!], full, click)).toEqual([click])
})
