/**
 * Regression (look round twenty-nine, step 3, the blind pass on the held map, .audit/r29/guesses-after.json): a loose fan
 * drawn after the places hid the airstrip's ring whole when it lay across it (compact 04 and 05, exposed 12 at the
 * first frame up: the reader took the town for the nearest ring, 63 to 77 degrees off). The places go over the bearing.
 * Map night round three (R205): over your circle; your fan is now a short band, drawn over them, so facing a place near
 * you it is not lost under that place's ring.
 * Map night round four (the coordinating session's ruling Q, R210; the cold check: settled at a sign your mark lay under
 * the ring and its cross and all but vanished): your mark, a short band and a shaded circle each haloed in the paper's
 * colour, goes over every ring, cross and name, so it is found at a glance wherever it lies.
 */
import { describe, expect, it, vi } from 'vitest'
import type { MapNightView } from '../../contract/way.ts'
import type { MapView } from '../../contract/view.ts'
import { MAP_FACE } from '../../core/data/look.ts'
import { MARK_TINT } from '../../assets/looks/brochure/pencil.ts'

const drawn: string[] = []
const marks: { kind: string; drawn: number }[] = []
const bearings: { radius: number; halfAngle: number }[] = []
vi.mock('../../assets/looks/brochure/index.ts', async (load) => {
  const kit = await load<typeof import('../../assets/looks/brochure/index.ts')>()
  return {
    ...kit,
    pencilBearing: (_c: unknown, _at: unknown, b: { radius: number; halfAngle: number }, parts = 'both') => {
      drawn.push(parts === 'both' ? 'bearing' : `bearing:${parts}`)
      if (parts !== 'fan') bearings.push(b)
    },
    pencilPlace: (_c: unknown, _x: number, _y: number, kind: string, _size?: number, progress = 1) => {
      drawn.push(kind)
      marks.push({ kind, drawn: progress })
    },
    pencilSign: (_c: unknown, _x: number, _y: number, kind: string) => {
      drawn.push(`sign:${kind}`)
    },
    pencilRing: (_c: unknown, _x: number, _y: number, oval: readonly [number, number], kind: string, progress = 1, halo?: number) => {
      drawn.push(halo === 0 ? `${kind}:lead` : kind)
      marks.push({ kind, drawn: progress })
      ovals.push(oval)
    },
  }
})
const ovals: (readonly [number, number])[] = []

const { drawPencil } = await import('./mapFace.ts')

describe('the pencil on the held map', () => {
  it('draws your mark over the places, after every ring, cross and rack (R210)', () => {
    const map = { circle: { radius: 2 } } as unknown as MapView
    const night = {
      fan: { x: 10, y: 10, yaw: 0, halfAngle: 1 },
      rings: [{ kind: 'airfield', x: 10, y: 6, crossed: false, since: 0 }, { kind: 'town', x: 30, y: 30, crossed: true, since: 5 }],
      points: [{ kind: 'rack', x: 12, y: 8, emptied: false }],
      lesson: false,
    } as unknown as MapNightView
    drawPencil({} as CanvasRenderingContext2D, (x, z) => [x, z], map, night, 24)
    expect(drawn).toEqual(['go', 'done', 'sign:air', 'sign:town', 'ammo', 'bearing'])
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
    beginPath() {},
    moveTo() {},
    lineTo() {},
    stroke() {},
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
    const { namePlaces } = await import('./mapFace.ts')
    const { PENCIL } = await import('../../core/data/look.ts')
    const { RING } = await import('../../assets/looks/brochure/index.ts')
    const paper = { canvas: { width: 192, height: 122 }, save() {}, restore() {}, measureText: (t: string) => ({ width: t.length * 5 }) } as unknown as CanvasRenderingContext2D
    const h = PENCIL.name.height
    const ring = [6, 3] as const
    const town = { at: [96, 60] as const, oval: ring, name: 'Town gate' }
    const other = (y: number) => ({ at: [96, y] as const, oval: [6, 3] as const, name: 'Sensor' })
    const [over, under, aside] = [[], [other(42)], [other(42), other(78)]].map((more) => namePlaces(paper, [town, ...more])[0]!.plate)
    const ry = ring[1] + RING.halo
    expect(over!.top).toBe(Math.round(60 - ry - h / 2 - PENCIL.name.clear - h / 2))
    expect(under!.top).toBe(Math.round(60 + ry + h / 2 + PENCIL.name.clear - h / 2))
    expect(aside!.top).toBe(Math.round(60 - h / 2))
  })
})

/**
 * Map night round three (the coordinating session's rulings I, J and K: R202, R203, R204; night-step-33: "The 'Town gate'
 * and 'Airfield' labels jumped to different places from one look to the next"): "Sensor" is printed by each job's ring;
 * a ring is drawn as wide on the paper as the rules make it on the ground; a name's place hangs on the rings alone, so it
 * stays put whatever your mark does, and your mark is drawn over it where they meet.
 */
describe('the names stay put, and your mark goes over them', () => {
  const plates: { left: number; top: number; w: number; h: number }[] = []
  const printed: string[] = []
  const inks: string[] = []
  const paper = () => ({
    canvas: { width: 192, height: 122 },
    fillStyle: '',
    save() {},
    restore() {},
    measureText: (t: string) => ({ width: t.length * 5 }),
    fillRect(this: { fillStyle: string }, left: number, top: number, w: number, h: number) {
      drawn.push('plate')
      plates.push({ left, top, w, h })
      inks.push(`fill ${this.fillStyle}`)
    },
    strokeRect() {},
    fill(this: { fillStyle: string }) {
      inks.push(`wash ${this.fillStyle}`)
    },
    fillText(this: { fillStyle: string }, t: string) {
      printed.push(t)
      inks.push(`${t} ${this.fillStyle}`)
    },
    strokeText() {},
    beginPath() {},
    moveTo() {},
    lineTo() {},
    closePath() {},
    stroke() {},
    rect() {},
    clip: () => void drawn.push('clip'),
  }) as unknown as CanvasRenderingContext2D
  const at = (x: number, z: number) => [x / 4, z / 4] as const
  const rings = [
    { kind: 'airfield', x: 96, y: 60, crossed: true, since: 60, name: 'Airfield', radius: 1.25 },
    { kind: 'job', x: 98, y: 61, crossed: false, since: 60, name: 'Sensor', radius: 1.25 },
    { kind: 'job', x: 60, y: 30, crossed: false, since: 60, name: 'Sensor', radius: 1.25 },
  ]
  const night = (fan: { x: number; y: number; yaw: number; halfAngle: number }) => ({
    fan,
    rings,
    places: rings.map(({ x, y, name, radius }) => ({ x, y, name, radius })),
    lesson: false,
  }) as unknown as MapNightView

  it('prints "Sensor" by each job\'s ring, at the same places whatever the circle and the fan', () => {
    const seen: string[] = []
    for (const [radius, fan] of [[0.2, { x: 96, y: 60, yaw: 0, halfAngle: 0.1 }], [2.5, { x: 97, y: 61, yaw: 2, halfAngle: Math.PI / 2 }], [1, { x: 60, y: 31, yaw: -1, halfAngle: 1 }]] as const) {
      plates.length = printed.length = 0
      drawPencil(paper(), at, { circle: { radius } } as unknown as MapView, night(fan), 4)
      // The three plates; then those your mark lies over, under it and with it (round five).
      expect(printed.slice(0, 3)).toEqual(['Airfield', 'Sensor', 'Sensor'])
      seen.push(JSON.stringify(plates.slice(0, 3)))
    }
    expect(new Set(seen).size).toBe(1)
    // No two plates over each other.
    const three = plates.slice(0, 3)
    three.forEach((p, i) => three.slice(i + 1).forEach((q) => expect(p.left + p.w <= q.left || q.left + q.w <= p.left || p.top + p.h <= q.top || q.top + q.h <= p.top).toBe(true)))
  })

  it('keeps "Airfield" where it was when a sensor is ringed on the same spot at the lockdown', () => {
    const before = { ...night({ x: 60, y: 31, yaw: -1, halfAngle: 1 }), rings: [night({ x: 0, y: 0, yaw: 0, halfAngle: 1 }).rings[0]!] } as unknown as MapNightView
    plates.length = 0
    drawPencil(paper(), at, { circle: null } as unknown as MapView, before, 4)
    const alone = plates[0]
    plates.length = 0
    drawPencil(paper(), at, { circle: null } as unknown as MapView, night({ x: 60, y: 31, yaw: -1, halfAngle: 1 }), 4)
    expect(plates[0]).toEqual(alone)
  })

  it('draws each ring as wide on the paper as on the ground (R203)', () => {
    ovals.length = 0
    drawPencil(paper(), (x, z) => [0.2 * (x - z), 0.1 * (x + z)], { circle: null } as unknown as MapView, night({ x: 0, y: 0, yaw: 0, halfAngle: 1 }), 24)
    // 1.25 cells of 24 m: 30 m; on this paper a metre east is (0.2, 0.1) and south (-0.2, 0.1).
    for (const [w, h] of ovals) {
      expect(w).toBeCloseTo(30 * Math.hypot(0.2, 0.2), 9)
      expect(h).toBeCloseTo(30 * Math.hypot(0.1, 0.1), 9)
    }
    expect(ovals).toHaveLength(3)
  })

  it('draws your mark over every plate; inside a plate it lies over, a wash of its ink with the words whole over it (round five)', () => {
    drawn.length = printed.length = inks.length = 0
    drawPencil(paper(), at, { circle: { radius: 2 } } as unknown as MapView, night({ x: 96, y: 60, yaw: 0, halfAngle: 1 }), 4)
    expect(drawn.indexOf('plate')).toBeLessThan(drawn.indexOf('bearing'))
    expect(drawn.filter((d) => d.startsWith('bearing'))).toEqual(['bearing'])
    // The three plates as printed, then for each plate the mark lies over: the plate, the mark's wash, the words over it
    // in the map's ink.
    expect(printed.slice(0, 3)).toEqual(['Airfield', 'Sensor', 'Sensor'])
    const after = inks.slice(6)
    expect(after.length).toBeGreaterThan(0)
    for (let k = 0; k < after.length; k += 3) {
      const word = after[k + 2]!.split(' ')[0]!
      expect(after.slice(k, k + 3)).toEqual([`fill ${MAP_FACE.paper}`, `wash ${MARK_TINT}`, `${word} ${MAP_FACE.line}`])
    }
  })
})

/**
 * Regression (map night round five; the cold check of round four, frame 544: settled 1.5 m from compact's first lit sensor
 * sign, your mark, as large on the paper as a ring, covered the place's ring and its cross whole). Under your mark a ring's
 * lead and its cross are drawn again over it, with no halo, so the place is made out through it; a ring it does not touch
 * is not drawn again.
 */
describe('under your mark the place shows through', () => {
  const paper = () => ({ canvas: { width: 186, height: 118 }, save() {}, restore() {}, measureText: (t: string) => ({ width: t.length * 5 }), fillRect() {}, strokeRect() {}, fillText() {}, beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, stroke() {}, rect() {}, clip: () => void drawn.push('clip') }) as unknown as CanvasRenderingContext2D
  const at = (x: number, z: number) => [x / 4, z / 4] as const
  const night = (crossed: boolean) => ({
    fan: { x: 96, y: 60, yaw: 0, halfAngle: 0.2 },
    rings: [
      { kind: 'job', x: 96, y: 60, crossed, since: 60, radius: 1.25 },
      { kind: 'town', x: 20, y: 20, crossed: false, since: 60, radius: 1.25 },
    ],
    lesson: false,
  }) as unknown as MapNightView

  it('draws the ring\'s lead again over your mark where it lies on the ring, and only that ring', () => {
    drawn.length = 0
    drawPencil(paper(), at, { circle: { radius: 1 } } as unknown as MapView, night(false), 4)
    expect(drawn.slice(drawn.indexOf('bearing'))).toEqual(['bearing', 'clip', 'go:lead'])
  })

  it('draws the cross\'s lead again over your mark on a place done', () => {
    drawn.length = 0
    drawPencil(paper(), at, { circle: { radius: 1 } } as unknown as MapView, night(true), 4)
    expect(drawn.slice(drawn.indexOf('bearing'))).toEqual(['bearing', 'clip', 'done:lead'])
  })
})
