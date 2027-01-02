/** 2027-01-02: after a press on CLEAR the green ring lay round another crowd than the one just sent away. */
import { describe, expect, it } from 'vitest'
import { caseOf } from '../control/cases.ts'
import { clearNow } from '../control/clearing.ts'
import { ringOf } from '../control/crowd.ts'
import { giveOrder, startEscape, stepEscape } from '../control/escape.ts'
import { far } from '../control/ground.ts'
import type { Escape } from '../control/state.ts'
import { CLEAR, ticks } from '../data/control.ts'
import type { FbPark } from '../frontback/park.ts'
import { REFERENCE_PARK_NAMES, referencePark } from '../testing/referenceParks.ts'
import { createClearRing } from './clearRing.ts'

const PARKS: readonly FbPark[] = REFERENCE_PARK_NAMES.map((n) => referencePark(n).park)
/** Escapes with two that hunt, each of them some seconds in. */
const pairs = (): Escape[] => PARKS.flatMap((park) => [1, 2, 3, 4].flatMap((seed) => { const c = caseOf(park, 'pair', seed); if (!c) return []; const e = startEscape(park, c); for (let i = 0; i < ticks(4); i++) stepEscape(e); return [e] }))

describe('the ring, once CLEAR has been pressed', () => {
  it('stays about those who were just sent away while the pointer stays on the button, though the next press would be for others', () => {
    let others = 0
    for (const e of pairs()) {
      const hand = createClearRing(), { to } = clearNow(e)
      if (!to) continue
      hand.over(true)
      expect(hand.of(e, clearNow(e)).hand).toBe(true)
      expect(giveOrder(e, { kind: 'clear', at: to.at })).toBe(true)
      hand.cleared(to.beast)
      const back = createClearRing()
      for (let t = 0; e.tick < e.callsAt && !e.over; t++) {
        const now = clearNow(e), { ring, hand: would } = hand.of(e, now)
        expect(would).toBe(false)
        expect(ring).toEqual(ringOf(e, e.beasts[to.beast]!))
        if (now.to && now.to.beast !== to.beast && far(now.to.at, to.at) > CLEAR.metres) {
          others++
          // Come back to the button he asks what it would do next.
          back.cleared(to.beast)
          back.over(false)
          back.over(true)
          expect(back.of(e, now).hand).toBe(true)
        }
        stepEscape(e)
      }
      // And so it says as soon as it is ready again.
      const now = clearNow(e)
      if (now.to) expect(hand.of(e, now).hand).toBe(true)
    }
    expect(others).toBeGreaterThan(10)
  })
})
