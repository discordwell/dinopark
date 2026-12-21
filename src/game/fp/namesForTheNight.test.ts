/**
 * The coordinating session's ruling R (2026-12-21, R211). The cold check of round three: at the lockdown "Town gate" jumped
 * from over its ring to under it on compact, "Airfield" on exposed, both on sprawling; and where rings sit together no
 * one could tell which plate named which ring (compact's airfield and first sensor, 1.6 sheet pixels apart; exposed's
 * town and the sensor 13 pixels beside it). What a player meets now: each name in one place all night, whatever rings
 * are drawn, and each plate touching its own ring or tied to it by a short stroke, clear of every other ring.
 * Map night round five (the cold check of round four, frame 534: compact's pair, the airfield's ring at 0.6 inside the
 * sensor's, printed as one thick ring with two names): two rings on one spot are drawn side by side, each its full size.
 */
import { describe, expect, it } from 'vitest'
import { PENCIL } from '../../core/data/look.ts'
import { RING } from '../../assets/looks/brochure/index.ts'
import { namePlaces, sideBySide, type SheetBox, type SheetPlace } from './mapFace.ts'

const paper = { canvas: { width: 192, height: 122 }, save() {}, restore() {}, measureText: (t: string) => ({ width: t.length * 5 }) } as unknown as CanvasRenderingContext2D
// A ring of PLACE_SIGNS.ringMetres as the 186 by 118 sheet draws it.
const oval = [6.03, 3.01] as const
// The test parks' places on the sheet (the paper's crop: a metre east (0.147, 0.073) sheet pixels, south (-0.147, 0.073)).
const exposed: SheetPlace[] = [
  { at: [142.6, 48.4], oval, name: 'Airfield' },
  { at: [50.1, 58.5], oval, name: 'Town gate' },
  { at: [117.2, 34.6], oval, name: 'Sensor' },
  { at: [63.1, 63.8], oval, name: 'Sensor' },
  { at: [96, 80.2], oval, name: 'Sensor' },
]
const compact: SheetPlace[] = [
  { at: [142.6, 48.4], oval, name: 'Airfield' },
  { at: [50.1, 58.5], oval, name: 'Town gate' },
  { at: [144.2, 48], oval, name: 'Sensor' },
  { at: [36, 50.4], oval, name: 'Sensor' },
  { at: [88.9, 48.6], oval, name: 'Sensor' },
]

/** Whether a point lies inside an oval round `at` reaching `rx` and `ry`. */
const inside = ([x, y]: readonly [number, number], [cx, cy]: readonly [number, number], rx: number, ry: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1
/** The plate's pixels inside an oval. */
const covered = (p: SheetBox, at: readonly [number, number], rx: number, ry: number) => {
  let n = 0
  for (let x = p.left + 0.5; x < p.left + p.w; x++) for (let y = p.top + 0.5; y < p.top + p.h; y++) if (inside([x, y], at, rx, ry)) n++
  return n
}
/** How far a box stands from an oval's edge, sheet pixels (0 where it reaches it). */
const offOval = (p: SheetBox, [cx, cy]: readonly [number, number], rx: number, ry: number) => {
  let best = Infinity
  for (let k = 0; k < 360; k++) {
    const [x, y] = [cx + rx * Math.cos((k * Math.PI) / 180), cy + ry * Math.sin((k * Math.PI) / 180)]
    const dx = Math.max(p.left - x, 0, x - (p.left + p.w)), dy = Math.max(p.top - y, 0, y - (p.top + p.h))
    best = Math.min(best, Math.hypot(dx, dy))
  }
  return best
}

describe.each([['exposed', exposed], ['compact', compact]] as const)('R211 (R) on %s\'s places', (_, places) => {
  const drawn = sideBySide(places)
  const names = namePlaces(paper, drawn)

  it('each plate touches its own ring or is tied to it, and covers no other ring', () => {
    names.forEach(({ plate, tie }, i) => {
      const own = drawn[i]!
      // A ring's drawn edge: the outer edge of its lead.
      const [rx, ry] = [own.oval[0] + RING.lead / 2, own.oval[1] + RING.lead / 2]
      if (tie === null) expect(offOval(plate, own.at, rx, ry)).toBeLessThanOrEqual(PENCIL.name.clear + 1)
      else {
        // The stroke runs from the plate's edge to its own ring, and no further than a few steps.
        expect(Math.abs(((tie[1][0] - own.at[0]) / rx) ** 2 + ((tie[1][1] - own.at[1]) / ry) ** 2 - 1)).toBeLessThan(0.05)
        expect(Math.hypot(tie[1][0] - tie[0][0], tie[1][1] - tie[0][1])).toBeLessThanOrEqual(PENCIL.name.clear + PENCIL.name.farTies * PENCIL.name.tie + 2)
      }
      drawn.forEach((o, j) => {
        if (j === i) return
        // Every other ring is kept clear of by a margin.
        const grow = RING.halo + RING.lead + PENCIL.name.apart
        expect(covered(plate, o.at, o.oval[0] + grow, o.oval[1] + grow)).toBe(0)
      })
    })
  })

  it('no two plates over each other', () => {
    names.forEach(({ plate: p }, i) => names.slice(i + 1).forEach(({ plate: q }) => expect(p.left + p.w <= q.left || q.left + q.w <= p.left || p.top + p.h <= q.top || q.top + q.h <= p.top).toBe(true)))
  })
})

describe('two rings on one spot are drawn side by side (map night round five)', () => {
  for (const [what, pair] of [
    // compact's airfield and first sensor before the airfield's box went onto the sensor's mast, 1.6 sheet pixels apart;
    ['1.6 pixels apart', compact.slice(0, 3).filter((_, i) => i !== 1)],
    // and since, one sign carrying both boxes: one point.
    ['at one point', [compact[0]!, { ...compact[2]!, at: compact[0]!.at }]],
  ] as const)
    it(`each its full size, a ring's half width and more apart, each place inside its own (${what})`, () => {
      const [a, b] = sideBySide(pair)
      expect([a!.oval, b!.oval]).toEqual([pair[0]!.oval, pair[1]!.oval])
      expect(Math.hypot(b!.at[0] - a!.at[0], b!.at[1] - a!.at[1])).toBeGreaterThanOrEqual(PENCIL.name.side * oval[0] - 1e-9)
      expect(inside(pair[0]!.at, a!.at, ...a!.oval)).toBe(true)
      expect(inside(pair[1]!.at, b!.at, ...b!.oval)).toBe(true)
      // The earlier place to the left where they stand at one point.
      expect(a!.at[0]).toBeLessThan(b!.at[0])
    })

  it('moves no ring that stands a ring\'s half width or more from every other (exposed\'s town and the sensor beside it)', () => {
    expect(sideBySide(exposed)).toEqual(exposed)
    expect(sideBySide(compact).filter((_, i) => i !== 0 && i !== 2)).toEqual(compact.filter((_, i) => i !== 0 && i !== 2))
  })
})
