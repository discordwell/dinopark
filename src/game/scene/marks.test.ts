import { describe, expect, it } from 'vitest'
import { FAR_LIGHTS, LEAD_POINTER, MARK_GLYPHS, MARK_REACH } from '../../core/data/look.ts'
import { signalPrint, type Signal } from '../../assets/looks/brochure/signals.ts'
import { edgePointer, glyphs, markShows } from './marks.ts'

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

describe('the lead off the frame', () => {
  // Found by stranger B through the test door (round nine): the red diamond hid whenever the relay was
  // off the frame or far, for minutes. The lead now always has a mark: its own, or a chevron.
  it('is a chevron at the edge towards it, at the side to turn to when behind, and over it when too far', () => {
    expect(edgePointer(0.2, 0.1, false, 40)).toBeNull()
    const right = edgePointer(3, 0, false, 40)!
    expect(right.x).toBeCloseTo(LEAD_POINTER.edgeX)
    expect(right.ux).toBeCloseTo(1)
    // Behind and a little to the left on the projection (which flips behind you): turn right.
    expect(edgePointer(-0.3, 0.2, true, 40)!.ux).toBe(1)
    // Round ten: behind you it says so (drawn doubled); off to one side in front, it does not.
    expect(edgePointer(-0.3, 0.2, true, 40)!.behind).toBe(true)
    expect(right.behind).toBe(false)
    const far = edgePointer(0.2, 0.1, false, FAR_LIGHTS.reach + 10)!
    // Round ten: a bend of the walk to the stop has no mark, so near and in the frame it still has the chevron over it.
    expect(edgePointer(0.2, 0.1, false, 12, true)).toMatchObject({ x: 0.2, uy: -1 })
    expect(far.x).toBeCloseTo(0.2)
    expect(far.uy).toBe(-1)
  })
})

describe('what a mark is', () => {
  const strokesOf = (kind: Signal, metres: number) => {
    const out: [number, number, number, number, number, boolean][] = []
    signalPrint(kind, metres, 0, (...s) => out.push(s))
    return out
  }
  // Found by stranger A through the test door (round nine): the red diamond read as a goal, an animal and
  // a person before it read as a relay, and a staffed station's two lit panes read as a pair of white eyes.
  it('puts a white bolt beside a relay\'s diamond and a lintel over a station\'s panes', () => {
    for (const metres of [20, 60, 110]) {
      const fault = strokesOf('fault', metres)
      const bolt = glyphs('fault', fault)
      expect(bolt.length).toBe(17)
      const right = Math.max(...fault.map(([x, , w]) => x + w / 2))
      expect(bolt.every(([x, , , , , red]) => x > right && !red)).toBe(true)
      const panes = strokesOf('staffed', metres).filter((s) => s[4] > 0)
      const [lintel] = glyphs('staffed', panes)
      expect(lintel![1]).toBeGreaterThan(Math.max(...panes.map(([, y, , h]) => y + h / 2)))
      expect(lintel![2]).toBeGreaterThanOrEqual(Math.max(...panes.map(([x, , w]) => x + w / 2)) - Math.min(...panes.map(([x, , w]) => x - w / 2)))
    }
    expect(glyphs('walk', strokesOf('walk', 40))).toEqual([])
  })
})

describe('the bolt beside a relay', () => {
  // Round nine's own frames: up close the bolt was cut off by the top of the frame; at the lead's larger size it broke into shards.
  it('keeps whole squares, side by side, no larger than MARK_GLYPHS.boltCellMax however large the diamond', () => {
    const diamond = (height: number): [number, number, number, number, number, boolean][] => [[0, 0, height, height, 1, true]]
    for (const height of [4, 13.6, 40, 120]) {
      const bolt = glyphs('fault', diamond(height))
      const size = bolt[0]![2]
      expect(size).toBeLessThanOrEqual(MARK_GLYPHS.boltCellMax)
      expect(bolt.every(([, , w, h]) => w === size && h === size)).toBe(true)
      // Every square on the same grid: its distance from the first a whole number of squares.
      for (const [x, y] of bolt) {
        expect(((x - bolt[0]![0]) / size) % 1).toBeCloseTo(0)
        expect(((y - bolt[0]![1]) / size) % 1).toBeCloseTo(0)
      }
    }
  })
})
