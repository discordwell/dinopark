import { describe, expect, it } from 'vitest'
import { LEAD_POINTER, MARK_REACH, ONE_LEAD } from '../../core/data/look.ts'
import { signalPrint, type Signal } from '../../assets/looks/brochure/signals.ts'
import { compassPointer, edgePointer, glyphs, markShows, markShowsAtNight } from './marks.ts'

describe('which marks a frame draws', () => {
  // Found by both strangers through the test door (round nine): the fence's red dashes on the horizon in
  // every direction read as eyes watching, and one shot at them. Far fences show no mark; near ones do.
  it('shows a fence only near, and the other kinds as far as the kit prints them', () => {
    expect(markShows('fence', MARK_REACH.fenceMetres - 1)).toBe(true)
    expect(markShows('fence', 60)).toBe(false)
    expect(markShows('fault', 100)).toBe(true)
    expect(markShows('walk', 100)).toBe(true)
  })
})

describe('the one lead', () => {
  // Found by stranger B through the test door (round nine): the red diamond hid whenever the relay was off the
  // frame or far, for minutes. R126 (a) (strangers E and F): one chevron, over the place in the frame and at
  // the edge off it, and the same at every distance, so it is never one mark near and another far.
  it('is a V over its place in the frame, pointing down at it', () => {
    expect(edgePointer(0.2, 0.1)).toMatchObject({ x: 0.2, uy: -1, behind: false })
    expect(edgePointer(0.2, 0.1).y).toBeCloseTo(0.1 + LEAD_POINTER.above)
  })

  // Found by stranger H (docs/play/breach-h, finding 6): "the edge arrow flipped sides as I passed". On the way the
  // lead is a compass on the frame's border, and a place passed on one side goes down that side and never crosses.
  it('on the way is an arrow on the border that walks round it with the bearing and never jumps sides', () => {
    expect(compassPointer(0)).toMatchObject({ x: 0, uy: 1, behind: false })
    expect(compassPointer(0).y).toBeCloseTo(LEAD_POINTER.edgeY)
    expect(compassPointer(Math.PI / 2)).toMatchObject({ uy: expect.closeTo(0) as unknown as number, ux: 1 })
    expect(compassPointer(Math.PI / 2).x).toBeCloseTo(LEAD_POINTER.edgeX)
    expect(compassPointer(Math.PI)).toMatchObject({ behind: true })
    expect(compassPointer(Math.PI).y).toBeCloseTo(-LEAD_POINTER.edgeY)
    // Walking straight past a place on your left: its bearing goes from ahead to behind on the left, and the arrow
    // stays on the left half of the border all the way, moving a little each step.
    let last = compassPointer(-0.05)
    for (let a = -0.1; a >= -Math.PI + 0.01; a -= 0.05) {
      const p = compassPointer(a)
      expect(p.x).toBeLessThan(0)
      expect(Math.hypot(p.x - last.x, p.y - last.y)).toBeLessThan(0.2)
      last = p
    }
  })

  // R126 (a): "red and white ◆⚡, red and white ∨, a red bracket, a lamp with a beam": a place that cannot be
  // used hangs nothing in the air, and the lead's chevron is one colour, not red.
  it('draws no mark for a relay already on, the command center, the visitor center or the searchlight, and keeps the rest', () => {
    for (const kind of ['live', 'command', 'visitor', 'rescue'] as const) expect(markShowsAtNight(kind)).toBe(false)
    for (const kind of ['walk', 'fence', 'fault', 'holding', 'staffed', 'shelter'] as const) expect(markShowsAtNight(kind)).toBe(true)
    expect(ONE_LEAD.colour[0]).toBeLessThan(1.5 * ONE_LEAD.colour[1])
  })
})

describe('what a mark is', () => {
  const strokesOf = (kind: Signal, metres: number) => {
    const out: [number, number, number, number, number, boolean][] = []
    signalPrint(kind, metres, 0, (...s) => out.push(s))
    return out
  }
  // Found by stranger A through the test door (round nine): a staffed station's two lit panes read as a pair
  // of white eyes. Round eleven (R126 (a)): the bolt beside a relay's diamond is gone, one mark fewer.
  it('puts a lintel over a station\'s panes and nothing beside a relay\'s diamond', () => {
    for (const metres of [20, 60, 110]) {
      expect(glyphs('fault', strokesOf('fault', metres))).toEqual([])
      const panes = strokesOf('staffed', metres).filter((s) => s[4] > 0)
      const [lintel] = glyphs('staffed', panes)
      expect(lintel![1]).toBeGreaterThan(Math.max(...panes.map(([, y, , h]) => y + h / 2)))
      expect(lintel![2]).toBeGreaterThanOrEqual(Math.max(...panes.map(([x, , w]) => x + w / 2)) - Math.min(...panes.map(([x, , w]) => x - w / 2)))
    }
    expect(glyphs('walk', strokesOf('walk', 40))).toEqual([])
  })
})
