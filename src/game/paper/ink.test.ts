/** What his own pen writes on the printed map (ink.ts). */
import { describe, expect, it } from 'vitest'
import type { MapView } from '../../contract/view.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { distance } from '../../core/geom/vec2.ts'
import { AREA_SHAPE } from './areaSheet.ts'
import { guessOf, guessTakes, INKED, leaning, type Guess } from './ink.ts'
import { overlap } from './labels.ts'
import { offSheet, type Box } from './sheet.ts'

describe('the ring where he thinks he is', () => {
  // Fresh player two-4, 2026-12-23 (817): by the park's edge the ring's middle, which is never quite where he stands, lay off the printed sheet.
  it('has its middle on what is printed, and still holds the place he stands on', () => {
    const at = (x: number, y: number) => guessOf(AREA_SHAPE, { circle: { x, y, radius: 2 }, way: { fan: { x, y, yaw: 0, halfAngle: 0.3 } } } as unknown as MapView)!, ground = offSheet(AREA_SHAPE)
    for (const [x, y, you] of [[-1.4, 8, [0.2, 8.4]], [31, 21, [29.6, 19.7]], [12, 9, [12.5, 9.5]]] as const) {
      const g = at(x, y), middle = ground([g.x, g.y])
      expect(middle.x).toBeGreaterThanOrEqual(-1e-6)
      expect(middle.x).toBeLessThanOrEqual(30 * M + 1e-6)
      expect(middle.z).toBeGreaterThanOrEqual(-1e-6)
      expect(middle.z).toBeLessThanOrEqual(20 * M + 1e-6)
      expect(distance({ x: you[0] * M, z: you[1] * M }, middle)).toBeLessThanOrEqual(g.r / AREA_SHAPE.k)
    }
  })
})

/** The coordinating session, 2026-12-27, of the first slanted sheets: "no name and no pen mark may lie under them" (his pin and his pointer stood on "Keepers' room"). */
describe('his pin', () => {
  const g = (facing: number): Guess => ({ x: 400, y: 300, r: INKED.leastGuess, facing, half: 0.2 })
  const head = (q: Guess): Box => guessTakes(q).at(-1)!
  it('leans away from a name that is printed over where he stands, whichever way he looks', () => {
    const name: Box = { x: 370, y: 258, w: 62, h: 15 }
    for (let k = 0; k < 16; k++) {
      expect(overlap(head(leaning(g((k * Math.PI) / 8), [])), name)).toBeGreaterThan(0)
      const [x, y] = [Math.sin(leaning(g((k * Math.PI) / 8), [name]).lean ?? 0), -Math.cos(leaning(g((k * Math.PI) / 8), [name]).lean ?? 0)].map((v) => v * INKED.pin.high * 1.2) as [number, number], r = INKED.pin.head
      expect(overlap({ x: 400 + x - r, y: 300 + y - r, w: 2 * r, h: 2 * r }, name), `looking ${k}`).toBe(0)
    }
  })
  it('stands upright where nothing is in its way, and is not set at all where he is lost', () => {
    expect(leaning(g(Math.PI / 4), []).lean).toBeUndefined()
    expect(leaning({ ...g(0), r: 90 }, [{ x: 370, y: 258, w: 62, h: 15 }]).lean).toBeUndefined()
  })
})
