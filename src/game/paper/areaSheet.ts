/**
 * The sheet in his hands as a picture of his park (R445; the owner: "a map that looks a lot like a zoomed out isometric view of your park"): the area as he left it from the builder's own angle
 * (dayPicture.ts), and few names on it: his animals, by which he finds his way at arm's length, what he has named himself, the command center, the airfield and the way on. What a house or a yard is
 * its picture says. An animal's name stands in its own pen where there is the least ink to read it over, hunters' in red; the way on and the airfield are named beyond the park's edge, with a line
 * to the place, so that neither the place nor his own ring round it lies under a label.
 */
import { emblem } from '../../assets/looks/brochure/ui/emblem.ts'
import type { PaperPen, ParkPaper } from '../../contract/paper.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { areaSpec } from '../../core/data/areas.ts'
import { FB_SPECIES } from '../../core/data/frontBack.ts'
import { PLACE_SIGNS } from '../../core/data/mapNight.ts'
import { SITE, CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { SPECIES } from '../../core/data/species.ts'
import { KIND } from '../../core/frontback/park.ts'
import type { Vec2 } from '../../core/geom/vec2.ts'
import { dayThings, siteOf } from '../../core/paper/dayThings.ts'
import { slantBox } from '../../core/paper/slant.ts'
import { nthOfKind } from './brochure/animal.ts'
import { INK, LEAST_TYPE, SHEET_FACES, TYPE, linesOf, say, sizeOf, type Ctx, type Set as Setting } from './brochure/ink.ts'
import { nthMark } from './brochure/marks.ts'
import { wear } from './brochure/wear.ts'
import { printCableways, signsOnZone } from './cablewaySign.ts'
import { around, boxesOf, grown, placeWords, plainly, type Spot, type Wish } from './labels.ts'
import { tieOf } from './ink.ts'
import { drawKit, FOLDS, lie, offSheet, SIZE, type Box, type PrintedThing, type PrintedWord, type SheetDrawing, type SheetShape } from './sheet.ts'

type Point = readonly [number, number]
const W = SITE.width * M, H = SITE.height * M, EDGE = 10
const DIAMOND = slantBox(W, H), K = (SIZE.width - 2 * EDGE) / (DIAMOND.right - DIAMOND.left)
export const AREA_SHAPE: SheetShape = { ...SIZE, k: K, from: [EDGE - DIAMOND.left * K, SIZE.height - EDGE - DIAMOND.foot * K] }

const LETTERS = {
  /** An animal's name, the least it is set in where its pen is small, what it is, the name of a ride or a house of his, and a place's on its plate. */
  animal: 18.5, animalLeast: 14, kind: LEAST_TYPE, his: 12, place: 13,
  /** The hunters' names: the sheet's red, deep enough to be read by a night's light. */
  hunter: '#b4211a',
} as const
/** What a name pays for each square unit of ink under it, and for each of its feet that stands on a way: that is where he will be himself. */
const PAYS = { ink: 0.09, way: 5 } as const
/** A place's plate stands so far beyond the park's edge, metres, and its line ends so far off the place, sheet units: at his ring's own rim. */
const BEYOND = { edge: 11, ring: (PLACE_SIGNS.ringMetres ?? 30) * K + 3 } as const

const hunts = (s: SpeciesId): boolean => FB_SPECIES[s].tags.includes('hunter')

/** How dark the picture lies under any box of the sheet: its sums from the corner, a sample every `STEP` units. */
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

/** Words set one under another, and how much room they take. */
interface Block { readonly w: number; readonly h: number; readonly rows: readonly { readonly set: Setting; readonly x: number; readonly y: number; readonly h: number }[] }
function block(ctx: Ctx, sets: readonly Setting[]): Block {
  const sizes = sets.map((s) => sizeOf(ctx, s)), w = Math.max(...sizes.map((s) => s.w))
  let y = 0
  const rows = sets.map((set, i) => { const row = { set, x: (w - sizes[i]!.w) / 2, y, h: sizes[i]!.h }; y += sizes[i]!.h + 2.4; return row })
  return { w, h: y - 2.4, rows }
}

/** An animal's name as large as its pen lets it be, in one line or in two. */
function fitted(ctx: Ctx, name: string, room: number): { readonly lines: readonly string[]; readonly size: number } {
  const tries = linesOf(name).map((lines) => {
    const wide = Math.max(...lines.map((text) => sizeOf(ctx, { text, font: TYPE.name, size: 100 }).w)) / 100, size = Math.max(LETTERS.animalLeast, Math.min(LETTERS.animal, room / wide))
    return { lines, size, good: size - 2.5 * lines.length - Math.max(0, wide * size - room) }
  })
  return tries.reduce((a, b) => (b.good > a.good ? b : a))
}

const strong = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1)
const many = (n: number, s: string): string => `${n} ${n === 1 || s.endsWith('s') ? s : `${s}s`}`
/** What an animal is, under its name; on a range how many of them. */
const kindOf = (p: PaperPen): string => {
  const kind = SPECIES[p.species].name
  return p.kind === 'ground' ? many(p.head ?? 0, kind.toLowerCase()) : p.breed === undefined ? kind : `${p.breed} ${kind.toLowerCase()}`
}

export function areaSheet(paper: ParkPaper): SheetDrawing {
  const left = paper.asLeft!, site = siteOf(left)
  const bare: SheetDrawing['bare'] = ({ ctx, at }) => {
    ctx.fillStyle = INK.paper
    ctx.fillRect(0, 0, SIZE.width, SIZE.height)
    border(ctx, at)
  }
  return {
    bare,
    shape: AREA_SHAPE,
    faces: SHEET_FACES,
    draw({ ctx, at }, day) {
      const words: PrintedWord[] = [], things: PrintedThing[] = []
      bare({ ctx, at })
      // On the picture itself: the names keep off it as off whatever else is inked there.
      const picture = day.getContext('2d')!
      picture.save()
      picture.scale(day.width / SIZE.width, day.height / SIZE.height)
      printCableways(picture, signsOnZone(left, at))
      picture.restore()
      ctx.drawImage(day, 0, 0, SIZE.width, SIZE.height)
      const under = inkUnder(day), off = offSheet(AREA_SHAPE)
      const corners = (p: Vec2, size: Vec2, up = 0): Point[] => [at(p, up), at({ x: p.x + size.x, z: p.z }, up), at({ x: p.x + size.x, z: p.z + size.z }, up), at({ x: p.x, z: p.z + size.z }, up)]
      const boxed = (points: readonly Point[]): Box => boxesOf(points.map(([x, y]) => ({ x, y, w: 0, h: 0 })))
      const onWay = (p: Point): boolean => { const { x, z } = off(p), k = x < 0 || z < 0 || x >= W || z >= H ? undefined : site.kind[Math.floor(z / M) * SITE.width + Math.floor(x / M)]; return k === KIND.path || k === KIND.lane }
      /** What it costs to stand there: the ink it covers, and the ways. */
      const costs = (b: Box): number => PAYS.ink * under(b) + PAYS.way * [0, 0.25, 0.5, 0.75, 1].filter((s) => onWay([b.x + s * b.w, b.y + b.h / 2])).length
      const blocks = new Map<string, { readonly block: Block; readonly nth: number | null }>(), wishes: Wish[] = []

      // His animals: a name anywhere within its own fence, or close under it.
      const pens = paper.pens.map((p) => ({
        p, box: boxed(p.cells.flatMap((c) => corners(c, { x: M, z: M }))), mid: at({ x: p.cells.reduce((n, c) => n + c.x + M / 2, 0) / p.cells.length, z: p.cells.reduce((n, c) => n + c.z + M / 2, 0) / p.cells.length }),
        holds: (q: Point): boolean => { const { x, z } = off(q); return p.cells.some((c) => x >= c.x && x < c.x + M && z >= c.z && z < c.z + M) },
      }))
      for (const { p, box, mid, holds } of pens) {
        const ink = hunts(p.species) ? LETTERS.hunter : INK.navy, { lines, size } = p.name === null ? { lines: [], size: 0 } : fitted(ctx, strong(p.name), box.w * 0.72)
        const b = block(ctx, [...lines.map((text) => ({ text, font: TYPE.name, size, ink })), { text: kindOf(p), font: TYPE.label, size: LETTERS.kind, ink }]), spots: Spot[] = []
        for (let y = box.y - b.h / 2; y <= box.y + box.h + b.h; y += 3) for (let x = box.x - b.w / 2; x <= box.x + box.w + b.w / 2; x += 4) {
          const middle: Point = [x + b.w / 2, y + b.h / 2], own = holds(middle)
          if (!own && !(holds([middle[0], y - 4]) || holds([middle[0], y + b.h + 4]))) continue
          if (!own && pens.some((q) => q.p !== p && q.holds(middle))) continue
          spots.push({ x, y, cost: (own ? 0 : 14) + 0.12 * Math.hypot(middle[0] - mid[0], 1.6 * (middle[1] - mid[1])) + costs(grown({ x, y, w: b.w, h: b.h }, 1)) })
        }
        if (spots.length === 0) continue
        blocks.set(`pen:${p.id}`, { block: b, nth: nthOfKind(paper.pens, p) })
        wishes.push({ id: `pen:${p.id}`, w: b.w, h: b.h, spots })
      }

      // What he has named himself, and the command center, each by its own picture.
      const house = dayThings(left).map((t) => ({ thing: t, box: boxed([...corners(t.at, t.size), ...corners(t.at, t.size, t.high)]) }))
      for (const { thing, box } of house) {
        things.push({ key: thing.key, what: 'building', box })
        if (thing.name === null) continue
        const b = block(ctx, [{ text: thing.name, font: TYPE.name, size: LETTERS.his }]), others = house.filter((o) => o.thing !== thing && o.thing.name !== null).map((o) => o.box)
        blocks.set(thing.key, { block: b, nth: null })
        wishes.push({ id: thing.key, w: b.w, h: b.h, spots: plainly(around(box, b.w, b.h, -2, { rings: 7, step: 3 }), b.w, b.h, box, others, 14).map((s) => ({ ...s, cost: s.cost + costs({ x: s.x, y: s.y, w: b.w, h: b.h }) + (pens.some((q) => q.holds([s.x + b.w / 2, s.y + b.h / 2])) ? 30 : 0) })) })
      }

      // The way on and the airfield, named beyond the edge.
      const plates = paper.places.flatMap((p) => {
        if (p.kind === 'guardPost') return []
        const place = at(p.at), b = block(ctx, [{ text: p.name ?? { townGate: 'Town gate', airfield: 'Airstrip' }[p.kind], font: TYPE.name, size: LETTERS.place, ink: INK.cream }]), [w, h] = [b.w + 9, b.h + 8], out = BEYOND.edge
        const spots = [-240, -180, -120, -80, -40, 0, 40, 80, 120, 180, 240].flatMap((s): Spot[] => {
          const [x, z] = [Math.max(0, Math.min(W, p.at.x + s)), Math.max(0, Math.min(H, p.at.z + s))], north = at({ x, z: -out }), west = at({ x: -out, z }), south = at({ x, z: H + out }), east = at({ x: W + out, z })
          const spot = (px: number, py: number, foot: Point): Spot => ({ x: px, y: py, cost: 0.3 * Math.hypot(foot[0] - place[0], foot[1] - place[1]) })
          return [spot(north[0] + 3, north[1] - h - 1, north), spot(west[0] - w - 3, west[1] - h - 1, west), spot(south[0] - w - 3, south[1] + 1, south), spot(east[0] + 3, east[1] + 1, east)]
        })
        blocks.set(p.kind, { block: b, nth: null })
        things.push({ key: p.kind, what: 'place', box: { x: place[0] - 9, y: place[1] - 9, w: 18, h: 18 } })
        wishes.push({ id: p.kind, w, h, spots })
        return [{ id: p.kind as string, place }]
      })

      const title = plaque(ctx, 'zoo' in left ? null : left.area.name ?? areaSpec(left.area.id).name), foot = compass(ctx)
      const placed = placeWords(wishes, [title, foot].map((box) => ({ box, cost: Infinity })), { x: 6, y: 6, w: SIZE.width - 12, h: SIZE.height - 12 }, 2)
      for (const { id, place } of plates) tie(ctx, placed.get(id)!.box, place)
      // And a name that found room only farther from its house than it is high, as his own words are (ink.ts tieOf).
      for (const { thing, box } of house) { const at = placed.get(thing.key)?.box, line = at === undefined ? null : tieOf(at, { x: box.x + box.w / 2, y: box.y + box.h / 2, rx: box.w / 2, ry: box.h / 2 }); if (line !== null) ruled(ctx, ...line) }
      for (const [id, { block: b, nth }] of blocks) {
        const { box } = placed.get(id)!, plate = plates.some((p) => p.id === id), [px, py] = plate ? [4.5, 4] : [0, 0]
        if (plate) {
          ctx.beginPath()
          ctx.roundRect(box.x, box.y, box.w, box.h, 3)
          ctx.fillStyle = INK.navy
          ctx.fill()
        }
        for (const row of b.rows) words.push({ text: row.set.text, of: id, box: say(ctx, plate ? row.set : { ...row.set, halo: INK.cream }, box.x + px! + row.x, box.y + py! + row.y) })
        // The number on its door below (animal.ts nthOfKind).
        if (nth !== null) { const last = b.rows.at(-1)!; things.push({ key: id, what: 'number', box: nthMark(ctx, [box.x + last.x - 8, box.y + last.y + last.h / 2], nth, 5.4) }) }
      }
      wear(ctx, SIZE.width, SIZE.height, FOLDS, { x: 972, y: 72, r: 36 })
      return { words, things, busy: pens.map((q) => q.box) }
    },
  }
}

/** A line from a plate to its place, as far as his ring round it. */
function tie(ctx: Ctx, box: Box, [x, y]: Point): void {
  const near = (v: number, a: number, long: number): number => Math.max(a, Math.min(a + long, v)), [fx, fy] = [near(x, box.x, box.w), near(y, box.y, box.h)], d = Math.hypot(x - fx, y - fy) || 1, [ux, uy] = [(x - fx) / d, (y - fy) / d]
  const rim = 1 / Math.hypot(ux / BEYOND.ring, uy / (BEYOND.ring / 2)), [tx, ty] = [x - ux * rim, y - uy * rim]
  if (d <= rim + 2) return
  ruled(ctx, [fx, fy], [tx, ty])
}
function ruled(ctx: Ctx, from: Point, to: Point): void {
  ctx.lineCap = 'round'
  for (const [ink, wide] of [[INK.cream, 4], [INK.navy, 1.8]] as const) { ctx.beginPath(); ctx.moveTo(...from); ctx.lineTo(...to); ctx.strokeStyle = ink; ctx.lineWidth = wide; ctx.stroke() }
}

/** Metres to a bar of the edge. */
const BAR = 60
/** Round the ground a band of bars, light and dark, one every BAR metres, as survey sheets have; it lies on the ground as all of it does. */
function border(ctx: Ctx, at: (p: Vec2) => Point): void {
  const [near, far] = [3, 8]
  const quad = (points: readonly Vec2[], ink: string): void => { ctx.beginPath(); points.map((p) => at(p)).forEach((p, i) => (i === 0 ? ctx.moveTo(...p) : ctx.lineTo(...p))); ctx.closePath(); ctx.fillStyle = ink; ctx.fill() }
  for (const out of [far + 1, near]) quad([{ x: -out, z: -out }, { x: W + out, z: -out }, { x: W + out, z: H + out }, { x: -out, z: H + out }], out === near ? INK.paper : INK.navy)
  for (let x = 0; x < W; x += 2 * BAR) for (const z of [-far, H + near]) quad([{ x, z }, { x: x + BAR, z }, { x: x + BAR, z: z + far - near }, { x, z: z + far - near }], INK.cream)
  for (let z = 0; z < H; z += 2 * BAR) for (const x of [-far, W + near]) quad([{ x, z }, { x, z: z + BAR }, { x: x + far - near, z: z + BAR }, { x: x + far - near, z }], INK.cream)
}

/** The park's own plaque in the corner behind the ground, and under it what the sheet shows. */
export function plaque(ctx: Ctx, of: string | null): Box {
  const box: Box = { x: 18, y: 16, w: 158, h: 66 }
  for (const [by, ink] of [[0, INK.navy], [2.4, INK.red]] as const) { ctx.beginPath(); ctx.roundRect(box.x + by, box.y + by, box.w - 2 * by, box.h - 2 * by, 6 - by * 0.7); ctx.fillStyle = ink; ctx.fill() }
  drawKit(ctx, emblem[96], box.x + 9, box.y + 12, 42)
  const mid = box.x + 103, centred = (s: Setting, y: number): void => void say(ctx, s, mid - sizeOf(ctx, s).w / 2, y)
  centred({ text: 'CALDERA', font: TYPE.name, size: 22, ink: INK.cream, track: 1 }, box.y + 16)
  centred({ text: 'RESERVE', font: TYPE.name, size: 10.5, ink: INK.gold, track: 4.4 }, box.y + 41)
  if (of === null) return box
  const name = { text: of, font: TYPE.name, size: 21 }
  say(ctx, name, box.x + 2, box.y + box.h + 10)
  return { ...box, h: box.h + 32, w: Math.max(box.w, sizeOf(ctx, name).w + 4) }
}

/** The four ways, lying on the ground as the park does; `bar`: how long so many metres are, along the ground to the east. */
export function compass(ctx: Ctx, bar: { readonly metres: number; readonly k: number } = { metres: BAR, k: K }): Box {
  const [x, y] = [80, SIZE.height - 58], r = 34, p = (east: number, south: number): Point => { const [a, b] = lie(east, south); return [x + a, y + b] }
  const shape = (points: readonly Point[], ink: string): void => { ctx.beginPath(); points.forEach((q, i) => (i === 0 ? ctx.moveTo(...q) : ctx.lineTo(...q))); ctx.closePath(); ctx.fillStyle = ink; ctx.fill() }
  for (const [e, s, text] of [[1, 0, 'E'], [0, 1, 'S'], [-1, 0, 'W'], [0, -1, 'N']] as const) {
    const [ink, shade] = text === 'N' ? [INK.red, '#a82a22'] : [INK.navy, '#35596a']
    shape([p(e * r, s * r), p(s * 7, -e * 7), p(0, 0)], ink)
    shape([p(e * r, s * r), p(-s * 7, e * 7), p(0, 0)], shade)
    const set = { text, font: TYPE.name, size: text === 'N' ? 15 : 10.5, ink }, m = sizeOf(ctx, set), [tx, ty] = p(e * (r + 13), s * (r + 13))
    say(ctx, set, tx - m.w / 2, ty - m.h / 2)
  }
  const [ax, ay] = [146, SIZE.height - 46], [bx, by] = lie(bar.metres * bar.k, 0), [tx, ty] = lie(0, 5)
  shape([[ax, ay], [ax + bx, ay + by], [ax + bx + tx, ay + by + ty], [ax + tx, ay + ty]], INK.navy)
  say(ctx, { text: `${bar.metres} m`, font: TYPE.label, size: LEAST_TYPE }, ax + bx + 6, ay + by - 2)
  return { x: 26, y: SIZE.height - 98, w: 200, h: 88 }
}
