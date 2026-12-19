import { describe, expect, it } from 'vitest'
import type { MapView } from '../../contract/view.ts'
import { MAP_FACE, SOCKETS } from '../../core/data/look.ts'
import { SITE } from '../../core/data/scale.ts'
import { Vector3 } from 'three'
import { IDLE_INPUT, type PlayerState } from '../../contract/breach.ts'
import { stride } from '../../core/breach/player.ts'
import { CELL_WORLD_METRES } from '../../core/data/scale.ts'
import { isoPictureCamera } from '../../gfx/rigs/iso.ts'
import { circleOf, circleZoom, doorOverCircle, dotToBlot, fitted, inkLayers, inkedNotes, shelterDoor, onFace, paperHeading, rimErrands, rimStops, stepAside, type Picture, pens, youArrow } from './mapFace.ts'
import { PLAYER } from '../../core/data/breach.ts'

// A picture that frames the whole site straight down, a pixel a metre, as a stand-in for the builder's iso camera.
const M = 24
const picture: Picture = { canvas: { width: SITE.width * M, height: SITE.height * M } as HTMLCanvasElement, toPicture: (x, z) => ({ u: x / (SITE.width * M), v: z / (SITE.height * M) }) }
const map = (built: readonly [number, number][]): MapView => ({
  ground: Array.from({ length: SITE.width * SITE.height }, (_, i) => (built.some(([x, y]) => x + y * SITE.width === i) ? 'walk' : 'meadow')),
  pens: [], markers: [], facing: 0, raisedSeconds: 0, circle: null, notes: [], route: [], wake: null, supplied: [],
})

describe('the map in your hands (R42)', () => {
  // Found by the coordinator in docs/proof/opening/07-map.png: the park sat small in a wide green field.
  it('shows the park as built filling the paper, a margin round it, at the face\'s shape', () => {
    const aspect = 1.6
    const crop = fitted(picture, map([[6, 8], [17, 8], [6, 9], [17, 9]]), M, aspect)
    const pad = MAP_FACE.fitCells
    // Twelve cells across plus the margin each side; the face's shape decides the height.
    expect(crop.w * SITE.width).toBeCloseTo(12 + 2 * pad)
    expect((crop.w * SITE.width * M) / (crop.h * SITE.height * M)).toBeCloseTo(aspect)
    expect(crop.x * SITE.width).toBeCloseTo(6 - pad)
    expect(crop.x + crop.w / 2).toBeCloseTo(12 / SITE.width)
  })

  it('keeps inside the picture, and shows all of it when nothing is built', () => {
    const crop = fitted(picture, map([[0, 0], [1, 0]]), M, 1.6)
    expect(crop.x).toBe(0)
    expect(crop.y).toBe(0)
    expect(fitted(picture, map([]), M, 1.6)).toEqual({ x: 0, y: 0, w: 1, h: 1 })
  })
})

describe('the circle (R56)', () => {
  // Found by the night's second stranger: the circle's zoom was different each time, as it followed the rules' closing circle.
  it('draws one zoom every time: its reach in cells fills its radius, wherever you stand', () => {
    const at = (x: number, y: number) => [x * 10, y * 10] as const
    expect(circleZoom(at, { x: 3, y: 4 }, 60)).toBeCloseTo(60 / (MAP_FACE.circleCells * 10))
    expect(circleZoom(at, { x: 20, y: 9 }, 60)).toBeCloseTo(circleZoom(at, { x: 3, y: 4 }, 60))
  })
})

describe('the circle says how far (round eight)', () => {
  // Found by this lane's round-seven play of seed 2's thrill park: the map's dot sat on the relay's blot
  // while the relay was 42 m off, and a person stops and searches there.
  it('keeps your dot and the relay\'s blot apart until the relay is within about reach', () => {
    const metres = CELL_WORLD_METRES
    const at = (x: number, y: number) => [x * 10, y * 10] as const
    const relay = { x: 10.5, y: 10.5 }
    const gap = (d: number) => dotToBlot(at, { x: relay.x - d / metres, y: relay.y }, relay, metres)
    for (const d of [40, 20, 10]) expect(gap(d).gap).toBeGreaterThan(d / 2)
    expect(gap(PLAYER.useRangeMetres).gap).toBeLessThanOrEqual(0)
  })

  // Found playing seed 2's thrill park in round eight: past the circle's edge the relay already woken
  // stood on the rim as the same solid blot as one still to wake, and I walked from the station back to it.
  it('puts on the rim only the stops still to reach', () => {
    const at = (x: number, y: number) => [x * 10, y * 10] as const
    const you = { x: 10.5, y: 10.5 }
    // A circle in the face's corner: the stops 4 cells off are under it on the paper but past its zoomed reach.
    const c = { ...circleOf(at, you, 1, CELL_WORLD_METRES), cx: 105, cy: 105 }
    const stop = (kind: 'relay' | 'station', done: boolean, x: number) => ({ kind, x, y: 10.5, via: [], shuns: [], done })
    const route = [stop('relay', true, 14.5), stop('station', false, 6.5)]
    expect(rimStops(route, at, c).map((m) => m.kind)).toEqual(['station'])
    expect(rimStops([{ ...route[0]!, done: false }], at, c).map((m) => m.kind)).toEqual(['relay'])
  })

  // Found by stranger H (docs/play/breach-h, finding 13, e-103 against e-162): "the map's zoom circle had covered the
  // 3 and 4 marks, so I believed it had" counted. An errand still to do under the circle and past its zoomed reach
  // stands on the rim with its number; one done, or one the circle shows inside it, does not.
  it('puts every numbered errand the circle hides on its rim, with its number', () => {
    const at = (x: number, y: number) => [x * 10, y * 10] as const
    const you = { x: 10.5, y: 10.5 }
    const c = { ...circleOf(at, you, 1, CELL_WORLD_METRES), cx: 105, cy: 105 }
    const errand = (board: number, x: number, done = false) => ({ kind: done ? 'relayOn' : 'relay', x, y: 10.5, label: String(board), board }) as const
    const markers = [errand(3, 14.5), errand(4, 6.5), errand(2, 7.5, true), errand(1, 10.6), { kind: 'relay', x: 13.5, y: 10.5, label: '' } as const]
    expect(rimErrands(markers, at, c).map((m) => m.board)).toEqual([3, 4])
    expect(rimErrands(markers, at, c)[0]).toMatchObject({ ux: 1, uy: 0 })
  })

  // Round eleven's report: "the map round the player is a knot". At the door each errand's relay was its blot and
  // number and again its faint "still off" note.
  it('writes no "still off" note on a relay the plan already marks', () => {
    const notes = [{ kind: 'relayDead', x: 3.5, y: 3.5 }, { kind: 'relayDead', x: 8.5, y: 3.5 }, { kind: 'relayDead', x: 12.5, y: 3.5 }, { kind: 'fenceDown', x: 3.5, y: 3.5 }] as const
    const markers = [{ kind: 'relay', x: 3.4, y: 3.8, label: '2', board: 2 }, { kind: 'relay', x: 12.6, y: 3.3, label: '' }] as const
    const route = [{ kind: 'relay', x: 8.5, y: 3.5, done: true, via: [], shuns: [] }, { kind: 'goal', x: 12.5, y: 3.5, done: false, via: [], shuns: [] }] as const
    const m = { ...map([]), notes, markers, route } as unknown as MapView
    expect(inkedNotes(m).map((n) => `${n.kind}@${n.x}`)).toEqual(['relayDead@8.5', 'relayDead@12.5', 'fenceDown@3.5'])
  })

  // Found by both strangers through the test door (round nine): the rim marks read as places to walk
  // to. Each now points out of the circle the way its stop lies: the station west of you, an arrow west.
  it('points each rim mark out of the circle towards its stop', () => {
    const at = (x: number, y: number) => [x * 10, y * 10] as const
    const you = { x: 10.5, y: 10.5 }
    const c = { ...circleOf(at, you, 1, CELL_WORLD_METRES), cx: 105, cy: 105 }
    const [west] = rimStops([{ kind: 'station', x: 6.5, y: 10.5, via: [], shuns: [], done: false }], at, c)
    expect(west!.ux).toBeCloseTo(-1)
    expect(west!.uy).toBeCloseTo(0)
    expect(west!.x).toBeLessThan(c.cx)
  })
})

describe('you on the map (the second stranger\'s night)', () => {
  // Found by the second stranger ("the map's arrow sometimes points the way I walk and sometimes the
  // opposite") and by this lane's replays (90 degrees wrong once in each park): the paper was the builder's
  // picture turned 45 degrees, where north and east are drawn 53 degrees apart, and the arrow did not
  // follow that skew. The paper stays isometric (the owner's sentence, MAP_FACE.northUp); you are a
  // wedge put on the paper by the paper's own projection.
  const metres = CELL_WORLD_METRES
  const [width, height] = MAP_FACE.picture
  const camera = isoPictureCamera({ min: { x: 0, z: 0 }, max: { x: SITE.width * metres, z: SITE.height * metres } }, width / height, undefined, MAP_FACE.northUp)
  // parkPicture's own toPicture, through the same camera it draws with.
  const pic: Picture = {
    canvas: { width, height } as HTMLCanvasElement,
    toPicture: (x, z) => {
      const p = new Vector3(x, 0, z).project(camera)
      return { u: (p.x + 1) / 2, v: (1 - p.y) / 2 }
    },
  }
  const at = onFace(pic, fitted(pic, map([[4, 5], [22, 19]]), metres, (MAP_FACE.pixels[0] - 2 * MAP_FACE.margin) / (MAP_FACE.pixels[1] - 2 * MAP_FACE.margin)), metres)
  const start: PlayerState = { at: { x: 300, z: 280 }, yaw: 0, pitch: 0, stance: 'walk', sprintLeft: 5, underground: null, inside: null, walkedMetres: 0, cooldown: 0 }
  /** Degrees clockwise from straight up the paper. */
  const bearing = ([dx, dy]: readonly [number, number]) => (Math.atan2(dx, -dy) * 180) / Math.PI
  /** Where `seconds` of W at `yaw` take you in the rules, as a bearing on the paper. */
  const walked = (yaw: number, seconds: number) => {
    const s = stride({ ...start, yaw }, { ...IDLE_INPUT, moveZ: 1 }, seconds)
    const to = { x: start.at.x + s.dir.x * s.metres, z: start.at.z + s.dir.z * s.metres }
    const [x0, y0] = at(start.at.x / metres, start.at.z / metres)
    const [x1, y1] = at(to.x / metres, to.z / metres)
    return bearing([x1 - x0, y1 - y0])
  }

  it('points the way a walk in the rules goes on the paper, at the four compass headings and a diagonal', () => {
    for (const yaw of [0, -Math.PI / 2, Math.PI, Math.PI / 2, -Math.PI / 4]) {
      const mark = bearing(paperHeading(at, { x: start.at.x / metres, y: start.at.z / metres }, yaw))
      const gap = Math.abs(((walked(yaw, 2) - mark + 540) % 360) - 180)
      expect(gap).toBeLessThan(0.5)
    }
  })

  it('lies along the paper\'s own drawn edges of the site at north, east, south, west and north-east', () => {
    // The site's south-west corner and its west and south edges as the paper draws them.
    const [x0, y0] = at(0, SITE.height)
    const [xn, yn] = at(0, 0)
    const [xe, ye] = at(SITE.width, SITE.height)
    const n = bearing([xn - x0, yn - y0])
    const e = bearing([xe - x0, ye - y0])
    const ne = bearing([xn - x0 + (xe - x0) * (SITE.height / SITE.width), yn - y0 + (ye - y0) * (SITE.height / SITE.width)])
    const here = { x: start.at.x / metres, y: start.at.z / metres }
    const off = (yaw: number, paper: number) => Math.abs(((bearing(paperHeading(at, here, yaw)) - paper + 540) % 360) - 180)
    for (const [yaw, paper] of [[0, n], [-Math.PI / 2, e], [Math.PI, n + 180], [Math.PI / 2, e + 180], [-Math.PI / 4, ne]] as const) expect(off(yaw, paper)).toBeLessThan(0.5)
    // The paper is the isometric diamond: north and east are not drawn at a right angle.
    expect(Math.abs(((e - n + 540) % 360) - 180)).toBeGreaterThan(20)
  })
})

describe('the map\'s arrow', () => {
  // Round fourteen (stranger J, breach-j s12: "I read it backwards for several minutes"): round nine's dot, shaft and
  // head had a blot at each end. You are one arrowhead with a notch in its back: turned end for end it is not itself.
  it('you are one arrowhead, its point ahead of where you stand, a notch in its back, readable one way only', () => {
    const [tip, right, notch, left] = youArrow(0, 0, [1, 0], 20) as [[number, number], [number, number], [number, number], [number, number]]
    expect(tip[0]).toBeGreaterThan(0)
    expect(right[0]).toBeLessThan(0)
    expect(left[0]).toBe(right[0])
    // The notch is cut into the back, toward the point, and the back is wider than any width near the point.
    expect(notch[0]).toBeGreaterThan(right[0])
    expect(notch[0]).toBeLessThan(tip[0])
    expect(Math.abs(right[1] - left[1])).toBeGreaterThan(0.5 * 20)
    // Turned half round about where you stand, the point lands where no corner was.
    const turned = youArrow(0, 0, [-1, 0], 20)
    expect(turned.some(([x, y]) => Math.hypot(x - tip[0], y - tip[1]) < 1e-9)).toBe(false)
  })
})

// Round fourteen (stranger J: "a FEED building, a number sign, a red-lamp post at each"): while you stand at a pen's
// gate the map writes that gate's number under you, so the map says which pen you are at; away from the gates, nothing.
describe('the pen you stand at on the map', () => {
  it('is named under your arrow, clear of it whichever way it points, and only while you are at its gate', () => {
    const draw = (you: { x: number; y: number }) => {
      const points: [number, number][] = []
      let strokes = 0
      const ctx = new Proxy({}, {
        get: (_, k) => (k === 'moveTo' || k === 'lineTo' ? (x: number, y: number) => points.push([x, y]) : k === 'stroke' ? () => strokes++ : () => {}),
        set: () => true,
      }) as unknown as CanvasRenderingContext2D
      const view: MapView = {
        ...map([]),
        markers: [{ kind: 'player', ...you, label: 'You' }],
        pens: [{ x: 4, y: 6, side: 4, name: '06', gate: { x: 6, y: 9.5 }, loose: false }, { x: 20, y: 2, side: 4, name: '14', gate: { x: 21, y: 4 }, loose: false }],
      }
      pens(ctx, view, 100, 200, 40, 8, 2)
      return { points, strokes }
    }
    const { points, strokes } = draw({ x: 6, y: 11 })
    const xs = points.map(([x]) => x)
    const ys = points.map(([, y]) => y)
    const h = 8 * MAP_FACE.penCells
    // Centred under you, its top below the farthest the arrow reaches (its tip, arrowTip of its length): two figures.
    expect((Math.min(...xs) + Math.max(...xs)) / 2).toBeCloseTo(100, 0)
    expect(Math.min(...ys)).toBeGreaterThan(200 + 40 * MAP_FACE.arrowTip)
    expect(Math.max(...ys) - Math.min(...ys)).toBeCloseTo(h, 0)
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(h * 0.6 * 1.25)
    expect(Math.max(...xs) - Math.min(...xs)).toBeLessThan(h * 0.6 * 2.5)
    // A paper halo, then the ink.
    expect(strokes).toBe(2)
    // Away from every gate, no pen's name.
    expect(draw({ x: 13, y: 12 }).points).toHaveLength(0)
  })
})

// The coordinator's look at candidate 9a5c0cb8: on compact's map five jobs' shapes lay on one another round the lab.
describe('jobs\' shapes step aside on the paper', () => {
  const apart = (ps: readonly (readonly [number, number])[]) => Math.min(...ps.flatMap((a, i) => ps.slice(i + 1).map((b) => Math.hypot(a[0] - b[0], a[1] - b[1]))))
  it('five in one heap end at least a shape apart, near where they were', () => {
    const heap: [number, number][] = [[100, 100], [100, 100], [102, 101], [99, 103], [101, 98]]
    const out = stepAside(heap, 20)
    expect(apart(out)).toBeGreaterThan(19)
    for (const [i, p] of out.entries()) expect(Math.hypot(p[0] - heap[i]![0], p[1] - heap[i]![1])).toBeLessThan(40)
    expect(stepAside(heap, 20)).toEqual(out)
  })
  it('leaves shapes already apart where they are', () => {
    const spread: [number, number][] = [[0, 0], [50, 0], [0, 50]]
    expect(stepAside(spread, 20)).toEqual(spread)
  })
})

// Look round seventeen (stranger K, x-027 and x-089: "the red arrowhead for me showed in two zooms of four"; at the door a
// dark-blue claw where it should be): the red fill was drawn under the man's plan, whose rings and blots covered it.
describe('you over the ink', () => {
  /** A 2D context that keeps each fill's colour and alpha in the order drawn, and does nothing else. */
  // Node has no Path2D; the kit's job shapes make one each (jobInk). The recording draws nothing.
  ;(globalThis as { Path2D?: unknown }).Path2D ??= class {}
  const recording = () => {
    const fills: { style: unknown; alpha: number }[] = []
    const strokes: { style: unknown; rect: number[] }[] = []
    const state: Record<string | symbol, unknown> = { globalAlpha: 1, fillStyle: '#000' }
    const stack: Record<string | symbol, unknown>[] = []
    const ctx = new Proxy(state, {
      get: (t, k) => {
        if (k === 'fill' || k === 'fillRect') return () => fills.push({ style: t.fillStyle, alpha: t.globalAlpha as number })
        if (k === 'strokeRect') return (...rect: number[]) => strokes.push({ style: t.strokeStyle, rect })
        if (k === 'save') return () => stack.push({ ...t })
        if (k === 'restore') return () => Object.assign(t, stack.pop())
        if (k === 'measureText') return () => ({ width: 10 })
        if (k in t) return t[k]
        return () => undefined
      },
      set: (t, k, v) => ((t[k] = v), true),
    }) as unknown as CanvasRenderingContext2D
    return { ctx, fills, strokes }
  }
  // Look round seventeen (stranger K: the map's H "read as a helipad"; what the six open learned at minute 19).
  it('draws the shelter as the corner\'s door: K sockets, filled in order, and a grey slot for each job it does not need', () => {
    const { ctx, fills } = recording()
    const jobs = { sockets: 4, jobs: [true, true, false, false, false, false].map((done) => ({ shape: 'lab' as const, done })) }
    shelterDoor(ctx, jobs, 50, 50, 40, 1)
    const slots = fills.slice(2).map((f) => f.style).filter((c) => c === SOCKETS.lit || c === SOCKETS.emptyGlow || c === SOCKETS.spare)
    expect(slots).toEqual([SOCKETS.lit, SOCKETS.lit, SOCKETS.emptyGlow, SOCKETS.emptyGlow, SOCKETS.spare, SOCKETS.spare])
  })

  // Round eighteen (round seventeen's own finding: the map's door at about 10 px sockets, "the first socket filling reads
  // only if you look for it"): a filled socket carries its job's shape, and the one filled last is ringed red.
  it('fills a socket with its job\'s shape and rings the one filled last, as the corner does', () => {
    const { ctx, fills, strokes } = recording()
    const jobs = { sockets: 4, jobs: [{ shape: 'lab' as const, done: true }, { shape: 'lab' as const, done: false }] }
    shelterDoor(ctx, jobs, 50, 50, 40, 1)
    const lit = fills.findIndex((f) => f.style === SOCKETS.lit)
    // The shape's ink right after the lit socket, before the next socket.
    expect(fills[lit + 1]?.style).not.toBe(SOCKETS.emptyGlow)
    expect(strokes.map((r) => r.style)).toEqual([SOCKETS.fresh])
    const none = recording()
    shelterDoor(none.ctx, { ...jobs, jobs: jobs.jobs.map((j) => ({ ...j, done: false })) }, 50, 50, 40, 1)
    expect(none.strokes).toEqual([])
  })

  // Look round seventeen (step 3's frame of compact after the first pull: the circle's rim cut the shelter's door in half).
  it('draws the shelter\'s door over the circle whole: at its place beside the rim, astride the rim when covered, not at all when the circle shows it', () => {
    const at = (x: number, y: number) => [x * 10, y * 10] as const
    // You at 50,50 on the face, the circle 40 px round you at three times.
    const c = { r: 40, near: 3, px0: 50, py0: 50, cx: 50, cy: 50 }
    expect(doorOverCircle({ x: 9.5, y: 5 }, at, c)).toEqual({ x: 95, y: 50 })
    const rim = doorOverCircle({ x: 7, y: 5 }, at, c)!
    expect(rim.x).toBeCloseTo(90)
    expect(rim.y).toBeCloseTo(50)
    expect(doorOverCircle({ x: 6, y: 5 }, at, c)).toBeNull()
  })

  it('draws your red arrowhead last, over the plan\'s ring and blot where you stand', () => {
    const at = (x: number, y: number) => [x * 10, y * 10] as const
    const here = { x: 5, y: 5 }
    const m: MapView = {
      ...map([]),
      route: [{ kind: 'station', x: here.x, y: here.y, via: [], shuns: [], done: false }, { kind: 'goal', x: here.x + 1, y: here.y, via: [], shuns: [], done: false }],
      markers: [{ kind: 'relay', x: here.x, y: here.y, board: 1 } as MapView['markers'][number]],
    }
    const { ctx, fills } = recording()
    const you = (part: 'under' | 'over') => {
      if (part === 'under') {
        ctx.fillStyle = MAP_FACE.red
        ctx.fill()
      }
    }
    inkLayers(ctx, m, at, 10, 1, [], null, you)
    expect(fills.length).toBeGreaterThan(1)
    expect(fills.at(-1)?.style).toBe(MAP_FACE.red)
  })
})
