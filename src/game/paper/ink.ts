/**
 * home/paper-map, 2026-12-22 (R240): what the player's own hand has put on the printed map, in blue ballpoint: a ring round
 * each place to go to, a cross through one that is done, the stations that keep rounds when asked for, and where he thinks
 * he is and faces. The owner: "I'm approximately here."; what has changed is noted by hand in blue ink.
 *
 * Every mark is ink on white; the sheet lays it over the print (held.ts `inked`): blue on any colour, a little of what is
 * printed showing through.
 */
import type { MapNightView } from '../../contract/way.ts'
import type { MapView } from '../../contract/view.ts'
import { FONT } from './fonts/faces.ts'
import { around, grown, placeWords, type Ground, type Spot, type Wish } from './labels.ts'
import { CELL_WORLD_METRES as M, SITE } from '../../core/data/scale.ts'
import { lie, onSheet, scatter, unitsOf, type Box, type Face, type Printed, type SheetShape } from './sheet.ts'

/** Ballpoint. How dark a stroke is laid is read from its red (held.ts). */
const BLUE = '#2456ff'
/** The hand he writes in. */
const WRITING = '"Dinopark Pen"'
export const PEN_FACES: readonly Face[] = [{ family: 'Dinopark Pen', url: FONT.url('Kalam-Bold') }]

type Ctx = CanvasRenderingContext2D
type Point = readonly [number, number]
type Cell = { readonly x: number; readonly y: number }
/** The ground the pen draws on, metres; its marks come in site cells. */
const GROUND = { width: SITE.width * M, height: SITE.height * M }
type Lay = ReturnType<typeof lie>
const FLAT: Lay = lie({})
type RingView = MapNightView['rings'][number] & { readonly loop?: readonly Cell[] }

export const INKED = {
  /** Seconds a ring or a cross takes to draw (PENCIL.drawSeconds). */
  drawSeconds: 0.55,
  /** The least the guess's circle is drawn, sheet units to its edge, so a sure mark is still found at arm's length. */
  leastGuess: 11,
  /** The same on a slanted sheet, where the ring lies back and is half as high as it is wide. */
  leastSlanted: 19,
  /** There a pin stands in it besides, for the ring lies flat among all that is printed: its height, and its head's half width. */
  pin: { high: 27, head: 6.2 },
  /**
   * 556 (playtest day-6, 2026-12-27: "it took me five looks to work out that the centre of the thin ring is me"): the pen set down in the middle of his ring, sheet units to its edge; paler as the ring widens, and
   * gone where he shades the whole of where he may be, for there the middle is no better than the rest of it (R174).
   */
  dot: 4.3,
  /** What is left of a ring's ink once its place is done and crossed through. */
  doneShare: 0.42,
  /** How deep the facing's band lies outside the circle. */
  band: 14,
  /** The pointer out of the band's middle: how far past it, and half its foot. */
  pointer: { long: 15, half: 7 },
  /** And on a slanted sheet, where it lies back with the ground and among more than a plan has. */
  pointerSlanted: { long: 34, half: 12 },
} as const

/** A ring's reach where the rules give none, cells. */
const REACH = 1.25

/** Points round a place, gone round `turns` times and never quite in the same line. */
function loops(cx: number, cy: number, r: number, turns: number, seed: number, lay: Lay = FLAT): Point[] {
  const next = scatter(seed)
  const start = -2.2 + next() * 0.6
  const n = Math.round(turns * 44)
  const [p1, p2] = [next() * 6, next() * 6]
  return Array.from({ length: n + 1 }, (_, i): Point => {
    const a = start + (i / 44) * Math.PI * 2
    const t = i / n
    const out = r * (1 + 0.035 * Math.sin(a * 2 + p1) + 0.02 * Math.sin(a * 3 + p2) + (t - 0.5) * 0.085)
    const [x, y] = lay(Math.cos(a) * out, Math.sin(a) * out * 0.97)
    return [cx + x, cy + y]
  })
}

/** The first `share` of a line, as the pen has got so far. */
function pen(ctx: Ctx, points: readonly Point[], width: number, share = 1): void {
  const n = Math.max(1, Math.round((points.length - 1) * Math.min(1, share)))
  ctx.strokeStyle = BLUE
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.lineWidth = width
  ctx.beginPath()
  points.slice(0, n + 1).forEach((p, i) => (i === 0 ? ctx.moveTo(...p) : ctx.lineTo(...p)))
  ctx.stroke()
}

/** A ring round a place on the second sheet, twice round; `old`: what it was round is done, and its ink with it. */
export function ring(ctx: Ctx, x: number, y: number, r: number, seed: number, old: boolean): void {
  ctx.globalAlpha = old ? INKED.doneShare : 1
  pen(ctx, loops(x, y, r, 2.4, seed), 2.6)
  ctx.globalAlpha = 1
}
/**
 * R414 (2026-12-27; far-10 at the first crossroads, three rings alike on the island's sheet: "I GROANED: the same task three more times"): what an area's own way down to its hall is, as he draws it: the
 * picture its boards have (assets/looks/brochure/ways/a-signs.ts), in a few strokes of the pen. Each a line through points of a square from -1 to 1, down the sheet; `shut` ones end where they begin.
 */
const round = (x: number, y: number, rx: number, ry: number, from = 0, to = 2 * Math.PI, n = 16): Point[] => Array.from({ length: n + 1 }, (_, i): Point => { const a = from + ((to - from) * i) / n; return [x + rx * Math.cos(a), y + ry * Math.sin(a)] })
const SKETCHES: Readonly<Record<string, readonly (readonly Point[])[]>> = {
  // A sack on its way down the chute, and what came down before it.
  feed: [
    [[-1, -0.12], [0.62, 0.62]], [[0.34, 0.86], [0.5, 0.6], [0.72, 0.52], [0.92, 0.66], [1, 0.86], [0.34, 0.86]],
    [[-0.66, -0.06], [-0.74, -0.42], [-0.5, -0.72], [-0.2, -0.72], [0.12, -0.42], [0.16, -0.02], [-0.02, 0.24], [-0.36, 0.16], [-0.66, -0.06]],
    [[-0.5, -0.74], [-0.66, -0.98], [-0.42, -0.9], [-0.22, -1], [-0.2, -0.74]], [[-0.62, -0.26], [0.1, -0.2]],
  ],
  // An egg in a nest.
  nest: [round(0, -0.24, 0.36, 0.52), round(0, -0.12, 0.98, 0.86, 0.12 * Math.PI, 0.88 * Math.PI), round(0, -0.3, 0.92, 0.72, 0.16 * Math.PI, 0.84 * Math.PI), [[-0.98, 0.06], [-0.62, 0.36]], [[0.98, 0.02], [0.6, 0.4]], [[-0.3, 0.72], [0.34, 0.6]]],
  // A net, and a wing in it.
  nets: [
    ...[-0.9, -0.3, 0.3, 0.9].flatMap((k): Point[][] => [[[k - 0.42, -0.95], [k + 0.42, 0.95]], [[k + 0.42, -0.95], [k - 0.42, 0.95]]]),
    [[-0.8, 0.42], [-0.26, -0.5], [0.12, -0.66], [0.84, -0.2], [0.5, -0.06], [0.34, 0.22], [0.12, 0.06], [-0.12, 0.36], [-0.36, 0.18], [-0.8, 0.42]], [[-0.66, 0.3], [0.1, -0.5]], [[-0.42, 0.12], [0.62, -0.18]],
  ],
  // A cabin on its steep cable, a mast on its two feet before it and the hill under it. (611, playtest day-6, 2026-12-27, of the one before, a cable all but level over a small square: "a hundred on the high land: what does it mean?")
  cable: [
    [[-1.05, -0.12], [1.05, -1.02]], [[0.3, -0.7], [0.3, -0.34]], [[0.02, -0.34], [0.58, -0.34], [0.78, -0.12], [0.7, 0.4], [-0.1, 0.4], [-0.18, -0.12], [0.02, -0.34]], [[-0.16, 0.06], [0.76, 0.06]],
    [[-0.92, 0.9], [-0.7, -0.26], [-0.46, 0.8]], [[-0.84, 0.4], [-0.56, 0.4]], [[-1.02, 0.9], [-0.3, 0.72], [0.3, 0.92], [1, 0.62]],
  ],
}
/** Whether he has a picture of that way. */
export const sketched = (way: string): boolean => way in SKETCHES
/** It, `s` from its middle to its edges; `old` as a ring's. */
export function sketch(ctx: Ctx, x: number, y: number, s: number, way: string, seed: number, old: boolean): void {
  const next = scatter(seed), by = (): number => (next() - 0.5) * 1.1
  ctx.globalAlpha = old ? INKED.doneShare : 1
  for (const l of SKETCHES[way] ?? []) pen(ctx, l.map(([a, b]): Point => [x + a * s + by(), y + b * s + by()]), way === 'nets' && l.length === 2 ? 1.2 : 2.1)
  ctx.globalAlpha = 1
}
/** A cross through one that is done. */
export function cross(ctx: Ctx, x: number, y: number, s: number, seed: number): void {
  const next = scatter(seed), by = (): number => (next() - 0.5) * 3
  pen(ctx, [[x - s + by(), y - s * 0.86 + by()], [x - s * 0.2, y - s * 0.06], [x + s + by(), y + s * 0.9 + by()]], 3)
  pen(ctx, [[x + s * 0.94 + by(), y - s + by()], [x + s * 0.1, y + s * 0.02], [x - s * 0.9 + by(), y + s * 0.94 + by()]], 3)
}
/** A line from one place to another as a hand draws it that knows the way about. */
export function line(ctx: Ctx, a: Point, b: Point, seed: number): void {
  const next = scatter(seed), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, [ux, uy] = [(b[0] - a[0]) / d, (b[1] - a[1]) / d], bow = (next() - 0.5) * 0.24 * d
  const [from, to] = [24, d - 24]
  if (to <= from) return
  const n = Math.max(2, Math.round((to - from) / 9))
  pen(ctx, Array.from({ length: n + 1 }, (_, i): Point => { const s = from + ((to - from) * i) / n, off = bow * Math.sin((Math.PI * s) / d) + (next() - 0.5) * 1.6; return [a[0] + ux * s - uy * off, a[1] + uy * s + ux * off] }), 2.4)
}

/** A loop drawn by hand round a set of pens: its corners taken wide, its line a little unsteady. */
function rounded(corners: readonly Point[], seed: number): Point[] {
  const next = scatter(seed)
  const n = corners.length
  const mid = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  const out: Point[] = []
  let [ox, oy] = [0, 0]
  corners.forEach((q, i) => {
    const [a, b] = [mid(corners[(i + n - 1) % n]!, q), mid(q, corners[(i + 1) % n]!)]
    for (let k = 0; k < 12; k++) {
      const t = k / 12
      // A quadratic through the sides' middles keeps the corner; pulled out to it, the loop still clears what it goes round.
      const w = [(1 - t) ** 2, 2 * t * (1 - t) * 2.2, t * t]
      const sum = w[0]! + w[1]! + w[2]!
      ox = ox * 0.9 + (next() - 0.5) * 0.7
      oy = oy * 0.9 + (next() - 0.5) * 0.7
      out.push([(a[0] * w[0]! + q[0] * w[1]! + b[0] * w[2]!) / sum + ox, (a[1] * w[0]! + q[1] * w[1]! + b[1] * w[2]!) / sum + oy])
    }
  })
  return out
}

const within = (ring: readonly Point[], [x, y]: Point): boolean => ring.reduce((hit, [ax, ay], i) => {
  const [bx, by] = ring[(i + ring.length - 1) % ring.length]!
  return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !hit : hit
}, false)

/**
 * Where the name by a loop may stand: along its line, best just inside it. 2026-12-23: where two loops cross, one player's two "Keepers' room" stood one
 * under the other and neither was plainly whose; so it costs a name to stand in another's loop or by its line.
 */
export function byLoop(ring: readonly Point[], others: readonly (readonly Point[])[], [x, y]: Point, w: number, h: number): Spot[] {
  const spots: Spot[] = []
  for (let k = 0; k < ring.length; k += 3) {
    const [px, py] = ring[k]!
    const away = Math.atan2(py - y, px - x)
    for (const side of [1, -1]) {
      const middle: Point = [px + Math.cos(away) * side * (w / 2 + 3), py + Math.sin(away) * side * (h / 2 + 4)]
      const near = Math.min(Infinity, ...others.flatMap((o) => o.map(([ox, oy]) => Math.hypot(Math.max(0, Math.abs(ox - middle[0]) - w / 2), Math.max(0, Math.abs(oy - middle[1]) - h / 2)))))
      const cost = (within(ring, middle) ? 0 : 8) + others.filter((o) => within(o, middle)).length * 30 + Math.max(0, 16 - near) * 2
      spots.push({ x: middle[0] - w / 2, y: middle[1] - h / 2, cost })
    }
  }
  return spots
}
/** Names by loops stand at least so far from each other, sheet units. */
export const NAMES_APART = 24

const drawn = (since: number): number => (since >= INKED.drawSeconds ? 1 : Math.max(0, since / INKED.drawSeconds))

/** What the marks' picture hangs on: drawn again only when this changes. */
export function marksKey(night: MapNightView): string {
  return JSON.stringify([night.rings.map((r) => [r.kind, r.x, r.y, r.crossed, drawn(r.since).toFixed(2)]), night.points])
}

/** Every lasting mark, on a white ground the sheet's size; `ctx`'s unit is the sheet's. Gives back where he has written names. */
export function drawMarks(ctx: Ctx, shape: SheetShape, printed: Printed, night: MapNightView): readonly Box[] {
  const cell = unitsOf(shape, GROUND) * M, on = onSheet(shape, GROUND), lay = lie(shape)
  const at = (p: Cell): Point => on({ x: p.x * M, z: p.y * M })
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, shape.width, shape.height)
  const rings = night.rings as readonly RingView[]
  const reach = (r: RingView): number => (r.radius ?? REACH) * cell
  rings.forEach((r, i) => {
    const [x, y] = at(r)
    const share = r.crossed ? 1 : drawn(r.since)
    // What is done is old ink: where he stands and faces, drawn over it at the box he has just pulled, is what is to be read.
    ctx.globalAlpha = r.crossed ? 1 - (1 - INKED.doneShare) * drawn(r.since) : 1
    if (r.loop !== undefined) {
      const ring = rounded(r.loop.map(at), 5 + i)
      pen(ctx, [...ring, ...ring.slice(0, 9)], 2.8, share)
    } else {
      pen(ctx, loops(x, y, reach(r), 2.7, 11 + i * 7, lay), 2, share)
    }
    if (r.crossed) {
      const c = drawn(r.since)
      const s = Math.min(reach(r) * 0.78, 30)
      pen(ctx, [[x - s, y - s * 0.86], [x - s * 0.2, y - s * 0.06], [x + s, y + s * 0.9]], 2.6, c * 2)
      if (c > 0.5) pen(ctx, [[x + s * 0.94, y - s], [x + s * 0.1, y + s * 0.02], [x - s * 0.9, y + s * 0.94]], 2.6, c * 2 - 1)
    }
  })
  ctx.globalAlpha = 1
  // The names he writes beside the rings whose place the park never printed (a sensor's), each clear of every word.
  const size = 16
  const written = rings.filter((r) => r.name !== undefined && !printed.words.some((w) => w.text.toLowerCase() === r.name!.toLowerCase()))
  ctx.font = `${size}px ${WRITING}, "Comic Sans MS", cursive`
  const ground: Ground[] = [
    ...printed.words.map((w) => ({ box: grown(w.box, 1.5), cost: Infinity })),
    ...printed.things.map((t) => ({ box: t.box, cost: t.what === 'animal' ? Infinity : 0.25 })),
    ...(printed.busy ?? []).map((box) => ({ box, cost: 0.06 })),
  ]
  const wishes = written.map((r, i): Wish => {
    const [x, y] = at(r)
    const [w, h] = [ctx.measureText(r.name!).width + 2, size * 0.9]
    const spots = []
    if (r.loop !== undefined) {
      const line = (q: RingView): Point[] => rounded(q.loop!.map(at), 5 + rings.indexOf(q))
      return { id: String(i), w, h, spots: byLoop(line(r), rings.filter((q) => q !== r && q.loop !== undefined).map(line), [x, y], w, h) }
    }
    // Round the ring, just off its line, a word's middle at each of 24 ways out.
    for (const out of [3, 9, 16, 25])
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * Math.PI * 2
        const [dx, dy] = [Math.cos(a), Math.sin(a)]
        const off = reach(r) * (shape.slant === undefined ? 1 : Math.hypot(dx, dy / 2)) + out + Math.abs(dx) * (w / 2) + Math.abs(dy) * (h / 2)
        spots.push({ x: x + dx * off - w / 2, y: y + dy * off - h / 2, cost: out + (dx < 0 ? 1.5 : 0) + Math.abs(dy) })
      }
    return { id: String(i), w, h, spots }
  })
  const field = grown(shape.map, -4)
  const places = placeWords(wishes, ground, field, written.some((r) => r.loop !== undefined) ? NAMES_APART : 3)
  written.forEach((r, i) => {
    if (drawn(r.since) < 1 && !r.crossed) return
    const box = places.get(String(i))!.box
    ctx.save()
    ctx.translate(box.x, box.y + box.h * 0.86)
    ctx.rotate(-0.035)
    ctx.fillStyle = BLUE
    ctx.fillText(r.name!, 0, 0)
    ctx.restore()
  })
  // The stations that keep rounds, each noted in the first clear place beside its picture.
  const kept = night.points ?? []
  const [w, h] = [17, 15]
  const noted = placeWords(
    kept.map((p, i): Wish => {
      const [x, y] = at(p)
      const picture = printed.things.filter((t) => t.what === 'building').find((t) => x > t.box.x && x < t.box.x + t.box.w && y > t.box.y - 3 && y < t.box.y + t.box.h + 3)?.box ?? { x: x - 10, y: y - 10, w: 20, h: 20 }
      return { id: String(i), w, h, spots: around(picture, w, h, 1.6, { rings: 5, step: 2.5, order: 'right' }) }
    }),
    [...printed.words.map((q) => ({ box: q.box, cost: Infinity })), ...printed.things.map((t) => ({ box: t.box, cost: Infinity })), ...written.map((_, i) => ({ box: places.get(String(i))!.box, cost: Infinity }))],
    field,
    2,
  )
  kept.forEach((p, i) => {
    const box = noted.get(String(i))!.box
    rounds(ctx, box.x + 0.5, box.y + box.h, p.emptied)
  })
  return [...places.values()].map((p) => p.box)
}

/** A station that keeps rounds, as he notes it: three of them stood in a row, their feet on `foot`; struck through once he has emptied it. */
function rounds(ctx: Ctx, left: number, foot: number, emptied: boolean): void {
  for (let i = 0; i < 3; i++) {
    const l = left + i * 5.6
    pen(ctx, [[l, foot], [l, foot - 9], [l + 0.7, foot - 12], [l + 2, foot - 13.6], [l + 3.3, foot - 12], [l + 4, foot - 9], [l + 4, foot], [l, foot]], 1.3)
    pen(ctx, [[l, foot - 8.4], [l + 4, foot - 8.4]], 1)
  }
  if (emptied) pen(ctx, [[left - 3, foot + 1], [left + 8, foot - 7], [left + 19, foot - 15]], 2.2)
}

/** Where he thinks he is and faces, sheet units: the circle's middle and reach, the fan's middle (the sheet's own angle, north up) and half angle. */
export interface Guess {
  readonly x: number
  readonly y: number
  readonly r: number
  readonly facing: number
  readonly half: number
  /** How the ground lies on the sheet it is drawn on; absent: in plan. */
  readonly lay?: Lay
  /** What he writes by it (R386: he is where the print has no word for). */
  readonly says?: string
}

export function guessOf(shape: SheetShape, map: MapView): Guess | null {
  const night = map.way
  if (!night || !map.circle) return null
  const cell = unitsOf(shape, GROUND) * M
  // Its middle stays on what is printed: he is in the park, and drawn half off the sheet it told him nothing (playtest two-4, 817).
  const onto = (v: number, long: number): number => Math.min(long, Math.max(0, v)) * M
  const [x, y] = onSheet(shape, GROUND)({ x: onto(night.fan.x, SITE.width), z: onto(night.fan.y, SITE.height) })
  return {
    x, y, ...(shape.slant === undefined ? {} : { lay: lie(shape) }),
    r: Math.max(shape.slant === undefined ? INKED.leastGuess : INKED.leastSlanted, map.circle.radius * cell),
    // A yaw of 0 faces north, up the sheet, and grows to the left; the sheet's angles grow to the right from east.
    facing: -Math.PI / 2 - night.fan.yaw,
    half: night.fan.halfAngle,
  }
}

const pointerOf = (g: Guess): { readonly long: number; readonly half: number } => (g.lay === undefined ? INKED.pointer : INKED.pointerSlanted)
/** Sheet units from the guess's middle to the edge of its picture. */
export const guessReach = (g: Guess): number => Math.max(g.r + INKED.band + pointerOf(g).long + 9, g.lay === undefined ? 0 : INKED.pin.high + 2 * INKED.pin.head + 3, g.says === undefined ? 0 : SAYS.halfWide)
/** What he writes by the guess: how large, how far off the ring its middle stands, and half the length of the longest of it, sheet units. */
const SAYS = { size: 17, off: 13, halfWide: 66 } as const

/** The guess on a white square `size` pixels, its middle at the square's. */
export function drawGuess(ctx: Ctx, size: number, g: Guess): void {
  const s = size / (2 * guessReach(g))
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, size, size)
  ctx.setTransform(s, 0, 0, s, size / 2, size / 2)
  const [r, from, to] = [g.r, g.facing - g.half, g.facing + g.half], lay = g.lay ?? FLAT
  /** Round the middle on the ground, from one way out to another. */
  const arc = (out: number, a: number, b: number): Point[] => Array.from({ length: 49 }, (_, i): Point => { const t = a + ((b - a) * i) / 48; return lay(Math.cos(t) * out, Math.sin(t) * out) })
  const round = (points: readonly Point[]): void => { ctx.beginPath(); for (const [i, p] of points.entries()) i === 0 ? ctx.moveTo(...p) : ctx.lineTo(...p); ctx.closePath() }
  // The circle: washed over with the side of the pen in strokes one way, inside an edge gone round twice.
  ctx.save()
  round(arc(r, 0, Math.PI * 2))
  ctx.clip()
  // Sure of himself he leaves the place he stands on to be read; lost, he shades the whole of where he may be.
  const lost = Math.min(1, r / 40)
  ctx.fillStyle = `rgba(70,120,255,${(0.1 + 0.15 * lost).toFixed(2)})`
  ctx.fillRect(-r, -r, 2 * r, 2 * r)
  ctx.strokeStyle = `rgba(36,86,255,${(0.28 + 0.34 * lost).toFixed(2)})`
  ctx.lineWidth = 0.9
  ctx.beginPath()
  const gap = Math.max(3.4, r / 9)
  for (let d = -2 * r; d < 2 * r; d += gap) {
    ctx.moveTo(d - r, r)
    ctx.lineTo(d + r, -r)
  }
  ctx.stroke()
  ctx.restore()
  pen(ctx, loops(0, 0, r, 2.1, 5, lay), g.lay === undefined ? 2 : 2.4)
  if (lost < 1) {
    // Clear of the shading, so that at arm's length it is a dot and no darker patch.
    const sure = Math.min(1, 2 * (1 - lost))
    for (const [ink, out] of [[`rgba(255,255,255,${sure.toFixed(2)})`, INKED.dot + 2], [`rgba(24,62,230,${(0.95 * sure).toFixed(2)})`, INKED.dot]] as const) {
      ctx.fillStyle = ink
      ctx.beginPath()
      ctx.arc(0, 0, out, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  if (lost < 1 && g.lay !== undefined) {
    // It leans out of the way he looks, where that goes up the sheet.
    const { high, head } = INKED.pin, [ax, ay] = lay(Math.cos(g.facing), Math.sin(g.facing)), lean = ay < -0.7 * Math.abs(ax) ? (ax > 0 ? -0.85 : 0.85) : 0, [tx, ty] = [Math.sin(lean) * high, -Math.cos(lean) * high]
    ctx.globalAlpha = Math.min(1, 2 * (1 - lost))
    pen(ctx, [[0.4, -1], [tx * 0.45 - 0.7, ty * 0.45], [tx, ty]], 2.6)
    ctx.fillStyle = 'rgba(24,62,230,.96)'
    round(Array.from({ length: 20 }, (_, i): Point => [tx * 1.2 + Math.cos((i / 20) * Math.PI * 2) * head, ty * 1.2 + Math.sin((i / 20) * Math.PI * 2) * head * 1.06]))
    ctx.fill()
    ctx.globalAlpha = 1
  }
  // The way he faces: a band just off the circle, across all the ways it may be, and out of its middle a pointer as long again. The band alone was a
  // piece of a ring, and which way it looked "hard to read" (playtest two-2).
  const [near, far] = [r + 4, r + 4 + INKED.band]
  const wide = Math.max(from + 0.24, to)
  round([...arc(near, from, wide), ...arc(far, wide, from)])
  ctx.fillStyle = 'rgba(36,86,255,.42)'
  ctx.fill()
  const point = (out: number, aside: number): Point => lay(Math.cos(g.facing) * out - Math.sin(g.facing) * aside, Math.sin(g.facing) * out + Math.cos(g.facing) * aside)
  const { long, half } = pointerOf(g)
  round([point(near - 1, -half), point(far + long, 0), point(near - 1, half)])
  ctx.fillStyle = 'rgba(24,62,230,.95)'
  ctx.fill()
  pen(ctx, [...arc(near, from, wide), ...arc(far, wide, from), lay(Math.cos(from) * near, Math.sin(from) * near)], 1.5)
  if (g.says === undefined) return
  // Under the ring, or over it where he looks down the sheet.
  ctx.save()
  ctx.rotate(-0.035)
  ctx.font = `${SAYS.size}px ${WRITING}, "Comic Sans MS", cursive`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = BLUE
  ctx.fillText(g.says, 0, (Math.sin(g.facing) > 0.2 ? -1 : 1) * (r + SAYS.off))
  ctx.restore()
}

/** The lesson's few words by the guess on the first raise (LESSON.margin), where they cover least of what is printed. */
export function drawLesson(ctx: Ctx, shape: SheetShape, printed: Printed, g: Guess, words: { readonly circle: string; readonly fan: string }): void {
  const size = 15
  ctx.font = `${size}px ${WRITING}, "Comic Sans MS", cursive`
  const ground: Ground[] = [...printed.words.map((w) => ({ box: grown(w.box, 1), cost: 6 })), ...printed.things.map((t) => ({ box: t.box, cost: 0.5 })), ...(printed.busy ?? []).map((box) => ({ box, cost: 0.12 })), { box: { x: g.x - g.r - 4, y: g.y - g.r - 4, w: 2 * g.r + 8, h: 2 * g.r + 8 }, cost: Infinity }]
  const reach = g.r + INKED.band + pointerOf(g).long + 5
  const wish = (id: string, text: string, toward: number, from: number): Wish => {
    const [w, h] = [ctx.measureText(text).width + 2, size]
    const spots = []
    for (const out of [0, 7, 15, 25, 36])
      for (let k = -8; k <= 8; k++) {
        const a = toward + k * 0.2
        const [dx, dy] = [Math.cos(a), Math.sin(a)]
        const off = from + out + Math.abs(dx) * (w / 2) + Math.abs(dy) * (h / 2)
        spots.push({ x: g.x + dx * off - w / 2, y: g.y + dy * off - h / 2, cost: out * 0.5 + Math.abs(k) })
      }
    return { id, w, h, spots }
  }
  const [ahead, down] = (g.lay ?? FLAT)(Math.cos(g.facing), Math.sin(g.facing)), toward = Math.atan2(down, ahead)
  const placed = placeWords([wish('fan', words.fan, toward, reach), wish('circle', words.circle, toward + Math.PI, g.r + 5)], ground, shape.map, 2)
  for (const [id, text] of [['circle', words.circle], ['fan', words.fan]] as const) {
    const box: Box = placed.get(id)!.box
    ctx.fillStyle = BLUE
    ctx.fillText(text, box.x, box.y + box.h * 0.84)
  }
}
