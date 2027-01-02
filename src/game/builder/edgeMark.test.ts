import { describe, expect, it } from 'vitest'
import { H, W } from '../../core/frontback/park.ts'
import { playRunning } from '../../core/running/play.ts'
import { firstWith } from '../../core/testing/isleWith.ts'
import { handFrame, type Held } from '../../core/view/fbView.ts'
import { goodSpot } from '../../core/view/goodSpot.ts'
import { nearFit } from '../../core/view/nearFit.ts'
import { edgeMark, edgeOf, offWindow } from './edgeMark.ts'

const win = { width: 1280, height: 800 }
const none = () => false

describe("the tower's edge mark", () => {
  it('stands where the line to a spot off screen leaves the window, margin in', () => {
    expect(edgeMark(win, { x: 3000, y: 400 }, 34, none)).toEqual({ x: 1280 - 34, y: 400 })
    const up = edgeMark(win, { x: 640, y: -500 }, 34, none)
    expect(up.y).toBeCloseTo(34)
  })
  // The round's measure, seed 7: the spot was on screen under the investors' strip, and the mark stood under it too.
  it('stands clear of a panel over a spot on screen, towards the spot', () => {
    const strip = (p: { x: number; y: number }) => p.y < 70
    const at = edgeMark(win, { x: 700, y: 30 }, 34, strip)
    expect(strip(at)).toBe(false)
    expect(at.y).toBeLessThan(80)
    expect(at.y).toBeGreaterThanOrEqual(70)
  })
})

/** day-1, steps 680 to 695: the gold for her hedge lay off the window, and she looked for it a minute in another place. */
describe('the star for gold spots off the window', () => {
  const panel = (p: { x: number; y: number }): boolean => p.x > 1060 && p.y < 200
  it('points to them while none is seen: off the window, or under a panel', () => {
    for (const spots of [[{ x: 1500, y: 900 }, { x: 1512, y: 906 }], [{ x: 1100, y: 100 }]]) {
      const to = offWindow(win, spots, 26, panel)!
      expect(to).toEqual(spots[0])
      const at = edgeMark(win, to, 26, panel)
      expect(panel(at)).toBe(false)
      expect(at.x >= 26 && at.y >= 26 && at.x <= 1280 - 26 && at.y <= 800 - 26).toBe(true)
    }
  })
  it('is gone once one of them is seen, and where there are none', () => {
    expect(offWindow(win, [{ x: 1500, y: 900 }, { x: 900, y: 600 }], 26, panel)).toBeNull()
    expect(offWindow(win, [], 26, panel)).toBeNull()
  })
})

// "Best place $17.3M" at the window's edge had become the white mark of the nearest ground as the pointer came over a pen on its way there: the press was for that pen, and the animal was gone from the hand (a newcomer, 2027-01-02).
describe('what the edge points to', () => {
  it('is the best place for as long as there is one, over every square of the zoo', () => {
    const { park, held } = firstWith(3, (seed) => {
      const { run } = playRunning(seed, 'optimiser', { days: 2, post: 'waits' }), park = { ...run.park, cashM: 200 }, species = (['velociraptor', 'triceratops', 'gallimimus'] as const).find((s) => goodSpot(park, s) !== null)
      return species ? { park, held: { kind: 'part', part: { type: 'pen', species, fence: 'wire' }, hand: true } as Held } : null
    }, 24, 'a best place for an animal')
    let refused = 0
    for (let hover = 0; hover < W * H; hover++) {
      const hand = handFrame(park, { held, turn: 'south', hover }), near = hand && !hand.preview.ok ? nearFit(park, held, hover) : null
      if (near?.cells.length) refused++
      expect(edgeOf<string>([], ['the best place'], near?.cells.length ? ['the nearest'] : [])).toEqual(['the best place'])
    }
    expect(refused).toBeGreaterThan(20)
  })
  it('is the nearest that takes it where nothing is best, and a tower before both', () => {
    expect(edgeOf([], [], ['the nearest'])).toEqual(['the nearest'])
    expect(edgeOf(['a tower'], ['the best place'], ['the nearest'])).toEqual(['a tower'])
    expect(edgeOf([], [], [])).toEqual([])
  })
})
