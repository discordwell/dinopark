/**
 * The back of the paper (R342, R445): the island as he sees it from far, from the builder's own angle, with every area of his on it as it stands (dayPicture.ts islePicture), the areas' names, and
 * the town's gate; and what his own pen puts there: the halls, the way he has come, and about where he is on a road.
 */
import type { IslePaper } from '../../contract/paper.ts'
import type { MapNightView, PenOnRoad } from '../../contract/way.ts'
import { SQUARE_M, heartOf, type HeartId } from '../../core/data/areas.ts'
import { CELL_WORLD_METRES as CELL } from '../../core/data/scale.ts'
import { forward, type Vec2 } from '../../core/geom/vec2.ts'
import { alongRoads } from '../../core/paper/isle.ts'
import { armsOnIsle, looksOnIsle, placeOnIsle } from '../../core/paper/onIsle.ts'
import { ISLAND_BOUNDS } from '../../core/paper/isle.ts'
import { slanted } from '../../core/paper/slant.ts'
import { compass, plaque } from './areaSheet.ts'
import { INK, SHEET_FACES, TYPE, say, sizeOf, type Ctx, type Set as TypeSet } from './brochure/ink.ts'
import { wear } from './brochure/wear.ts'
import { cross, ring, scribble, sketch, trail, type Guess } from './ink.ts'
import { FOLDS, lie, offSheet, onSheet, SIZE, type Box, type PrintedThing, type PrintedWord, type SheetDrawing, type SheetShape } from './sheet.ts'

type Point = readonly [number, number]
type Area = IslePaper['areas'][number]

/** The whole of the island on the sheet, its shore too. */
export const ISLE_SHAPE: SheetShape = ((): SheetShape => {
  const seen = ISLAND_BOUNDS.flatMap(({ min, max }) => [min, { x: max.x, z: min.z }, max, { x: min.x, z: max.z }]).map((p) => slanted(p)), [xs, ys] = [seen.map((p) => p.x), seen.map((p) => p.z)]
  const [left, right, top, foot] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], k = Math.min(SIZE.width / (right - left), SIZE.height / (foot - top))
  return { ...SIZE, k, from: [(SIZE.width - k * (left + right)) / 2, (SIZE.height - k * (top + foot)) / 2] }
})()
const at = onSheet(ISLE_SHAPE), K = ISLE_SHAPE.k
const metres = offSheet(ISLE_SHAPE)

/** Of an area: its middle on the sheet, and over that his mark for its hall, and under it its name. Of a zone the middle of its own squares, or of the one nearest to that. */
const middle = (a: Area, size: Vec2): Point => {
  const half = SQUARE_M / 2, mids = a.on?.squares.map((q) => ({ x: q.x + half, z: q.z + half }))
  if (mids === undefined) return at({ x: a.at.x + size.x / 2, z: a.at.z + size.z / 2 })
  const m = { x: mids.reduce((n, p) => n + p.x, 0) / mids.length, z: mids.reduce((n, p) => n + p.z, 0) / mids.length }, far = (p: Vec2): number => Math.hypot(p.x - m.x, p.z - m.z)
  return at(a.on!.squares.some((q) => m.x >= q.x && m.x <= q.x + SQUARE_M && m.z >= q.z && m.z <= q.z + SQUARE_M) ? m : mids.reduce((p, q) => (far(q) < far(p) ? q : p)))
}
const hallAt = (isle: IslePaper, a: Area): Point => { const [x, y] = middle(a, isle.size); return [x, y - 16] }
/** Where the road comes into it: the halt he built by. */
const gateOf = (a: Area): Vec2 => { if (a.on !== undefined) return a.on.halt; const { halt } = heartOf({ id: a.id as HeartId }); return { x: a.at.x + (halt.x + 1) * CELL, z: a.at.z + (halt.y + 1) * CELL } }
// The last few metres of the east road finish at the gate, short of town.
function townGate(isle: IslePaper): Vec2 {
  let east: Vec2 | undefined
  for (const road of isle.roads) for (const p of road) if (!east || p.x > east.x) east = p
  return east ?? { x: isle.town.x - 160, z: isle.town.z }
}

function caption(ctx: Ctx, isle: IslePaper, a: Area): { readonly set: TypeSet; readonly box: Box } {
  const [x, y] = middle(a, isle.size), set: TypeSet = a.own ? { text: a.name, font: TYPE.name, size: 19, halo: INK.cream } : { text: a.name, font: TYPE.slant, size: 15, ink: '#314e40', halo: INK.grassLight }, { w, h } = sizeOf(ctx, set)
  return { set, box: { x: x - w / 2, y: y + (a.own ? 24 : 0) - h / 2, w, h } }
}

/** `day`: the picture of the island, as large as the sheet. */
export const islandSheet = (isle: IslePaper, day: HTMLCanvasElement): SheetDrawing => ({
  shape: ISLE_SHAPE,
  faces: SHEET_FACES,
  draw({ ctx }) {
    const words: PrintedWord[] = [], things: PrintedThing[] = []
    ctx.fillStyle = INK.paper
    ctx.fillRect(0, 0, SIZE.width, SIZE.height)
    ctx.drawImage(day, 0, 0, SIZE.width, SIZE.height)
    for (const a of isle.areas) {
      const { set, box } = caption(ctx, isle, a)
      words.push({ of: `area:${a.id}`, text: a.name, box: say(ctx, set, box.x, box.y) })
    }
    // The town's gate has its plate beside it, and a line to it.
    const [x, y] = at(townGate(isle)), set: TypeSet = { text: 'Town gate', font: TYPE.name, size: 15, ink: INK.cream }, { w, h } = sizeOf(ctx, set), plate: Box = { x: x - w / 2 - 5, y: y - 62, w: w + 10, h: h + 9 }
    for (const [ink, wide] of [[INK.cream, 4], [INK.navy, 1.8]] as const) { ctx.beginPath(); ctx.moveTo(x, plate.y + plate.h); ctx.lineTo(x, y - 14); ctx.strokeStyle = ink; ctx.lineWidth = wide; ctx.stroke() }
    ctx.beginPath()
    ctx.roundRect(plate.x, plate.y, plate.w, plate.h, 3)
    ctx.fillStyle = INK.navy
    ctx.fill()
    words.push({ of: 'townGate', text: set.text, box: say(ctx, set, plate.x + 5, plate.y + 4.5) })
    things.push({ key: 'townGate', what: 'place', box: { x: x - 9, y: y - 9, w: 18, h: 18 } })
    plaque(ctx, null)
    compass(ctx, { metres: 250, k: K })
    wear(ctx, SIZE.width, SIZE.height, FOLDS, { x: 972, y: 72, r: 36 })
    return { words, things }
  },
})

/** The way by the roads from one of the areas to another, or to the town, metres of the island: out by its gate, along them, in by the other's. */
export function gateToGate(sheet: IslePaper, from: string, to: string): readonly Vec2[] {
  const [a, b] = [from, to].map((id) => sheet.areas.find((q) => q.id === id))
  if (!a || (!b && to !== 'town')) return []
  const out = gateOf(a), into = b ? gateOf(b) : townGate(sheet)
  return [out, ...alongRoads([...sheet.roads, ...sheet.between], out, into), into]
}

const armsOf = new WeakMap<PenOnRoad['lines'], ReturnType<typeof armsOnIsle>>()
/** R354, 152: about where he is on a road, in the pen's own hand (ink.ts drawGuess). Its ring holds the place he stands on, however wide it is; its fan the way he faces. Null in an area. */
export function guessOnIsle({ sheet, pen }: NonNullable<MapNightView['isle']>): Guess | null {
  if (pen === undefined) return null
  let arms = armsOf.get(pen.lines)
  if (arms === undefined) armsOf.set(pen.lines, (arms = armsOnIsle(pen.lines, pen.fork, pen.to.map((to) => gateToGate(sheet, pen.from, to)), pen.prints)))
  const { at: p, scale, off: aside } = placeOnIsle(arms, pen.at), away = aside * scale * K
  const r = Math.max(PEN.least, pen.radius * scale * K, pen.knows === true ? 0 : away * PEN.away), off = pen.share * r, [x, y] = at(p), [dx, dy] = lie(Math.cos(pen.angle) * off, Math.sin(pen.angle) * off)
  return { x: x + dx, y: y + dy, r, facing: looksOnIsle(arms, pen.at, forward(pen.yaw)), half: pen.halfAngle, ...(away > PEN.verge && pen.knows !== true ? { says: PEN.says } : {}) }
}
/**
 * The ring is never drawn smaller than `least`, sheet units; off the road it is at least so great a share as wide as it lies off it. R386: farther off it than the `verge` the print has beside its
 * roads, where it has no word for the land he is on, his pen says so.
 */
const PEN = { least: 12, away: 0.4, verge: 24, says: 'somewhere here' } as const

/** Places along a way, one every so many of the sheet's units, clear of its ends. */
function strokesOn(way: readonly Point[]): Point[] {
  const out: Point[] = []
  let left = STRIKES
  for (let k = 1; k < way.length; k++) {
    const [[x0, y0], [x1, y1]] = [way[k - 1]!, way[k]!], long = Math.hypot(x1 - x0, y1 - y0)
    let on = left
    for (; on < long; on += STRIKES) out.push([x0 + ((x1 - x0) * on) / long, y0 + ((y1 - y0) * on) / long])
    left = on - long
  }
  return out
}
const STRIKES = 30

export function drawIsleMarks(ctx: Ctx, { sheet, done, came, shutRoads = [] }: NonNullable<MapNightView['isle']>): void {
  ctx.save()
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, SIZE.width, SIZE.height)
  const halls = sheet.areas.filter((a) => a.hall)
  if (came.length > 1) {
    // His pen skips over names and the marks of other halls as it goes across the island.
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 0, SIZE.width, SIZE.height)
    for (const a of sheet.areas) {
      const { x, y, w, h } = caption(ctx, sheet, a).box
      ctx.rect(x - 3, y - 3, w + 6, h + 6)
    }
    for (const a of halls) {
      const [x, y] = hallAt(sheet, a)
      ctx.moveTo(x + 20, y)
      ctx.arc(x, y, 20, 0, 2 * Math.PI)
    }
    ctx.clip('evenodd')
    for (let i = 1; i < came.length; i++) {
      const a = halls.find((q) => q.id === came[i - 1]),
        b = halls.find((q) => q.id === came[i])
      if (!a || (!b && came[i] !== 'town')) continue
      // Out by the gate of the one, along the roads, in by the gate of the other, and not across what lies between.
      const way = [hallAt(sheet, a), ...gateToGate(sheet, a.id, b?.id ?? 'town').map((p) => at(p)), ...(b ? [hallAt(sheet, b)] : [])]
      trail(ctx, way, 39 + 7 * i)
      // In the town at last, all of it is struck out behind him (R374; far-6, 231).
      if (came.at(-1) === 'town') for (const [k, [x, y]] of strokesOn(way).entries()) cross(ctx, x, y, 7, 11 * i + k)
    }
    ctx.restore()
  }
  // R445: a road he has seen to be shut, from a step past where it leaves the other.
  for (const [i, { from, to }] of shutRoads.entries()) { const [a, b] = [at(from), at(to)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, off = Math.min(7, d * 0.4); scribble(ctx, [a[0] + ((b[0] - a[0]) * off) / d, a[1] + ((b[1] - a[1]) * off) / d], b, 7.5, 61 + 17 * i + from.x) }
  for (const a of halls) {
    const [x, y] = hallAt(sheet, a),
      struck = done.includes(a.id)
    // R414: what way leads down to it, where that is no pen's hatch.
    if (a.way !== undefined) sketch(ctx, x, y, 12.5, a.way, a.at.x + 3 * a.at.z, struck)
    ring(ctx, x, y, a.way === undefined ? 17 : 20, a.at.x + a.at.z, struck)
    if (struck) cross(ctx, x, y, 17, a.at.x)
  }
  ctx.restore()
}
/** What those marks hang on: drawn again only when this changes. */
export const isleMarksKey = ({ done, came, shutRoads = [] }: NonNullable<MapNightView['isle']>): string => `isle:${done.join()}:${came.join()}:${shutRoads.length}`

export { metres as onIsland }
