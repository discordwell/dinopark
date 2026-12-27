/**
 * The sheet in his hands as a picture of his park (R445; the owner: "a map that looks a lot like a zoomed out isometric view of your park"):
 * the area as he left it from the builder's own angle (dayPicture.ts), and the names on it. A name stands where there is the least ink to
 * read it over, in its own pen or beside its own house. Hunters are named in red.
 */
import { emblem } from '../../assets/looks/brochure/ui/emblem.ts'
import type { PaperPen, ParkPaper } from '../../contract/paper.ts'
import { areaSpec } from '../../core/data/areas.ts'
import { SITE, CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { SPECIES } from '../../core/data/species.ts'
import type { Vec2 } from '../../core/geom/vec2.ts'
import { dayThings, type DayThing } from '../../core/paper/dayThings.ts'
import { slantBox, SLANT } from '../../core/paper/slant.ts'
import { brochure, hunts } from './brochure.ts'
import { nthOfKind } from './brochure/animal.ts'
import { INK, LEAST_TYPE, TYPE, linesOf, say, sizeOf, type Ctx, type Set as Setting } from './brochure/ink.ts'
import { nthMark } from './brochure/marks.ts'
import { wear } from './brochure/wear.ts'
import type { Taken } from './dayPicture.ts'
import { around, boxesOf, grown, placeWords, plainly, type Ground, type Spot, type Wish } from './labels.ts'
import { drawKit, lie, type Box, type PrintedThing, type PrintedWord, type SheetDrawing, type SheetShape } from './sheet.ts'

type Point = readonly [number, number]
const W = SITE.width * M, H = SITE.height * M
/** Wider than the plan was for its height, as the ground seen so is: at arm's length the window's height is what holds a sheet's size. */
const SIZE = { width: 1060, height: 552, edge: 10 } as const
const DIAMOND = slantBox(W, H), K = (SIZE.width - 2 * SIZE.edge) / (DIAMOND.right - DIAMOND.left)
const FAR: Point = [SIZE.edge - DIAMOND.left * K, SIZE.height - SIZE.edge - DIAMOND.foot * K]
const SHAPE: SheetShape = { width: SIZE.width, height: SIZE.height, map: { x: SIZE.edge, y: FAR[1], w: SIZE.width - 2 * SIZE.edge, h: DIAMOND.foot * K }, slant: { k: K, far: FAR } }

export const SLANTED = {
  shape: SHAPE,
  /** What is taken of the picture's plane for a sheet so many pixels across: all that the sheet covers. */
  taken: (pixels: number): Taken => ({ left: -FAR[0] / K, top: -FAR[1] / K, wide: SIZE.width / K, high: SIZE.height / K, scale: (pixels * K) / SIZE.width }),
}

/** How dark the picture lies under every part of the sheet, asked of a box at once: its sums from the corner, a sample every `STEP` units. */
const STEP = 2
function inkUnder(day: HTMLCanvasElement): (b: Box) => number {
  const [cols, rows] = [Math.ceil(SIZE.width / STEP), Math.ceil(SIZE.height / STEP)], small = document.createElement('canvas')
  small.width = cols
  small.height = rows
  const ctx = small.getContext('2d', { willReadFrequently: true })!
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(day, 0, 0, cols, rows)
  const { data } = ctx.getImageData(0, 0, cols, rows), sum = new Float64Array((cols + 1) * (rows + 1))
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const k = 4 * (j * cols + i), light = (0.3 * data[k]! + 0.59 * data[k + 1]! + 0.11 * data[k + 2]!) / 255
    const ink = (data[k + 3]! / 255) * Math.max(0, Math.min(1, (0.74 - light) / 0.45))
    sum[(j + 1) * (cols + 1) + i + 1] = ink + sum[j * (cols + 1) + i + 1]! + sum[(j + 1) * (cols + 1) + i]! - sum[j * (cols + 1) + i]!
  }
  const at = (v: number, most: number): number => Math.max(0, Math.min(most, Math.round(v / STEP)))
  return (b) => {
    const [x0, x1, y0, y1] = [at(b.x, cols), at(b.x + b.w, cols), at(b.y, rows), at(b.y + b.h, rows)], c = cols + 1
    return (sum[y1 * c + x1]! - sum[y0 * c + x1]! - sum[y1 * c + x0]! + sum[y0 * c + x0]!) * STEP * STEP
  }
}
/** The hunters' names: the sheet's red, deep enough to be read by a night's light. */
const HUNTER = '#b4211a'
/** What a name pays for each square unit of ink under it. */
const OVER_INK = 0.09

/** Words set one under another, and how much room they take. */
interface Block { readonly w: number; readonly h: number; readonly rows: readonly { readonly set: Setting; readonly x: number; readonly y: number; readonly h: number }[] }
function block(ctx: Ctx, sets: readonly Setting[]): Block {
  const sizes = sets.map((s) => sizeOf(ctx, s)), w = Math.max(...sizes.map((s) => s.w))
  let y = 0
  const rows = sets.map((set, i) => { const row = { set, x: (w - sizes[i]!.w) / 2, y, h: sizes[i]!.h }; y += sizes[i]!.h + 2.4; return row })
  return { w, h: y - 2.4, rows }
}

const strong = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1)
const many = (n: number, s: string): string => `${n} ${n === 1 || s.endsWith('s') ? s : `${s}s`}`
/** What a pen's block says: its animal's name, and what it is. */
function saysOf(p: PaperPen): { readonly name: string | null; readonly kind: string } {
  const kind = SPECIES[p.species].name
  return { name: p.name === null ? null : strong(p.name), kind: p.kind === 'ground' ? many(p.head ?? 0, kind.toLowerCase()) : p.breed === undefined ? kind : `${p.breed} ${kind.toLowerCase()}` }
}

/** `day`: the picture, as large as the sheet. */
export function slantedSheet(paper: ParkPaper, day: HTMLCanvasElement): SheetDrawing {
  return {
    shape: SHAPE,
    faces: brochure.faces,
    draw({ ctx, at }) {
      const words: PrintedWord[] = [], things: PrintedThing[] = []
      ctx.fillStyle = INK.paper
      ctx.fillRect(0, 0, SIZE.width, SIZE.height)
      border(ctx, at)
      ctx.drawImage(day, 0, 0, SIZE.width, SIZE.height)
      const under = inkUnder(day)
      const corners = (p: Vec2, size: Vec2, up = 0): Point[] => [at(p, up), at({ x: p.x + size.x, z: p.z }, up), at({ x: p.x + size.x, z: p.z + size.z }, up), at({ x: p.x, z: p.z + size.z }, up)]
      const boxed = (points: readonly Point[]): Box => boxesOf(points.map(([x, y]) => ({ x, y, w: 0, h: 0 })))

      // His houses, stations and rides, each as the box round what is seen of it.
      const house = dayThings(paper.asLeft!).map((t): { readonly thing: DayThing; readonly box: Box } => ({ thing: t, box: boxed([...corners(t.at, t.size), ...corners(t.at, t.size, t.high)]) }))
      for (const { thing, box } of house) things.push({ key: thing.key, what: 'building', box })

      // The pens: a name anywhere within its fence, or close under it.
      const pens = paper.pens.map((p) => {
        const mid = at({ x: p.cells.reduce((n, c) => n + c.x + M / 2, 0) / p.cells.length, z: p.cells.reduce((n, c) => n + c.z + M / 2, 0) / p.cells.length })
        const holds = ([x, y]: Point): boolean => { const [dx, dy] = [(x - FAR[0]) / K / SLANT.across, (y - FAR[1]) / K / SLANT.down], q = { x: (dy + dx) / 2, z: (dy - dx) / 2 }; return p.cells.some((c) => q.x >= c.x && q.x < c.x + M && q.z >= c.z && q.z < c.z + M) }
        return { p, mid, holds, box: boxed(p.cells.flatMap((c) => corners(c, { x: M, z: M }))) }
      })
      const blocks = new Map<string, { readonly block: Block; readonly of: string; readonly nth: number | null }>()
      const wishes: Wish[] = pens.flatMap(({ p, mid, holds, box }) => {
        const { name, kind } = saysOf(p), red = hunts(p.species) ? HUNTER : INK.navy, nth = nthOfKind(paper.pens, p)
        const lines = name === null ? [] : [...linesOf(name)].sort((a, b) => Math.max(...a.map((l) => l.length)) - Math.max(...b.map((l) => l.length)))[name.length > 11 ? 0 : linesOf(name).length - 1]!
        const b = block(ctx, [...lines.map((text) => ({ text, font: TYPE.name, size: 14, ink: red })), { text: kind, font: TYPE.label, size: LEAST_TYPE, ink: red }])
        const id = `pen:${p.id}`, spots: Spot[] = []
        blocks.set(id, { block: b, of: id, nth })
        for (let y = box.y - b.h / 2; y <= box.y + box.h + b.h; y += 3) for (let x = box.x - b.w / 2; x <= box.x + box.w + b.w / 2; x += 4) {
          const middle: Point = [x + b.w / 2, y + b.h / 2], own = holds(middle)
          if (!own && !(holds([middle[0], y - 4]) || holds([middle[0], y + b.h + 4]))) continue
          if (!own && pens.some((q) => q.p !== p && q.holds(middle))) continue
          spots.push({ x, y, cost: (own ? 0 : 14) + 0.12 * Math.hypot(middle[0] - mid[0], 1.6 * (middle[1] - mid[1])) + OVER_INK * under(grown({ x, y, w: b.w, h: b.h }, 1)) })
        }
        return spots.length === 0 ? [] : [{ id, w: b.w, h: b.h, spots }]
      })
      const gate = paper.places.find((p) => p.kind === 'townGate')
      const named = house.filter(({ thing }) => thing.name !== null && !(thing.kind === 'halt' && gate !== undefined))
      for (const { thing, box } of named) {
        const small = !(thing.kind === 'resort' || thing.kind === 'heart' || thing.kind === 'control'), b = block(ctx, [{ text: thing.name!, font: small ? TYPE.label : TYPE.name, size: small ? LEAST_TYPE : 11.5 }])
        blocks.set(thing.key, { block: b, of: thing.key, nth: null })
        const spots = plainly(around(box, b.w, b.h, -2, { rings: 7, step: 3 }), b.w, b.h, box, house.filter((o) => o.thing !== thing).map((o) => o.box), 14)
        wishes.push({ id: thing.key, w: b.w, h: b.h, spots: spots.map((s) => ({ ...s, cost: s.cost + OVER_INK * under({ x: s.x, y: s.y, w: b.w, h: b.h }) + (pens.some((q) => q.holds([s.x + b.w / 2, s.y + b.h / 2])) ? 30 : 0) })) })
      }
      for (const p of paper.places) {
        if (p.kind === 'guardPost') continue
        const [x, y] = at(p.at), b = block(ctx, [{ text: p.name ?? { townGate: 'Town gate', airfield: 'Airfield' }[p.kind], font: TYPE.name, size: 13, ink: INK.cream }]), own = { x: x - 9, y: y - 14, w: 18, h: 18 }
        blocks.set(p.kind, { block: b, of: p.kind, nth: null })
        things.push({ key: p.kind, what: 'place', box: own })
        wishes.push({ id: p.kind, w: b.w + 7, h: b.h + 7, spots: around(own, b.w + 7, b.h + 7, 2, { rings: 9, step: 3, order: 'above' }).map((s) => ({ ...s, cost: s.cost + 0.4 * OVER_INK * under({ x: s.x, y: s.y, w: b.w + 7, h: b.h + 7 }) })) })
      }
      const [title, foot] = [plaque(ctx, areaSpec(paper.asLeft!.area.id).name), compass(ctx)]
      const keepOff: Ground[] = [title, foot].map((box) => ({ box, cost: Infinity }))
      const placed = placeWords(wishes, keepOff, { x: 6, y: 6, w: SIZE.width - 12, h: SIZE.height - 12 }, 2)
      for (const [id, { block: b, of, nth }] of blocks) {
        const spot = placed.get(id)
        if (spot === undefined) continue
        const plate = of === 'townGate' || of === 'airfield', pad = plate ? 3.5 : 0
        if (plate) {
          ctx.beginPath()
          ctx.roundRect(spot.box.x, spot.box.y, spot.box.w, spot.box.h, 3)
          ctx.fillStyle = INK.navy
          ctx.fill()
          ctx.strokeStyle = INK.cream
          ctx.lineWidth = 0.8
          ctx.stroke()
        }
        for (const row of b.rows) words.push({ text: row.set.text, of, box: say(ctx, plate ? row.set : { ...row.set, halo: INK.cream }, spot.box.x + pad + row.x, spot.box.y + pad + row.y) })
        if (nth !== null) { const last = b.rows.at(-1)!; things.push({ key: of, what: 'front', box: nthMark(ctx, [spot.box.x + last.x - 8, spot.box.y + last.y + last.h / 2], nth, 5.4) }) }
      }
      wear(ctx, SIZE.width, SIZE.height, { across: [265, 530, 795], down: [SIZE.height / 2] }, { x: 972, y: 72, r: 36 })
      return { words, things, busy: pens.map((q) => q.box) }
    },
  }
}

/** Metres to a bar of the edge. */
const BAR = 60
/** Round the ground a band of bars, light and dark, one every BAR metres, as survey sheets have; it lies on the ground as all of it does. */
function border(ctx: Ctx, at: (p: Vec2) => Point): void {
  const [near, far] = [3, 8]
  const quad = (points: readonly Vec2[], ink: string): void => { ctx.beginPath(); points.map(at).forEach((p, i) => (i === 0 ? ctx.moveTo(...p) : ctx.lineTo(...p))); ctx.closePath(); ctx.fillStyle = ink; ctx.fill() }
  for (const out of [far + 1, near]) quad([{ x: -out, z: -out }, { x: W + out, z: -out }, { x: W + out, z: H + out }, { x: -out, z: H + out }], out === near ? INK.paper : INK.navy)
  for (let x = 0; x < W; x += 2 * BAR) for (const z of [-far, H + near]) quad([{ x, z }, { x: x + BAR, z }, { x: x + BAR, z: z + far - near }, { x, z: z + far - near }], INK.cream)
  for (let z = 0; z < H; z += 2 * BAR) for (const x of [-far, W + near]) quad([{ x, z }, { x, z: z + BAR }, { x: x + far - near, z: z + BAR }, { x: x + far - near, z }], INK.cream)
}

/** The park's own plaque, and the area's name under it, in the corner behind the ground. */
function plaque(ctx: Ctx, area: string): Box {
  const box: Box = { x: 18, y: 16, w: 158, h: 66 }
  for (const [by, ink] of [[0, INK.navy], [2.4, INK.red]] as const) { ctx.beginPath(); ctx.roundRect(box.x + by, box.y + by, box.w - 2 * by, box.h - 2 * by, 6 - by * 0.7); ctx.fillStyle = ink; ctx.fill() }
  drawKit(ctx, emblem[96], box.x + 9, box.y + 12, 42)
  const mid = box.x + 103, centred = (s: Setting, y: number): void => void say(ctx, s, mid - sizeOf(ctx, s).w / 2, y)
  centred({ text: 'CALDERA', font: TYPE.name, size: 22, ink: INK.cream, track: 1 }, box.y + 16)
  centred({ text: 'RESERVE', font: TYPE.name, size: 10.5, ink: INK.gold, track: 4.4 }, box.y + 41)
  const name = { text: area, font: TYPE.name, size: 21 }
  say(ctx, name, box.x + 2, box.y + box.h + 10)
  return { ...box, h: box.h + 32, w: Math.max(box.w, sizeOf(ctx, name).w + 4) }
}

/** The four ways, lying on the ground as the park does, and how far 60 metres are. */
function compass(ctx: Ctx): Box {
  const [x, y] = [80, SIZE.height - 58], on = lie(SHAPE), r = 34, p = (east: number, south: number): Point => { const [a, b] = on(east, south); return [x + a, y + b] }
  const shape = (points: readonly Point[], ink: string): void => { ctx.beginPath(); points.forEach((q, i) => (i === 0 ? ctx.moveTo(...q) : ctx.lineTo(...q))); ctx.closePath(); ctx.fillStyle = ink; ctx.fill() }
  for (const [e, s, ink] of [[1, 0, INK.navy], [0, 1, INK.navy], [-1, 0, INK.navy], [0, -1, INK.red]] as const) {
    shape([p(e * r, s * r), p(s * 7, -e * 7), p(0, 0)], ink)
    shape([p(e * r, s * r), p(-s * 7, e * 7), p(0, 0)], ink === INK.red ? '#a82a22' : '#35596a')
    const text = e === 1 ? 'E' : e === -1 ? 'W' : s === 1 ? 'S' : 'N', set = { text, font: TYPE.name, size: text === 'N' ? 15 : 10.5, ink }, m = sizeOf(ctx, set), [tx, ty] = p(e * (r + 13), s * (r + 13))
    say(ctx, set, tx - m.w / 2, ty - m.h / 2)
  }
  // A bar as long as one of the edge's, along the ground to the east.
  const bar = BAR * K, [ax, ay] = [146, SIZE.height - 46], [bx, by] = on(bar, 0), [tx, ty] = on(0, 5)
  shape([[ax, ay], [ax + bx, ay + by], [ax + bx + tx, ay + by + ty], [ax + tx, ay + ty]], INK.navy)
  say(ctx, { text: `${BAR} m`, font: TYPE.label, size: LEAST_TYPE }, ax + bx + 6, ay + by - 2)
  return { x: 26, y: SIZE.height - 98, w: 200, h: 88 }
}
