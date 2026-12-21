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
    expect(drawn).toEqual(['bearing', 'go', 'done', 'sign:air', 'sign:town', 'ammo'])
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
      { kind: 'go', drawn: 1 },
      { kind: 'done', drawn: 0.25 },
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
    expect(drawn).toEqual(['go', 'go', 'go', 'sign:town', 'sign:air'])
  })
})

/**
 * Look round thirty-two (R194, ruling A; night-step-21 to -23: three players read the aeroplane as first aid, and the house
 * as a padlock or "Security"): the two places the map rings at the start carry their names, printed over the ring as a
 * park's map prints them, in place of the drawings; a job's ring carries none, and with no names the drawings stand.
 */
describe('the first places carry their names', () => {
  const printed: string[] = []
  const paper = {
    canvas: { width: 192, height: 122 },
    save() {},
    restore() {},
    measureText: (t: string) => ({ width: t.length * 5 }),
    fillRect() {},
    strokeRect() {},
    fillText: (t: string) => void printed.push(t),
  } as unknown as CanvasRenderingContext2D
  const night = (named: boolean) => ({
    fan: { x: 10, y: 10, yaw: 0, halfAngle: 1 },
    rings: [
      { kind: 'job', x: 20, y: 20, crossed: false, since: 60 },
      { kind: 'town', x: 30, y: 30, crossed: false, since: 60, ...(named ? { name: 'Town gate' } : {}) },
      { kind: 'airfield', x: 10, y: 6, crossed: true, since: 60, ...(named ? { name: 'Airfield' } : {}) },
    ],
    lesson: false,
  }) as unknown as MapNightView
  it('prints each name by its ring in place of its drawing, crossed or not, and nothing by a job', () => {
    drawn.length = printed.length = 0
    drawPencil(paper, (x, z) => [x, z], { circle: null } as unknown as MapView, night(true), 24)
    expect(printed).toEqual(['Town gate', 'Airfield'])
    expect(drawn).toEqual(['go', 'go', 'done'])
  })
  it('draws the aeroplane and the house where the rules give no names (PLACE_SIGNS.names null)', () => {
    drawn.length = printed.length = 0
    drawPencil(paper, (x, z) => [x, z], { circle: null } as unknown as MapView, night(false), 24)
    expect(printed).toEqual([])
    expect(drawn).toEqual(['go', 'go', 'done', 'sign:town', 'sign:air'])
  })
})

/**
 * Regression (look round thirty-two, the lockdown on compact, look-shots r1/065): a job's ring drawn at the lockdown beside
 * the airfield's cross covered the cross, and the airfield read as ringed again. Every cross goes over every ring.
 */
describe('a place struck out stays struck out', () => {
  it('draws each cross after every ring, whenever the ring was drawn', () => {
    drawn.length = 0
    const night = {
      fan: { x: 10, y: 10, yaw: 0, halfAngle: 1 },
      rings: [{ kind: 'airfield', x: 10, y: 6, crossed: true, since: 60 }, { kind: 'job', x: 10, y: 6.2, crossed: false, since: 1 }],
      lesson: false,
    } as unknown as MapNightView
    drawPencil({} as CanvasRenderingContext2D, (x, z) => [x, z], { circle: null } as unknown as MapView, night, 24)
    expect(drawn).toEqual(['go', 'done', 'sign:air'])
  })
})

/** Look round thirty-two (look-shots r1/065: a job's ring drawn over "Town gate" hid two letters): a name stands clear of the other rings. */
describe('a place\'s name stands clear of the other rings', () => {
  it('goes over its ring, or under it when a ring stands over it, or aside when both are taken', async () => {
    const { printName } = await import('./mapFace.ts')
    const { PENCIL } = await import('../../core/data/look.ts')
    const plates: [number, number][] = []
    const paper = {
      canvas: { width: 192, height: 122 },
      save() {},
      restore() {},
      measureText: (t: string) => ({ width: t.length * 5 }),
      fillRect: (x: number, y: number) => void plates.push([x, y]),
      strokeRect() {},
      fillText() {},
    } as unknown as CanvasRenderingContext2D
    const step = PENCIL.sign.above
    const h = PENCIL.name.height
    printName(paper, 96, 60, 'Town gate')
    printName(paper, 96, 60, 'Town gate', [[96, 60 - step]])
    printName(paper, 96, 60, 'Town gate', [[96, 60 - step], [96, 60 + step]])
    const [over, under, aside] = plates
    expect(over![1]).toBe(Math.round(60 - step - h / 2))
    expect(under![1]).toBe(Math.round(60 + step - h / 2))
    expect(aside![1]).toBe(Math.round(60 - h / 2))
  })
})

/**
 * The coordinating session's ruling H (2026-12-20, R201; the checker's frame 203 against 205, crops/turn-airfield.png:
 * standing at the airfield's sign facing east, "Airfield" stood over the fan). The printed names never cover your facing
 * mark, as they never cover your circle: a name takes a place clear of your fan's and circle's lead, and where it has
 * none, the mark is drawn again over it.
 */
describe('a printed name never covers your mark', () => {
  const plates: { left: number; top: number; w: number; h: number }[] = []
  const clips: [number, number, number, number][] = []
  const paper = () => ({
    canvas: { width: 192, height: 122 },
    save() {},
    restore() {},
    measureText: (t: string) => ({ width: t.length * 5 }),
    fillRect: (left: number, top: number, w: number, h: number) => {
      drawn.push('plate')
      plates.push({ left, top, w, h })
    },
    strokeRect() {},
    fillText() {},
    beginPath() {},
    rect: (...r: [number, number, number, number]) => void clips.push(r),
    clip: () => void drawn.push('clip'),
  }) as unknown as CanvasRenderingContext2D
  const covered = (ink: readonly (readonly [number, number])[], p: { left: number; top: number; w: number; h: number }) =>
    ink.filter(([x, y]) => x >= p.left && x <= p.left + p.w && y >= p.top && y <= p.top + p.h)

  it('goes under its ring when your fan runs up through the place over it', async () => {
    const { printName } = await import('./mapFace.ts')
    plates.length = 0
    const fan = Array.from({ length: 21 }, (_, i) => [96, 30 + i] as const)
    printName(paper(), 96, 60, 'Airfield', [], fan)
    expect(covered(fan, plates[0]!)).toEqual([])
    expect(plates[0]!.top).toBeGreaterThan(60)
  })

  it('at the airfield\'s sign facing east, with a ring to its west, the name stands clear of the fan (frame 203)', async () => {
    const { bearingInk } = await import('../../assets/looks/brochure/index.ts')
    drawn.length = plates.length = 0
    const at = (x: number, z: number) => [x / 4, z / 4] as const
    // You a metre off the airfield's ring, the circle tight and the fan narrow, facing east (+x); a job's ring to its west.
    const map = { circle: { radius: 1.5 } } as unknown as MapView
    const night = {
      fan: { x: 95.5, y: 60.5, yaw: -Math.PI / 2, halfAngle: 0.12 },
      rings: [{ kind: 'job', x: 70, y: 60, crossed: false, since: 60 }, { kind: 'airfield', x: 96, y: 60, crossed: false, since: 60, name: 'Airfield' }],
      lesson: false,
    } as unknown as MapNightView
    drawPencil(paper(), at, map, night, 4)
    const ink = bearingInk(at, { x: 95.5 * 4, z: 60.5 * 4, yaw: -Math.PI / 2, radius: 6, halfAngle: (0.12 * 180) / Math.PI })
    expect(ink.some(([x]) => x > 110)).toBe(true)
    expect(covered(ink, plates[0]!)).toEqual([])
    expect(drawn).not.toContain('clip')
  })

  it('where every place it has would cover your mark, your mark is drawn again over the name', () => {
    drawn.length = plates.length = clips.length = 0
    const at = (x: number, z: number) => [x / 4, z / 4] as const
    // A loose circle 13 sheet pixels round the ring: its lead runs through all four places by the ring.
    const map = { circle: { radius: 13 } } as unknown as MapView
    const night = {
      fan: { x: 96, y: 60, yaw: 0, halfAngle: Math.PI / 2 },
      rings: [{ kind: 'airfield', x: 96, y: 60, crossed: false, since: 60, name: 'Airfield' }],
      lesson: false,
    } as unknown as MapNightView
    drawPencil(paper(), at, map, night, 4)
    expect(drawn.slice(drawn.indexOf('plate'))).toEqual(['plate', 'clip', 'bearing'])
    expect(clips).toEqual([[plates[0]!.left, plates[0]!.top, plates[0]!.w, plates[0]!.h]])
  })
})
