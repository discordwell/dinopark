import { describe, expect, it } from 'vitest'
import { JOB_LAMPS, LEAD_POINTER, MARK_REACH, ONE_LEAD, RACK_MARKS } from '../../core/data/look.ts'
import { signalPrint, type Signal } from '../../assets/looks/brochure/signals.ts'
import { arrowPixels, chevronCells, compassPointer, edgePointer, markShows, markShowsAtNight, oneWindow, rackPrint, jobLampPrint } from './marks.ts'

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
    // Behind you it is on a side, never at the bottom's middle pointing down, where it was a V over nothing.
    expect(Math.abs(compassPointer(Math.PI).x)).toBeCloseTo(LEAD_POINTER.edgeX)
    // Walking straight past a place on your left: its bearing goes from ahead to behind on the left, and the arrow
    // stays on the left half of the border all the way, moving a little each step.
    let last = compassPointer(-0.05)
    for (let a = -0.1; a >= -Math.PI + 0.01; a -= 0.05) {
      const p = compassPointer(a, last.side)
      expect(p.x).toBeLessThan(0)
      expect(Math.hypot(p.x - last.x, p.y - last.y)).toBeLessThan(0.2)
      last = p
    }
  })

  // Round twelve's frames: turning round with the place behind you, the arrow stayed in the bottom's middle and swung
  // from one corner to the other as the bearing crossed behind. It keeps the side it stood on until the place is well
  // round to the other side.
  it('keeps its side as the place crosses behind you', () => {
    const right = compassPointer(Math.PI - 1, -1)
    expect(right.side).toBe(1)
    const crossed = compassPointer(-Math.PI + 0.1, right.side)
    expect(crossed).toMatchObject({ side: 1, x: LEAD_POINTER.edgeX })
    expect(compassPointer(-Math.PI + LEAD_POINTER.behindKeep + 0.05, crossed.side).side).toBe(-1)
  })

  // Round twelve's frames (r12 air): with the place ahead and to the left, the arrow stood in the frame's top-left
  // corner over the job dots. The border keeps out of the HUD's corner, and still moves a little each step.
  it('keeps out of the corner the faces and job dots fill', () => {
    const hud = { x: -0.4, y: 0.45 }
    let last = compassPointer(0, 1, hud)
    for (let a = 0; a >= -Math.PI / 2; a -= 0.02) {
      const p = compassPointer(a, 1, hud)
      expect(p.x > hud.x && p.y < hud.y ? true : p.x > hud.x + LEAD_POINTER.hudGap / 2 || p.y < hud.y - LEAD_POINTER.hudGap / 2).toBe(true)
      expect(Math.hypot(p.x - last.x, p.y - last.y)).toBeLessThan(0.2)
      last = p
    }
    expect(compassPointer(0, 1, hud).y).toBeCloseTo(LEAD_POINTER.edgeY)
  })

  // R126 (a): "red and white ◆⚡, red and white ∨, a red bracket, a lamp with a beam": a place that cannot be
  // used hangs nothing in the air, and the lead's chevron is one colour, not red.
  it('draws no mark for a relay, the command center, the visitor center or the searchlight, and keeps the rest', () => {
    // Round twelve (stranger H, "red diamonds over relays", read as animals): nor a dead relay's beacon on its mast top.
    for (const kind of ['live', 'fault', 'holding', 'command', 'visitor', 'rescue'] as const) expect(markShowsAtNight(kind)).toBe(false)
    for (const kind of ['walk', 'fence', 'staffed', 'shelter'] as const) expect(markShowsAtNight(kind)).toBe(true)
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
  // of white eyes; round nine's lintel over them was, to stranger H (round twelve), "a white bar over two squares"
  // in the air near the stations. The station's mark is the one lit window the panes are, where they are.
  it('draws a station\'s panes as one lit window where they are', () => {
    for (const metres of [20, 60, 110]) {
      const panes = strokesOf('staffed', metres).filter((s) => s[4] > 0)
      const window = oneWindow(panes)
      expect(window).toHaveLength(1)
      const [[x, y, w, h]] = window as [[number, number, number, number, number, boolean]]
      expect(x - w / 2).toBeCloseTo(Math.min(...panes.map(([px, , pw]) => px - pw / 2)), 0)
      expect(x + w / 2).toBeCloseTo(Math.max(...panes.map(([px, , pw]) => px + pw / 2)), 0)
      expect(h).toBeLessThanOrEqual(Math.max(...panes.map(([, , , ph]) => ph)) + 1)
      expect(y).toBeCloseTo(panes[0]![1], 0)
    }
  })

  // Round fourteen (stranger J: the edge form "read to me as a corner marker for minutes"): two arms meeting at a point,
  // turned on the frame's border, are a bracket. At the edge the lead is an arrow: a filled head and a shaft behind it,
  // solid at any angle (squares stepped along a slant broke into a splat on the built page).
  it('at the edge the lead is a solid arrow with a shaft, which reads one way only; over its place it is the V', () => {
    for (const [back, across] of chevronCells()) expect(Math.abs(across)).toBe(back)
    for (const angle of [0, 0.4, Math.PI / 4, 2, -2.6]) {
      const [ux, uy] = [Math.sin(angle), Math.cos(angle)]
      const on = new Set(arrowPixels(100, 100, ux, uy).map(([x, y]) => `${x},${y}`))
      // Solid: every pixel whose middle lies within half a pixel of the arrow's spine, behind its point, is in it.
      const reach = LEAD_POINTER.headPixels + LEAD_POINTER.shaftPixels
      for (let y = 80; y < 120; y++)
        for (let x = 80; x < 120; x++) {
          const [dx, dy] = [x + 0.5 - 100, y + 0.5 - 100]
          const back = -(dx * ux + dy * uy)
          if (back >= 1 && back <= reach && Math.abs(-dx * uy + dy * ux) <= 0.5) expect(on.has(`${x},${y}`)).toBe(true)
        }
      // Wider at the head's back than along the shaft, and nothing ahead of the point: turned end for end it is not itself.
      const width = (d: number) => [...on].filter((k) => { const [x, y] = k.split(',').map(Number) as [number, number]; return Math.abs(-(x + 0.5 - 100) * ux - (y + 0.5 - 100) * uy - d) <= 0.5 }).length
      expect(width(LEAD_POINTER.headPixels - 1)).toBeGreaterThan(2 * width(LEAD_POINTER.headPixels + 2))
      expect([...on].some((k) => { const [x, y] = k.split(',').map(Number) as [number, number]; return (x + 0.5 - 100) * ux + (y + 0.5 - 100) * uy > 0.5 })).toBe(false)
    }
  })
})

// Round fifteen (05): a rack's rounds through a station's window, a tick a round; a job's red lamp from far in.
describe('a rack through the glass and a job\'s red lamps', () => {
  it('strikes one brass tick a round, nine to a row, and none at the rack or past its reach', () => {
    const ticks: [number, number][] = []
    rackPrint(15, 19, (dx, dy) => ticks.push([dx, dy]))
    expect(ticks).toHaveLength(19)
    expect(new Set(ticks.map(([, dy]) => dy)).size).toBe(3)
    let none = 0
    rackPrint(RACK_MARKS.reach + 1, 19, () => none++)
    rackPrint(RACK_MARKS.nearMetres / 2, 19, () => none++)
    expect(none).toBe(0)
  })
  it('a job lamp is red, larger near, gone past its reach', () => {
    const sizes: number[] = []
    jobLampPrint(5, (_x, _y, w, _h, _v, red) => sizes.push(red ? w : -1))
    jobLampPrint(JOB_LAMPS.nearMetres + 10, (_x, _y, w) => sizes.push(w))
    jobLampPrint(JOB_LAMPS.reach, () => sizes.push(0))
    expect(sizes).toEqual([JOB_LAMPS.pixels, 1])
  })
})
