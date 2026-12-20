/**
 * Regression (look round twenty-nine, step 3, the blind pass on the held map, .audit/r29/guesses-after.json): a loose fan
 * drawn after the places hid the airstrip's ring whole when it lay across it (compact 04 and 05, exposed 12 at the
 * first frame up: the reader took the town for the nearest ring, 63 to 77 degrees off). The places go over the bearing.
 */
import { describe, expect, it, vi } from 'vitest'
import type { MapNightView } from '../../contract/way.ts'
import type { MapView } from '../../contract/view.ts'

const drawn: string[] = []
const marks: { kind: string; drawn: number }[] = []
const bearings: { radius: number; halfAngle: number }[] = []
vi.mock('../../assets/looks/brochure/index.ts', async (load) => {
  const kit = await load<typeof import('../../assets/looks/brochure/index.ts')>()
  return {
    ...kit,
    pencilBearing: (_c: unknown, _at: unknown, b: { radius: number; halfAngle: number }) => {
      drawn.push('bearing')
      bearings.push(b)
    },
    pencilPlace: (_c: unknown, _x: number, _y: number, kind: string, _size?: number, progress = 1) => {
      drawn.push(kind)
      marks.push({ kind, drawn: progress })
    },
    pencilSign: (_c: unknown, _x: number, _y: number, kind: string) => {
      drawn.push(`sign:${kind}`)
    },
  }
})

const { drawPencil } = await import('./mapFace.ts')

describe('the pencil on the held map', () => {
  it('draws the places over the bearing, so a fan across a ring never hides it', () => {
    const map = { circle: { radius: 2 } } as unknown as MapView
    const night = {
      fan: { x: 10, y: 10, yaw: 0, halfAngle: 1 },
      rings: [{ kind: 'airfield', x: 10, y: 6, crossed: false, since: 0 }, { kind: 'town', x: 30, y: 30, crossed: true, since: 5 }],
      points: [{ kind: 'rack', x: 12, y: 8, emptied: false }],
      lesson: false,
    } as unknown as MapNightView
    drawPencil({} as CanvasRenderingContext2D, (x, z) => [x, z], map, night, 24)
    expect(drawn).toEqual(['bearing', 'go', 'sign:air', 'done', 'sign:town', 'ammo'])
  })
})

/**
 * Look round thirty, step 4 (art/post-scene's handoff): the kit reads the hand's pressure from the true estimates, so the
 * circle goes to it at its true size, however small on the paper; a ring goes on over PENCIL.drawSeconds from its
 * `since`, and a new cross is drawn over the whole ring until the cross is down.
 */
describe('the pencil goes on as the rules draw it', () => {
  it('passes the true circle and fan, and draws each ring and cross from its since', async () => {
    const { PENCIL } = await import('../../core/data/look.ts')
    drawn.length = marks.length = bearings.length = 0
    const map = { circle: { radius: 0.125 } } as unknown as MapView
    const night = {
      fan: { x: 10, y: 10, yaw: 0, halfAngle: Math.PI / 4 },
      rings: [
        { kind: 'airfield', x: 10, y: 6, crossed: false, since: PENCIL.drawSeconds / 2 },
        { kind: 'job', x: 20, y: 6, crossed: true, since: PENCIL.drawSeconds / 4 },
        { kind: 'town', x: 30, y: 30, crossed: false, since: 60 },
      ],
      lesson: false,
    } as unknown as MapNightView
    drawPencil({} as CanvasRenderingContext2D, (x, z) => [x / 100, z / 100], map, night, 24)
    expect(bearings).toEqual([expect.objectContaining({ radius: 3, halfAngle: 45 })])
    expect(marks).toEqual([
      { kind: 'go', drawn: 0.5 },
      { kind: 'go', drawn: 1 },
      { kind: 'done', drawn: 0.25 },
      { kind: 'go', drawn: 1 },
    ])
  })
})

/**
 * Look round thirty-one, step 5 (way's hand, .audit/w2/hand2 frames 003 and 006): the airfield's ring and the town's were
 * told apart only by the paper's tiny drawing inside each. Each carries its own pencil sign; a job's ring carries none.
 */
describe('the rings read apart', () => {
  it('an aeroplane by the airfield, a house by the town, nothing by a job', () => {
    drawn.length = 0
    const map = { circle: null } as unknown as MapView
    const night = {
      fan: { x: 10, y: 10, yaw: 0, halfAngle: 1 },
      rings: [{ kind: 'job', x: 20, y: 20, crossed: false, since: 60 }, { kind: 'town', x: 30, y: 30, crossed: false, since: 60 }, { kind: 'airfield', x: 10, y: 6, crossed: false, since: 60 }],
      lesson: false,
    } as unknown as MapNightView
    drawPencil({} as CanvasRenderingContext2D, (x, z) => [x, z], map, night, 24)
    expect(drawn).toEqual(['go', 'go', 'sign:town', 'go', 'sign:air'])
  })
})
