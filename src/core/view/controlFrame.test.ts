/** The control screen's frame of ground (R249). It cannot be moved by hand, so an animal outside it can be neither watched nor sent to. */
import { expect, it } from 'vitest'
import { REFERENCE_PARK_NAMES, referencePark } from '../testing/referenceParks.ts'
import { caseOf } from '../control/cases.ts'
import { commander } from '../control/commanders.ts'
import { giveOrder, startEscape, stepEscape } from '../control/escape.ts'
import type { CaseKind } from '../control/state.ts'
import { lensOf, onScreen, widened } from './controlFrame.ts'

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
