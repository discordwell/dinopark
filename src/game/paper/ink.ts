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
import { FONT } from '../fonts/faces.ts'
import { around, grown, overlap, placeWords, type Ground, type Wish } from './labels.ts'
import { CELL_WORLD_METRES as M, SITE } from '../../core/data/scale.ts'
import { lie, onSheet, scatter, type Box, type Face, type Printed, type SheetShape } from './sheet.ts'

/** Ballpoint. How dark a stroke is laid is read from its red (held.ts). */
const BLUE = '#2456ff'
/** The hand he writes in. */
const WRITING = '"Dinopark Pen"'
export const PEN_FACES: readonly Face[] = [{ family: 'Dinopark Pen', url: FONT.url('Kalam-Bold') }]

type Ctx = CanvasRenderingContext2D
type Point = readonly [number, number]
type Cell = { readonly x: number; readonly y: number }
type RingView = MapNightView['rings'][number]
export const INKED = {
  /** Seconds a ring or a cross takes to draw (PENCIL.drawSeconds). */
  drawSeconds: 0.55,
  /** The least the guess's circle is drawn, sheet units to its edge, so a sure mark is still found at arm's length. */
  leastGuess: 19,
  /**
   * 2027-01-01: himself he marks with the lead pencil and the aims stay blue pen (his own ring, washed over and hatched in the aims' blue, was taken for the room he looked for, an animal, a place already
   * searched, by four players of four): a loose ring with nothing in it, for while it is wide its middle is no better than the rest of it (R174), and just off its rim, to the side he faces, an arrowhead. As the ring closes on him the
   * arrowhead comes in to its middle. So long and, to either side, so wide it is, sheet units, its tail cut in so far; so much of that once the ring has closed, which it does from so many units past its smallest on.
   * Never a cross: on his sheets that is what is done, or gone, and four of four read the one that stood here that day as "the road is crossed out".
   */
  arrow: { long: 44, half: 19, notch: 12, closed: 0.56, from: 9 },
  /** What is left of a ring's ink once its place is done and crossed through. */
  doneShare: 0.42,
  /** How deep the facing's band lies outside the circle. */
  band: 14,
  /** Half the width of his mark at a round door, and of the one where the way down to a hall is. */
  door: 5.4,
  stair: 11,
  /** Half his cross over a path that is gone. */
  gone: 8.5,
} as const

/** A ring's reach where the rules give none, cells. */
const REACH = 1.25

/** Points round a place on the ground, gone round `turns` times and never quite in the same line; `lay`: `upright` for a mark that faces him. */
const upright = (x: number, y: number): Point => [x, y]
function loops(cx: number, cy: number, r: number, turns: number, seed: number, lay: (x: number, y: number) => Point = lie): Point[] {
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
/** A line of the lead pencil he marks himself with: grey where the pen is blue, and rough at its edge, where the paper's grain shows through it. */
function lead(ctx: Ctx, points: readonly Point[], width: number, dark: number): void {
  for (const [w, k] of [[width, 0.62], [width * 0.55, 1]] as const) {
    ctx.strokeStyle = `rgba(38,40,44,${(dark * k).toFixed(2)})`
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    ctx.lineWidth = w
    ctx.beginPath()
    points.forEach((p, i) => (i === 0 ? ctx.moveTo(...p) : ctx.lineTo(...p)))
    ctx.stroke()
  }
}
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
  pen(ctx, loops(x, y, r, 2.4, seed, upright), 2.6)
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
/** Along a fence that is down: to and fro over it in teeth, no two alike, and a little past its ends. */
export function jagged(ctx: Ctx, a: Point, b: Point, seed: number, share = 1): void {
  const next = scatter(seed), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, [ux, uy] = [(b[0] - a[0]) / d, (b[1] - a[1]) / d], n = Math.max(4, Math.round(d / 7))
  pen(ctx, Array.from({ length: n + 1 }, (_, i): Point => { const o = (i % 2 === 0 ? 1 : -1) * (3.4 + 2.6 * next()), s = -2 + ((d + 4) * i) / n + (next() - 0.5) * 3; return [a[0] + ux * s - uy * o, a[1] + uy * s + ux * o] }), 2.5, share)
}
/** R445: over a road that is there no more, to and fro across it and back over that, as one strikes out what is wrong. */
export function scribble(ctx: Ctx, a: Point, b: Point, wide: number, seed: number): void {
  const next = scatter(seed), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, [ux, uy] = [(b[0] - a[0]) / d, (b[1] - a[1]) / d]
  for (const [every, lean] of [[4.2, 2.4], [6.4, -3]] as const) {
    const n = Math.max(3, Math.round(d / every))
    pen(ctx, Array.from({ length: n + 1 }, (_, i): Point => { const hand = i % 2 === 0 ? 1 : -1, s = (d * i) / n + hand * lean + (next() - 0.5) * 2, o = hand * wide * (0.78 + 0.4 * next()); return [a[0] + ux * s - uy * o, a[1] + uy * s + ux * o] }), 2.3)
  }
}
/** The way he has come, along its corners, as a hand draws it that knows the way about: from a little off its first place to a little off its last. */
export function trail(ctx: Ctx, way: readonly Point[], seed: number): void {
  const next = scatter(seed), out: Point[] = [], ends = 23, long = way.reduce((n, p, i) => (i === 0 ? 0 : n + Math.hypot(p[0] - way[i - 1]![0], p[1] - way[i - 1]![1])), 0)
  let gone = 0
  for (let k = 1; k < way.length; k++) {
    const [[x0, y0], [x1, y1]] = [way[k - 1]!, way[k]!], d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(d / 9))
    for (let i = k === 1 ? 0 : 1; i <= n; i++) { const s = (d * i) / n; if (gone + s >= ends && gone + s <= long - ends) out.push([x0 + ((x1 - x0) * i) / n + (next() - 0.5) * 1.8, y0 + ((y1 - y0) * i) / n + (next() - 0.5) * 1.8]) }
    gone += d
  }
  if (out.length > 1) pen(ctx, out, 2.4)
}

/** A door of his keepers' as he notes it: the paw that is on it. */
function paw(ctx: Ctx, x: number, y: number, r: number, seed: number, share: number, width: number): void {
  pen(ctx, loops(x, y + r * 0.34, r * 0.54, 1.6, seed, upright), width, share)
  if (share > 0.6) for (const [k, [u, v]] of ([[-0.8, -0.2], [-0.3, -0.72], [0.3, -0.72], [0.8, -0.2]] as const).entries()) pen(ctx, loops(x + u * r, y + v * r, r * 0.2, 1.2, seed + k, upright), width * 0.9)
}

const drawn = (since: number): number => (since >= INKED.drawSeconds ? 1 : Math.max(0, since / INKED.drawSeconds))

/** A mark on the sheet as an oval: its middle, and how far it reaches across and down. */
export interface Oval { readonly x: number; readonly y: number; readonly rx: number; readonly ry: number }
/**
 * The line from words of his to what they name, from their edge to the mark's: null where they stand no farther from it than they are high, with the edge of nothing of `his` between, and are plainly its own (2027-01-01: a
 * player walked to the building beside which "Keepers' room" stood, and not to its mark). As the brochure ties a plate to its place (areaSheet.ts `tie`).
 */
export function tieOf(words: Box, of: Oval, his: readonly Box[] = []): readonly [from: Point, to: Point] | null {
  const near = (v: number, a: number, long: number): number => Math.max(a, Math.min(a + long, v)), from: Point = [near(of.x, words.x - 2, words.w + 4), near(of.y, words.y, words.h + 1)]
  const d = Math.hypot(of.x - from[0], of.y - from[1]) || 1, [ux, uy] = [(of.x - from[0]) / d, (of.y - from[1]) / d], rim = 1 / Math.hypot(ux / of.rx, uy / of.ry)
  const into = his.some((b) => of.x > b.x && of.x < b.x + b.w && of.y > b.y && of.y < b.y + b.h)
  return d - rim <= (into ? 2 : words.h) ? null : [from, [of.x - ux * rim, of.y - uy * rim]]
}
function tied(ctx: Ctx, words: Box, of: Oval, seed: number, his: readonly Box[] = []): void {
  const line = tieOf(words, of, his)
  if (line === null) return
  const [[x0, y0], [x1, y1]] = line, by = (scatter(seed)() - 0.5) * 5, d = Math.hypot(x1 - x0, y1 - y0) || 1
  pen(ctx, [[x0, y0], [(x0 + x1) / 2 - ((y1 - y0) / d) * by, (y0 + y1) / 2 + ((x1 - x0) / d) * by], [x1, y1]], 1.7)
}

/** What the marks' picture hangs on: drawn again only when this changes. */
export function marksKey(night: MapNightView): string {
  return JSON.stringify([night.rings.map((r) => [r.kind, r.x, r.y, r.crossed, drawn(r.since).toFixed(2), r.hall?.spent]), night.points, night.sighted, night.struck?.map((s) => [s.a, s.b, drawn(s.since).toFixed(2)])])
}

/** Every lasting mark, on a white ground the sheet's size; `ctx`'s unit is the sheet's. `keepOff`: where he is, which none of his words lies under. Gives back where he has written. */
/** The names he writes: how large, sheet units. */
const NAMES = { size: 16 } as const
/** Where his crosses over what an animal has done stand on the sheet. */
export const crossesOf = (shape: SheetShape, night: Pick<MapNightView, 'struck'>): readonly Point[] =>
  (night.struck ?? []).filter((s) => s.what !== 'pen').map((s) => onSheet(shape)({ x: ((s.a.x + s.b.x) / 2) * M, z: ((s.a.y + s.b.y) / 2) * M }))

export function drawMarks(ctx: Ctx, shape: SheetShape, printed: Printed, night: MapNightView, keepOff: readonly Box[] = []): readonly Box[] {
  const cell = shape.k * M, on = onSheet(shape), at = (p: Cell): Point => on({ x: p.x * M, z: p.y * M })
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, shape.width, shape.height)
  const { rings } = night, reach = (r: RingView): number => (r.radius ?? REACH) * cell
  const own: Box[] = []
  const mark = (x: number, y: number, r: number): void => void own.push({ x: x - r, y: y - r, w: 2 * r, h: 2 * r })
  rings.forEach((r, i) => {
    const [x, y] = at(r), share = r.crossed ? 1 : drawn(r.since), c = r.crossed ? drawn(r.since) : 0
    // What is done is old ink: where he stands and faces, drawn over it at the box he has just pulled, is what is to be read.
    ctx.globalAlpha = 1 - (1 - INKED.doneShare) * c
    if (r.hall !== undefined) {
      for (const [k, h] of r.hall.hatches.entries()) { const [hx, hy] = at(h); paw(ctx, hx, hy, INKED.door, 31 + 7 * i + k, share, 1.5); mark(hx, hy, INKED.door + 1) }
      const big = INKED.stair
      // A way down that is used up: his old mark at it, struck through.
      if (r.hall.spent !== undefined) {
        const [sx, sy] = at(r.hall.spent)
        ctx.globalAlpha = INKED.doneShare
        pen(ctx, loops(sx, sy, big + 2.5, 1.7, 11 + i * 7, upright), 2)
        sketch(ctx, sx, sy, big * 0.66, r.hall.spent.way, 5 + i, true)
        ctx.globalAlpha = 1
        cross(ctx, sx, sy, big + 4, 91 + i)
        mark(sx, sy, big + 4)
        ctx.globalAlpha = 1 - (1 - INKED.doneShare) * c
      }
      if (r.hall.spent !== undefined && r.hall.way !== undefined) return
      if (r.hall.way === undefined) paw(ctx, x, y, big, 11 + i * 7, share, 2.2)
      else { pen(ctx, loops(x, y, big + 2.5, 1.7, 11 + i * 7, upright), 2, share); if (share === 1) sketch(ctx, x, y, big * 0.66, r.hall.way, 5 + i, r.crossed) }
      mark(x, y, big + 3)
    } else { pen(ctx, loops(x, y, reach(r), 2.7, 11 + i * 7), 2, share); own.push({ x: x - reach(r), y: y - reach(r) / 2, w: 2 * reach(r), h: reach(r) }) }
    ctx.globalAlpha = 1
    if (c === 0) return
    const s = r.hall === undefined ? Math.min(reach(r) * 0.6, 30) : INKED.stair + 3
    pen(ctx, [[x - s, y - s * 0.86], [x - s * 0.2, y - s * 0.06], [x + s, y + s * 0.9]], 2.6, c * 2)
    if (c > 0.5) pen(ctx, [[x + s * 0.94, y - s], [x + s * 0.1, y + s * 0.02], [x - s * 0.9, y + s * 0.94]], 2.6, c * 2 - 1)
  })
  // R445: what an animal has done, struck out: a cross on a path, a jagged line along a fence, and through the name of whoever lived behind it.
  for (const [i, [x, y]] of crossesOf(shape, night).entries()) { cross(ctx, x, y, INKED.gone, 61 + i); mark(x, y, INKED.gone) }
  for (const [i, s] of (night.struck ?? []).entries()) {
    const share = drawn(s.since)
    if (s.what === 'pen') jagged(ctx, at(s.a), at(s.b), 71 + i, share)
    const word = s.name === undefined ? undefined : printed.words.find((w) => w.text.toLowerCase() === s.name!.toLowerCase())?.box
    if (word !== undefined && share === 1) for (const [k, lean] of [[0.42, 1.6], [0.62, -1.4]] as const) pen(ctx, [[word.x - 3, word.y + word.h * k + lean], [word.x + word.w * 0.5, word.y + word.h * k - lean * 0.4], [word.x + word.w + 3, word.y + word.h * k - lean]], 2.1)
  }
  // The names he writes beside the marks whose place the park never printed (a keepers' room), each clear of every word and of where he is.
  const { size } = NAMES
  const written = rings.filter((r) => r.name !== undefined && !printed.words.some((w) => w.text.toLowerCase() === r.name!.toLowerCase()))
  ctx.font = `${size}px ${WRITING}, "Comic Sans MS", cursive`
  const ground: Ground[] = [
    ...printed.words.map((w) => ({ box: grown(w.box, 1.5), cost: Infinity })), ...keepOff.map((box) => ({ box, cost: Infinity })), ...own.map((box) => ({ box, cost: 3 })),
    ...printed.things.map((t) => ({ box: t.box, cost: 0.05 })), ...(printed.busy ?? []).map((box) => ({ box, cost: 0.03 })),
  ]
  const wishes = written.map((r, i): Wish => {
    const [x, y] = at(r), [w, h] = [ctx.measureText(r.name!).width + 2, size * 0.9], off = r.hall === undefined ? reach(r) * 0.75 : INKED.stair + 2
    return { id: String(i), w, h, spots: around({ x: x - off, y: y - off, w: 2 * off, h: 2 * off }, w, h, 3, { rings: 14, step: 5, order: 'right' }) }
  })
  const field: Box = { x: 8, y: 8, w: shape.width - 16, h: shape.height - 16 }, places = placeWords(wishes, ground, field, 3)
  written.forEach((r, i) => {
    if (drawn(r.since) < 1 && !r.crossed) return
    const box = places.get(String(i))!.box, [x, y] = at(r), [rx, ry] = r.hall === undefined ? [reach(r), reach(r) / 2] : [INKED.stair + 4, INKED.stair + 4]
    ctx.save()
    ctx.translate(box.x, box.y + box.h * 0.86)
    ctx.rotate(-0.035)
    ctx.fillStyle = BLUE
    ctx.fillText(r.name!, 0, 0)
    ctx.restore()
    tied(ctx, box, { x, y, rx, ry }, 47 + i, keepOff)
  })
  // R438: where they walked as he saw them from the head of his coaster: three claws, the large one's larger.
  for (const s of night.sighted?.hunters ?? []) {
    const [x, y] = at(s), long = s.large ? 11 : 7
    for (const k of [-1, 0, 1]) pen(ctx, [[x + k * long * 0.42 + long * 0.22, y - long], [x + k * long * 0.42 - long * 0.04, y - long * 0.1], [x + k * long * 0.42 - long * 0.32, y + long * 0.8]], s.large ? 2.3 : 1.7)
  }
  // The stations that keep rounds, each noted in the first clear place beside its picture; and what he saw on the others' roofs from up there: rounds, a dressing, or that there is nothing in it any more.
  const kept = [...(night.points ?? []).map((p) => ({ x: p.x, y: p.y, emptied: p.emptied, aid: false })), ...(night.sighted?.huts ?? []).flatMap((s) => (s.rounds ? [{ x: s.x, y: s.y, emptied: false, aid: false }] : []).concat(s.aid ? [{ x: s.x, y: s.y, emptied: false, aid: true }] : [], !s.rounds && !s.aid && night.points === null ? [{ x: s.x, y: s.y, emptied: true, aid: false }] : []))]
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
    if (p.aid) dressing(ctx, box.x + box.w / 2, box.y + box.h / 2)
    else rounds(ctx, box.x + 0.5, box.y + box.h, p.emptied)
  })
  return [...places.values()].map((p) => p.box)
}

/** R438: a hut with a dressing in its box: the roll he takes out of it, and its loose end. (Till 2027-01-01 the cross that is on its roof, in outline: of the signs on his sheets a cross is what is done, or gone.) */
function dressing(ctx: Ctx, x: number, y: number): void {
  const turns: Point[] = Array.from({ length: 41 }, (_, i): Point => { const a = (i / 40) * 2.6 * 2 * Math.PI + 0.5 * Math.PI, r = 1 + (i / 40) * 4.4; return [x - 1.6 + Math.cos(a) * r, y - 0.8 + Math.sin(a) * r] })
  pen(ctx, turns, 1.3)
  pen(ctx, [turns.at(-1)!, [x - 1.6, y + 4.8], [x + 4.4, y + 4.7], [x + 7.6, y + 5.6]], 1.3)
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
  /** What he writes by it (R386: he is where the print has no word for). */
  readonly says?: string
  /** His crosses near by, from its middle, sheet units: he looks at a thing as he strikes it out, so its cross lay under his own pointer. Ring and pointer leave each its place. Absent: none. */
  readonly spares?: readonly Point[]
}

export function guessOf(shape: SheetShape, map: MapView): Guess | null {
  const night = map.way
  if (!night || !map.circle) return null
  // Its middle stays on what is printed: he is in the park, and drawn half off the sheet it told him nothing (playtest two-4, 817).
  const onto = (v: number, long: number): number => Math.min(long, Math.max(0, v)) * M
  const [onX, onZ] = [onto(night.fan.x, SITE.width), onto(night.fan.y, SITE.height)], [x, y] = onSheet(shape)({ x: onX, z: onZ })
  return {
    x, y,
    // Past the gate he is off what is printed: as wide then as holds him still.
    r: Math.max(INKED.leastGuess, (map.circle.radius + Math.hypot(night.fan.x - onX / M, night.fan.y - onZ / M)) * M * shape.k),
    // A yaw of 0 faces north and grows to the left; the angles on the ground here grow to the right from east.
    facing: -Math.PI / 2 - night.fan.yaw,
    half: night.fan.halfAngle,
  }
}

/** How far the ring has closed on him: 0 while it is wide, 1 as small as it gets. */
const closed = (g: Pick<Guess, 'r'>): number => Math.min(1, Math.max(0, 1 - (g.r - INKED.leastGuess) / INKED.arrow.from))
/** How lost he is: 0 sure of himself, 1 from a ring of 40 on. */
const lostBy = (g: Pick<Guess, 'r'>): number => Math.min(1, Math.max(0, (g.r - INKED.leastGuess) / (40 - INKED.leastGuess)))
/**
 * What his ring and his pointer take of the sheet: no word of his own lies under them, nor so near his ring that it reads as the ring's (2027-01-01: of eight who had never seen it four read "Keepers' room", tight on the ring, as
 * what the ring is round).
 */
export function guessTakes(g: Guess): readonly Box[] {
  const { half, long } = INKED.arrow, tip = g.r + long + 9, far = [g.r, tip].map((out) => lie(Math.cos(g.facing) * out, Math.sin(g.facing) * out))
  return [grown({ x: g.x - g.r, y: g.y - g.r / 2, w: 2 * g.r, h: g.r }, NAMES.size * 0.8), ...far.map(([x, y]) => ({ x: g.x + x - half / 2, y: g.y + y - half / 2, w: half, h: half }))]
}
/** Sheet units from the guess's middle to the edge of its picture. */
export const guessReach = (g: Guess): number => Math.max(g.r + Math.max(INKED.band + 4, (INKED.arrow.long + 9)) + 9, g.says === undefined ? 0 : SAYS.halfWide)
/** What he writes by the guess: how large, how far off the ring its middle stands, and half the length of the longest of it, sheet units. */
const SAYS = { size: 17, off: 13, halfWide: 66 } as const

/** The guess on a white square `size` pixels, its middle at the square's. */
export function drawGuess(ctx: Ctx, size: number, g: Guess): void {
  const s = size / (2 * guessReach(g))
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, size, size)
  ctx.setTransform(s, 0, 0, s, size / 2, size / 2)
  const [r, from, to] = [g.r, g.facing - g.half, g.facing + g.half], lay = lie, all = guessReach(g)
  /** Draws all but where a cross of his stands. */
  const sparing = (draw: () => void): void => {
    ctx.save()
    for (const [x, y] of g.spares ?? []) { ctx.beginPath(); ctx.rect(-all, -all, 2 * all, 2 * all); ctx.arc(x, y, INKED.gone + 3, 0, Math.PI * 2); ctx.clip('evenodd') }
    draw()
    ctx.restore()
  }
  /** Round the middle on the ground, from one way out to another. */
  const arc = (out: number, a: number, b: number): Point[] => Array.from({ length: 49 }, (_, i): Point => { const t = a + ((b - a) * i) / 48; return lay(Math.cos(t) * out, Math.sin(t) * out) })
  const round = (points: readonly Point[]): void => { ctx.beginPath(); for (const [i, p] of points.entries()) i === 0 ? ctx.moveTo(...p) : ctx.lineTo(...p); ctx.closePath() }
  // His ring: gone round loosely with the lead, and wide of its own line where he is lost; nothing is shaded, as an aim's is not.
  const lost = lostBy(g)
  sparing(() => { for (const [k, out] of [1, 1 + 0.03 + 0.05 * lost].entries()) lead(ctx, loops(0, 0, r * out, 1.6, 5 + 3 * k), 3.1, 0.92) })
  // The way he faces: a band just off the circle, across all the ways it may be, and out of its middle the arrowhead. The band alone was a piece of a ring, and which way it looked "hard to read" (playtest two-2); with a thin
  // point for an arrowhead five of eight who had never seen the map took the ring for him, and the wide one none but one; so, eight of eight (2027-01-01).
  const [near, far] = [r + 4, r + 4 + INKED.band]
  const wide = Math.max(from + 0.24, to)
  const point = (out: number, aside: number): Point => lay(Math.cos(g.facing) * out - Math.sin(g.facing) * aside, Math.sin(g.facing) * out + Math.cos(g.facing) * aside)
  const sure = closed(g), { long, half, notch } = INKED.arrow, on = (r * (1 + 0.08 * lost) + 5 + long / 2) * (1 - sure)
  sparing(() => {
    if (sure < 1) {
      round([...arc(near, from, wide), ...arc(far, wide, from)])
      ctx.fillStyle = `rgba(52,54,58,${(0.3 * (1 - sure)).toFixed(3)})`
      ctx.fill()
      lead(ctx, [...arc(near, from, wide), ...arc(far, wide, from), lay(Math.cos(from) * near, Math.sin(from) * near)], 1.5, 0.8 * (1 - sure))
    }
    const k = sure === 0 ? 1 : 1 + (INKED.arrow.closed - 1) * sure
    round([point(on + (long * k) / 2, 0), point(on - (long * k) / 2, -half * k), point(on - (long * k) / 2 + notch * k, 0), point(on - (long * k) / 2, half * k)])
    ctx.fillStyle = 'rgba(30,32,36,.97)'
    ctx.fill()
  })
  if (g.says === undefined) return
  // Under the ring, or over it where he looks down the sheet.
  ctx.save()
  ctx.rotate(-0.035)
  ctx.font = `${SAYS.size}px ${WRITING}, "Comic Sans MS", cursive`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = 'rgba(38,40,44,.95)'
  ctx.fillText(g.says, 0, (Math.sin(g.facing) > 0.2 ? -1 : 1) * (r + SAYS.off))
  ctx.restore()
}

/** The lesson's few words by the guess on the first raise (LESSON.margin), where they cover least of what is printed. */
export function drawLesson(ctx: Ctx, shape: SheetShape, printed: Printed, g: Guess, words: { readonly circle: string; readonly fan: string }): void {
  const size = 15
  ctx.font = `${size}px ${WRITING}, "Comic Sans MS", cursive`
  const ground: Ground[] = [...printed.words.map((w) => ({ box: grown(w.box, 1), cost: 6 })), ...printed.things.map((t) => ({ box: t.box, cost: 0.5 })), ...(printed.busy ?? []).map((box) => ({ box, cost: 0.12 })), { box: { x: g.x - g.r - 4, y: g.y - g.r - 4, w: 2 * g.r + 8, h: 2 * g.r + 8 }, cost: Infinity }]
  const reach = g.r + (INKED.arrow.long + 9) + 5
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
  const [ahead, down] = lie(Math.cos(g.facing), Math.sin(g.facing)), toward = Math.atan2(down, ahead)
  const placed = placeWords([wish('fan', words.fan, toward, reach), wish('circle', words.circle, toward + Math.PI, g.r + 5)], ground, { x: 6, y: 6, w: shape.width - 12, h: shape.height - 12 }, 2)
  for (const [id, text] of [['circle', words.circle], ['fan', words.fan]] as const) {
    const box: Box = placed.get(id)!.box
    ctx.fillStyle = BLUE
    ctx.fillText(text, box.x, box.y + box.h * 0.84)
    const [tx, ty] = lie(Math.cos(g.facing) * (g.r + INKED.arrow.long * 0.6), Math.sin(g.facing) * (g.r + INKED.arrow.long * 0.6))
    tied(ctx, box, id === 'circle' ? { x: g.x, y: g.y, rx: g.r + 4, ry: g.r / 2 + 4 } : { x: g.x + tx, y: g.y + ty, rx: 8, ry: 8 }, 53)
  }
}
