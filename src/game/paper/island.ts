/** The back of the Caldera folder. The survey locates every road and halt. The
 * engraver cuts the corners off the walls to fit the land, leaving the halts fixed. */
import type { IslePaper } from '../../contract/paper.ts'
import type { MapNightView, PenOnRoad } from '../../contract/way.ts'
import { forward, type Vec2 } from '../../core/geom/vec2.ts'
import { alongRoads } from '../../core/paper/isle.ts'
import { armsOnIsle, looksOnIsle, placeOnIsle } from '../../core/paper/onIsle.ts'
import { HEART_PIECES } from '../../core/view/firstPersonView.ts'
import { emblem } from '../../assets/looks/brochure/ui/emblem.ts'
import { brochure, FOLDS, SHEET_SHAPE } from './brochure.ts'
import { INK, TYPE, say, sizeOf, type Ctx, type Set as TypeSet } from './brochure/ink.ts'
import { gate, hatch, outline, shapeOf, stand } from './brochure/marks.ts'
import { boxesOf } from './labels.ts'
import { cross, line, ring, sketch, type Guess } from './ink.ts'
import { drawKit, scatter, type Box, type PrintedThing, type PrintedWord, type SheetContext, type SheetDrawing } from './sheet.ts'
import { landscape, symbol, village } from './islandLand.ts'

type Point = readonly [number, number]
type Area = IslePaper['areas'][number]
const M = SHEET_SHAPE.map
const K = 1 / 4
/** Where the island's own corner lies on the sheet, and a place of the sheet on the island. */
const X0 = 88, Z0 = 74
const at = (p: Vec2): Point => [X0 + K * p.x, Z0 + K * p.z]
const metresAt = ([x, y]: Point): Vec2 => ({ x: (x - X0) / K, z: (y - Z0) / K })

interface Site {
  readonly wall: readonly Point[]
  readonly entry: Point
  readonly name: Point
  readonly hall: Point
  readonly heart?: readonly [piece: string, x: number, y: number, width: number]
}

// Printer's coordinates within a 180 by 120 site. Each entrance is on the
// straight stretch by the real stop, even when the rest of that side recedes.
const SITES: Readonly<Record<string, Site>> = {
  aviary: {
    wall: [[10, 61], [33, 44], [33, 21], [60, 4], [100, 13], [131, 6], [171, 24], [176, 72], [153, 82], [135, 103], [111, 113], [63, 113], [22, 99]],
    entry: [90, 113],
    name: [82, 89],
    hall: [123, 47],
    heart: ['mast', 56, 46, 23],
  },
  high: {
    wall: [[3, 62], [44, 37], [76, 36], [97, 10], [150, 10], [178, 51], [160, 103], [115, 111], [55, 111], [12, 98]],
    entry: [90, 111],
    name: [90, 87],
    hall: [122, 47],
  },
  woods: {
    wall: [[6, 43], [16, 13], [67, 13], [77, 5], [126, 5], [164, 25], [162, 57], [177, 72], [160, 108], [125, 110], [61, 110], [16, 101], [16, 54]],
    entry: [90, 110],
    name: [89, 84],
    hall: [59, 46],
  },
  landing: {
    wall: [[16, 7], [69, 7], [80, 17], [119, 17], [132, 6], [170, 6], [170, 59], [160, 94], [149, 104], [92, 114], [16, 106]],
    entry: [30, 7],
    name: [91, 85],
    hall: [127, 45],
    heart: ['hotel', 68, 46, 48],
  },
  stables: {
    wall: [[8, 21], [47, 6], [97, 6], [111, 16], [163, 16], [170, 66], [159, 109], [65, 109], [47, 103], [19, 103], [8, 80]],
    entry: [8, 48],
    name: [87, 86],
    hall: [126, 48],
    heart: ['barn', 59, 48, 56],
  },
  hatchery: {
    wall: [[8, 27], [38, 5], [125, 5], [167, 23], [167, 68], [159, 68], [159, 105], [80, 105], [55, 102], [15, 102], [8, 82]],
    entry: [8, 60],
    name: [90, 85],
    hall: [126, 44],
    heart: ['nestHouse', 58, 53, 60],
  },
  safari: {
    wall: [[1, 64], [26, 7], [60, 7], [94, 21], [154, 9], [175, 35], [162, 62], [170, 98], [141, 111], [117, 105], [90, 105], [30, 113], [4, 90]],
    entry: [42, 7],
    name: [89, 84],
    hall: [120, 45],
    heart: ['lodge', 62, 47, 49],
  },
  townroad: {
    wall: [[9, 60], [10, 28], [43, 9], [130, 9], [152, 24], [174, 54], [161, 101], [132, 111], [50, 106], [9, 92]],
    entry: [90, 9],
    name: [90, 76],
    hall: [115, 40],
  },
  lake: {
    wall: [[7, 54], [40, 20], [67, 8], [110, 8], [165, 31], [174, 68], [144, 100], [63, 113], [13, 90]],
    entry: [90, 8],
    name: [87, 78],
    hall: [120, 43],
  },
}
const drawn = new WeakMap<Area, Site>()
/** A zone on its own squares: its wall along their outer sides, a little inside them, its gate where its road comes in, its name and its hall in the middle of the squares. */
function onSquares(a: Area, { squares, halt }: NonNullable<Area['on']>): Site {
  const inside = 3, has = new Set(squares.map((q) => `${q.x},${q.z}`)), m = 240, own = (x: number, z: number): boolean => has.has(`${x},${z}`)
  // Along the outer sides with the zone at the right hand, from one corner to the next.
  const next = new Map<string, Vec2>()
  for (const { x, z } of squares) {
    if (!own(x, z - m)) next.set(`${x},${z}`, { x: x + m, z })
    if (!own(x + m, z)) next.set(`${x + m},${z}`, { x: x + m, z: z + m })
    if (!own(x, z + m)) next.set(`${x + m},${z + m}`, { x, z: z + m })
    if (!own(x - m, z)) next.set(`${x},${z + m}`, { x, z })
  }
  const first = squares.reduce((p, q) => (q.z < p.z || (q.z === p.z && q.x < p.x) ? q : p)), ring: Vec2[] = [first]
  for (let p = next.get(`${first.x},${first.z}`)!; (p.x !== first.x || p.z !== first.z) && ring.length < 24; p = next.get(`${p.x},${p.z}`)!) ring.push(p)
  const local = (p: Vec2): Point => [K * (p.x - a.at.x), K * (p.z - a.at.z)]
  const wall = ring.map((p, i): Point => {
    const [u, v] = [ring[(i + ring.length - 1) % ring.length]!, ring[(i + 1) % ring.length]!], [x, y] = local(p), into = (d: Vec2): Vec2 => ({ x: -Math.sign(d.z), z: Math.sign(d.x) }), [q, r] = [into({ x: p.x - u.x, z: p.z - u.z }), into({ x: v.x - p.x, z: v.z - p.z })]
    return [x + inside * Math.sign(q.x + r.x), y + inside * Math.sign(q.z + r.z)]
  })
  const mids = squares.map((q) => local({ x: q.x + m / 2, z: q.z + m / 2 })), wide = [...mids].sort((p, q) => q[1] - p[1] || p[0] - q[0]), low = wide.filter((p) => p[1] === wide[0]![1])
  const name: Point = [low.reduce((n, p) => n + p[0], 0) / low.length, wide[0]![1] + 14], hall = mids.reduce((p, q) => (Math.hypot(q[0] - name[0], q[1] - name[1]) > Math.hypot(p[0] - name[0], p[1] - name[1]) ? q : p))
  const h = SITES[a.kind]?.heart
  return { wall, entry: local(halt), name, hall: [hall[0] + (mids.length > 1 ? 0 : 16), hall[1] - 6], ...(h ? { heart: [h[0], hall[0] - 16, hall[1] - 4, Math.min(h[3], 34)] as const } : {}) }
}
function siteOf(a: Area): Site {
  if (a.on === undefined) return SITES[a.kind] ?? SITES.high!
  let s = drawn.get(a)
  if (s === undefined) drawn.set(a, (s = onSquares(a, a.on)))
  return s
}
const point = (a: Area, [u, v]: Point): Point => {
  const [x, y] = at(a.at)
  return [x + u, y + v]
}
const hallAt = (a: Area): Point => point(a, siteOf(a).hall)
// The last few metres of the east road finish at the gate, short of town.
function townGate(isle: IslePaper): Point {
  let east: Vec2 | undefined
  for (const road of isle.roads) for (const p of road) if (!east || p.x > east.x) east = p
  return at(east ?? { x: isle.town.x - 160, z: isle.town.z })
}

function centred(ctx: Ctx, set: TypeSet, [x, y]: Point): Box {
  const { w, h } = sizeOf(ctx, set)
  return say(ctx, set, x - w / 2, y - h / 2)
}

function caption(ctx: Ctx, a: Area): { set: TypeSet; box: Box } {
  const mid = point(a, siteOf(a).name)
  const type = a.own
    ? { text: a.name, font: TYPE.name, size: 22, halo: INK.cream }
    : { text: a.name, font: TYPE.slant, size: 17, ink: '#314e40', halo: INK.grassLight }
  const width = a.kind === 'safari' ? 138 : 132
  const set = { ...type, size: Math.min(type.size, (type.size * width) / sizeOf(ctx, type).w) }
  const { w, h } = sizeOf(ctx, set)
  return { set, box: { x: mid[0] - w / 2, y: mid[1] - h / 2, w, h } }
}

function wall(ctx: Ctx, points: readonly Point[]): void {
  outline(ctx, points)
  ctx.lineJoin = 'round'
  ctx.strokeStyle = INK.navy
  ctx.lineWidth = 3.4
  ctx.stroke()
  ctx.strokeStyle = INK.rock[0]
  ctx.lineWidth = 1.35
  ctx.stroke()
  ctx.fillStyle = INK.navy
  for (const [x, y] of points) ctx.fillRect(x - 2.2, y - 2.2, 4.4, 4.4)
}

function entrance(ctx: Ctx, [x, y]: Point, west: boolean): void {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(1.25, 1.25)
  gate(ctx, [0, 0], west ? [-1, 0] : [0, -1], 'guests')
  ctx.restore()
}

function road(ctx: Ctx): void {
  ctx.lineJoin = 'round'
  for (const [width, colour] of [
    [15, INK.navy],
    [10.8, INK.path],
  ] as const) {
    ctx.lineWidth = width
    ctx.strokeStyle = colour
    ctx.stroke()
  }
  ctx.setLineDash([5, 5])
  ctx.lineWidth = 1.35
  ctx.strokeStyle = INK.lane
  ctx.stroke()
  ctx.setLineDash([])
}

function roads(ctx: Ctx, isle: IslePaper): void {
  ctx.save()
  ctx.lineCap = 'round'
  ctx.beginPath()
  for (const r of isle.roads) {
    if (r.length < 2) continue
    const p = r.map(at)
    // Let the ends of the printed spurs reach the new wall. An unbuilt site
    // simply has a round end to its road, out in the grass.
    for (const i of [0, p.length - 1]) {
      const [x, y] = p[i]!
      for (const a of isle.areas) {
        if (!a.own) continue
        const e = point(a, siteOf(a).entry)
        if (Math.hypot(x - e[0], y - e[1]) < 12) p[i] = e
      }
    }
    ctx.moveTo(...p[0]!)
    for (let i = 1; i < p.length - 1; i++) {
      const v = r[i]!
      const fork = isle.roads.some((s) => s !== r && s.some((q) => q.x === v.x && q.z === v.z))
      if (fork) ctx.lineTo(...p[i]!)
      else ctx.arcTo(...p[i]!, ...p[i + 1]!, 10)
    }
    ctx.lineTo(...p[p.length - 1]!)
  }
  road(ctx)
  ctx.restore()
  for (const a of isle.areas)
    if (a.own) {
      const e = siteOf(a).entry
      entrance(ctx, point(a, e), e[0] < 10)
    }
}

function wheel(ctx: Ctx, [x, y]: Point, r: number): Box {
  ctx.beginPath()
  ctx.arc(x, y, r + 3, 0, 2 * Math.PI)
  ctx.fillStyle = INK.cream
  ctx.fill()
  return hatch(ctx, [x, y], r)
}

/** R414: a hall with a way of its own has no printed wheel, but a clearing for what his pen draws there. */
function bare(ctx: Ctx, [x, y]: Point, r: number): Box {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, 2 * Math.PI)
  ctx.fillStyle = INK.cream
  ctx.fill()
  return { x: x - r, y: y - r, w: 2 * r, h: 2 * r }
}

/** A picture is centred in its clearing. Measure its projected height too,
 * particularly for the mast and the gate, both easy to print very tall. */
function heart(c: SheetContext, a: Area): Box | undefined {
  const h = siteOf(a).heart
  if (!h) return
  const [what, u, v, width] = h
  const of = { asset: 'building.heart' as const, variant: HEART_PIECES.indexOf(what), turn: 28, pitch: 38 }
  const pos = point(a, [a.hall ? u : u + 17, v])
  const ctx = c.ctx
  ctx.beginPath()
  ctx.ellipse(pos[0] + 2, pos[1] + width * 0.21, width * 0.5, width * 0.11, -0.12, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(85,54,25,.22)'
  ctx.fill()
  const w = Math.min(width, 47 / shapeOf(c, of))
  const part = (p: Point, size: number) => stand(c, of, p, size, { middle: true, line: 1.2 })
  const [x, y] = pos
  if (what === 'mast') {
    ctx.beginPath()
    for (const offset of [0, 5, 10]) {
      ctx.moveTo(x, y - 17 + offset)
      ctx.quadraticCurveTo(x + 14, y - 8 + offset, x + 26, y - 13 + offset)
    }
    ctx.lineWidth = 1.2
    ctx.strokeStyle = INK.navy
    ctx.stroke()
    return boxesOf([part([x + 26, y + 2], w * 0.89), part(pos, w)])
  }
  if (what === 'nestHouse') {
    const silo = { ...of, variant: HEART_PIECES.indexOf('silo') }
    const tower = stand(c, silo, [x + 21, y - 21], Math.min(23, 27 / shapeOf(c, silo)), { middle: true })
    return boxesOf([tower, part(pos, w)])
  }
  return part(pos, w)
}

function portal(c: SheetContext, p: Point, width: number): Box {
  // The kit's survey variant keeps the striped leaves legible at this scale.
  const of = { asset: 'gate.containment' as const, variant: 81, turn: 42, pitch: 33, clip: 'closed' as const }
  return stand(c, of, p, Math.min(width, (width * 0.91) / shapeOf(c, of)), { middle: true })
}

function town(c: SheetContext, isle: IslePaper, words: PrintedWord[], things: PrintedThing[]): void {
  const { ctx } = c
  const [x, y] = townGate(isle),
    [tx, ty] = at(isle.town)
  const key = 'townGate'
  village(ctx, [tx, ty])
  things.push(
    { key: 'town', what: 'place', box: { x: tx + 9, y: ty - 69, w: 27, h: 44 } },
    { key: 'town', what: 'place', box: { x: tx - 12, y: ty - 25, w: 66, h: 39 } },
  )
  things.push({ key, what: 'gate', box: portal(c, [x - 2, y], 48) })
  const set = { text: 'Town gate', font: TYPE.name, size: 18, ink: INK.cream }
  const { w, h } = sizeOf(ctx, set)
  ctx.beginPath()
  ctx.roundRect(x - 8 - w / 2 - 6, y - 40 - h / 2 - 5, w + 12, h + 10, 3)
  ctx.fillStyle = INK.navy
  ctx.fill()
  ctx.beginPath()
  ctx.roundRect(x - 8 - w / 2 - 4.4, y - 40 - h / 2 - 3.4, w + 8.8, h + 6.8, 2)
  ctx.strokeStyle = INK.cream
  ctx.lineWidth = 0.8
  ctx.stroke()
  words.push({ of: key, text: set.text, box: centred(ctx, set, [x - 8, y - 40]) })
  words.push({ of: 'town', text: 'Town', box: centred(ctx, { text: 'Town', font: TYPE.name, size: 23, halo: INK.cream }, [tx + 21, ty + 32]) })
}

function border(ctx: Ctx): void {
  const { x, y, w, h } = M
  ctx.lineJoin = 'miter'
  ctx.strokeStyle = INK.navy
  ctx.lineWidth = 3.4
  ctx.strokeRect(x, y, w, h)
  ctx.strokeStyle = INK.rock[0]
  ctx.lineWidth = 1.3
  ctx.strokeRect(x, y, w, h)
  ctx.strokeStyle = INK.navy
  ctx.lineWidth = 5.6
  ctx.strokeRect(x - 9, y - 9, w + 18, h + 18)
  ctx.fillStyle = INK.cream
  const bar = 250 * K
  for (let i = 0; i < w; i += 2 * bar) for (const b of [y - 11, y + h + 7]) ctx.fillRect(x + i, b, Math.min(bar, w - i), 4)
  for (let i = 0; i < h; i += 2 * bar) for (const b of [x - 11, x + w + 7]) ctx.fillRect(b, y + i, 4, Math.min(bar, h - i))
}

function panel(c: SheetContext, isle: IslePaper): void {
  const { ctx } = c,
    x = M.x + M.w + 16,
    mid = x + 80
  for (const [d, ink] of [
    [0, INK.navy],
    [2.4, INK.red],
    [4.6, INK.gold],
  ] as const) {
    ctx.beginPath()
    ctx.roundRect(x + d, 18 + d, 160 - 2 * d, 98 - 2 * d, 6 - d * 0.6)
    if (ink === INK.gold) {
      ctx.lineWidth = 1
      ctx.strokeStyle = ink
      ctx.stroke()
    } else {
      ctx.fillStyle = ink
      ctx.fill()
    }
  }
  drawKit(ctx, emblem[96], mid - 21, 26, 42)
  centred(ctx, { text: 'CALDERA', font: TYPE.name, size: 27, track: 1.2, ink: INK.cream }, [mid, 81])
  centred(ctx, { text: 'RESERVE', font: TYPE.name, size: 12, track: 5, ink: INK.gold }, [mid + 2.5, 100])
  centred(ctx, { text: 'THE ISLAND', font: TYPE.name, size: 23, track: 1 }, [mid, 139])
  ctx.fillStyle = INK.navy
  ctx.fillRect(x + 3, 155, 154, 1.3)
  let y = 175
  const row = (text: string, draw: (p: Point) => void, font: string = TYPE.label): void => {
    ctx.save()
    draw([x + 20, y])
    ctx.restore()
    const s = { text, font, size: 14 }
    say(ctx, s, x + 45, y - sizeOf(ctx, s).h / 2)
    y += 26
  }
  if (isle.areas.some((a) => a.hall)) row("Keepers' hall", (p) => wheel(ctx, p, 10))
  row('Island road', ([a, b]) => {
    ctx.beginPath()
    ctx.moveTo(a - 17, b)
    ctx.lineTo(a + 17, b)
    road(ctx)
  })
  row('Area entrance', (p) => entrance(ctx, p, false))
  row('Your areas', ([a, b]) => {
    ctx.fillStyle = INK.grassLight
    ctx.fillRect(a - 15, b - 7, 30, 14)
    wall(ctx, [
      [a - 15, b - 7],
      [a + 15, b - 7],
      [a + 15, b + 7],
      [a - 15, b + 7],
    ])
  })
  if (isle.areas.some((a) => !a.own)) row('Wild land', (p) => symbol(c, p, 'wild'), TYPE.slant)
  row('Town gate', (p) => portal(c, p, 26))
  ctx.fillStyle = INK.track
  ctx.fillRect(x + 3, y - 12, 154, 1)
  y += 9
  for (const [land, text] of [
    ['shore', 'Shore'],
    ['meadow', 'Meadow'],
    ['plain', 'Open plain'],
    ['cliff', 'Cliffs'],
    ['high', 'High land'],
    ['forest', 'Forest'],
  ] as const) {
    if (isle.areas.some((a) => a.land === land)) row(text, (p) => symbol(c, p, land))
  }
  const nx = x + 20,
    ny = 517
  ctx.beginPath()
  ctx.arc(nx, ny, 13, 0, 2 * Math.PI)
  ctx.fillStyle = INK.cream
  ctx.fill()
  ctx.strokeStyle = INK.navy
  ctx.lineWidth = 1.3
  ctx.stroke()
  for (const [dx, ink] of [
    [-6, INK.red],
    [6, INK.navy],
  ] as const) {
    outline(ctx, [
      [nx, ny - 11],
      [nx + dx, ny + 9],
      [nx, ny + 5],
    ])
    ctx.fillStyle = ink
    ctx.fill()
  }
  centred(ctx, { text: 'N', font: TYPE.name, size: 12 }, [nx, ny - 20])
  // A printer's ornament below the key, outside the survey.
  const dino = { asset: 'animal.diplodocus' as const, turn: 90, pitch: 0, clip: 'idle' as const }
  const aspect = shapeOf(c, dino),
    wide = Math.min(99, 41 / aspect)
  ctx.beginPath()
  ctx.ellipse(x + 97, 529, wide * 0.38, 2.5, 0, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(100,65,26,.22)'
  ctx.fill()
  stand(c, dino, [x + 97, 528 - (wide * aspect) / 2], wide, { middle: true, line: 1 })
  const bar = 250 * K
  ctx.fillStyle = INK.navy
  ctx.fillRect(x + 3, 554, bar * 2, 4.6)
  ctx.fillStyle = INK.cream
  ctx.fillRect(x + 3.8, 554.8, bar - 1.6, 3)
  for (const [text, off] of [
    ['0', 6],
    ['250', bar + 3],
    ['500 m', bar * 2 - 7],
  ] as const)
    centred(ctx, { text, font: TYPE.label, size: 11 }, [x + off, 546])
}

// The back shows the same creases and the cup stain from the front, reversed.
// A lighter impression here. Batch the fibres and rubbed folds into single
// strokes to leave time for the wooded slopes and the second side's pictures.
function reverseWear(ctx: Ctx): void {
  const { width, height } = SHEET_SHAPE,
    next = scatter(1993)
  // The yellow edge fades into bare paper. Only the margins take this wash.
  for (const [start, end] of [[0, 203], [width, width - 203]] as const) {
    const aged = ctx.createLinearGradient(start, 0, end, 0)
    aged.addColorStop(0, 'rgba(159,101,14,.14)')
    aged.addColorStop(1, 'rgba(159,101,14,0)')
    ctx.fillStyle = aged
    ctx.fillRect(start, 0, end - start, height)
  }
  ctx.strokeStyle = 'rgba(96,70,30,.11)'
  ctx.lineWidth = 0.38
  ctx.beginPath()
  for (let i = 0; i < 1300; i++) {
    const x = next() * width,
      y = next() * height
    ctx.moveTo(x, y)
    ctx.lineTo(x + next() * 3 - 1.5, y + next() * 3 - 1.5)
  }
  ctx.stroke()
  for (const [dx, ink] of [
    [0, 'rgba(250,241,214,.35)'],
    [0.9, 'rgba(110,84,44,.17)'],
  ] as const) {
    ctx.strokeStyle = ink
    ctx.lineWidth = 0.78
    ctx.beginPath()
    for (const x of FOLDS.across) {
      ctx.moveTo(x + dx, 0)
      ctx.lineTo(x + dx, height)
    }
    for (const y of FOLDS.down) {
      ctx.moveTo(0, y + dx)
      ctx.lineTo(width, y + dx)
    }
    ctx.stroke()
  }
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = 'rgba(122,74,28,.11)'
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.arc(width - 902 + i * 0.54, 556 - i * 0.47, 35 + i, 0.2 + i * 0.22, 5.84 + next())
    ctx.stroke()
  }
}

export const islandSheet = (isle: IslePaper): SheetDrawing => ({
  shape: SHEET_SHAPE,
  faces: brochure.faces,
  draw(c) {
    const { ctx } = c,
      words: PrintedWord[] = [],
      things: PrintedThing[] = []
    ctx.save()
    ctx.fillStyle = INK.paper
    ctx.fillRect(0, 0, SHEET_SHAPE.width, SHEET_SHAPE.height)
    // Kit pictures are about twice their printed size at 2048, nearly
    // pixel for pixel on the large sheet. One bilinear sample covers the dot.
    ctx.imageSmoothingQuality = 'low'
    ctx.save()
    ctx.beginPath()
    ctx.rect(M.x, M.y, M.w, M.h)
    ctx.clip()
    ctx.lineJoin = 'round'
    landscape(c, isle, at)
    for (const a of isle.areas) {
      if (a.own) wall(ctx, siteOf(a).wall.map((p) => point(a, p)))
    }
    roads(ctx, isle)
    for (const a of isle.areas) {
      const key = 'area:' + a.id
      const pic = a.own ? heart(c, a) : undefined
      if (pic) things.push({ key, what: 'building', box: pic })
      if (a.hall) things.push({ key, what: 'hatch', box: a.way === undefined ? wheel(ctx, hallAt(a), 13) : bare(ctx, hallAt(a), 18) })
      const { set, box } = caption(ctx, a)
      words.push({ of: key, text: a.name, box: say(ctx, set, box.x, box.y) })
    }
    town(c, isle, words, things)
    ctx.restore()
    border(ctx)
    panel(c, isle)
    reverseWear(ctx)
    ctx.restore()
    return { words, things }
  },
})

/** The way by the roads from one of the areas to another, or to the town: out by its gate, along them, in by the other's. */
function gateToGate(sheet: IslePaper, from: string, to: string): readonly Point[] {
  const [a, b] = [from, to].map((id) => sheet.areas.find((q) => q.id === id))
  if (!a || (!b && to !== 'town')) return []
  const out = point(a, siteOf(a).entry), into = b ? point(b, siteOf(b).entry) : townGate(sheet)
  return [out, ...alongRoads([...sheet.roads, ...sheet.between], metresAt(out), metresAt(into)).map(at), into]
}

const armsOf = new WeakMap<PenOnRoad['lines'], ReturnType<typeof armsOnIsle>>()
/** R354, 152: about where he is on a road, in the pen's own hand (ink.ts drawGuess). Its ring holds the place he stands on, however wide it is; its fan the way he faces. Null in an area. */
export function guessOnIsle({ sheet, pen }: NonNullable<MapNightView['isle']>): Guess | null {
  if (pen === undefined) return null
  let arms = armsOf.get(pen.lines)
  if (arms === undefined) armsOf.set(pen.lines, (arms = armsOnIsle(pen.lines, pen.fork, pen.to.map((to) => gateToGate(sheet, pen.from, to).map(metresAt)))))
  const { at: p, scale, off: aside } = placeOnIsle(arms, pen.at), [x, y] = at(p), away = aside * scale * K
  const r = Math.max(PEN.least, pen.radius * scale * K, pen.knows === true ? 0 : away * PEN.away), off = pen.share * r
  return {
    x: x + Math.cos(pen.angle) * off, y: y + Math.sin(pen.angle) * off, r, facing: looksOnIsle(arms, pen.at, forward(pen.yaw)), half: pen.halfAngle,
    ...(away > PEN.verge && pen.knows !== true ? { says: PEN.says } : {}),
  }
}
/**
 * The ring is never drawn smaller than `least`, sheet units; off the road it is at least so great a share as wide as it lies off it. R386: farther off it than the `verge` the print has beside its
 * roads, where it has no word for the land he is on, his pen says so.
 */
const PEN = { least: 9, away: 0.4, verge: 18, says: 'somewhere here' } as const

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

export function drawIsleMarks(ctx: Ctx, { sheet, done, came }: NonNullable<MapNightView['isle']>): void {
  ctx.save()
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, SHEET_SHAPE.width, SHEET_SHAPE.height)
  const halls = sheet.areas.filter((a) => a.hall)
  if (came.length > 1) {
    // His pen skips over names and the wheels of other halls as it goes across the island.
    ctx.save()
    ctx.beginPath()
    ctx.rect(M.x, M.y, M.w, M.h)
    for (const a of sheet.areas) {
      const { x, y, w, h } = caption(ctx, a).box
      ctx.rect(x - 3, y - 3, w + 6, h + 6)
    }
    for (const a of halls) {
      const [x, y] = hallAt(a)
      ctx.moveTo(x + 20, y)
      ctx.arc(x, y, 20, 0, 2 * Math.PI)
    }
    ctx.clip('evenodd')
    for (let i = 1; i < came.length; i++) {
      const a = halls.find((q) => q.id === came[i - 1]),
        b = halls.find((q) => q.id === came[i])
      if (!a || (!b && came[i] !== 'town')) continue
      // Out by the gate of the one, along the roads, in by the gate of the other, and not across what lies between.
      const way = [hallAt(a), ...gateToGate(sheet, a.id, b?.id ?? 'town'), ...(b ? [hallAt(b)] : [])]
      for (let k = 1; k < way.length; k++) line(ctx, way[k - 1]!, way[k]!, 39 + 7 * i + k)
      // In the town at last, all of it is struck out behind him (R374; far-6, 231).
      if (came.at(-1) === 'town') for (const [k, [x, y]] of strokesOn(way).entries()) cross(ctx, x, y, 7, 11 * i + k)
    }
    ctx.restore()
  }
  for (const a of halls) {
    const [x, y] = hallAt(a),
      struck = done.includes(a.id)
    // R414: what way leads down to it, where that is no pen's hatch.
    if (a.way !== undefined) sketch(ctx, x, y, 14.5, a.way, a.at.x + 3 * a.at.z, struck)
    ring(ctx, x, y, a.way === undefined ? 21.5 : 23.5, a.at.x + a.at.z, struck)
    if (struck) cross(ctx, x, y, 19, a.at.x)
  }
  ctx.restore()
}
/** What those marks hang on: drawn again only when this changes. */
export const isleMarksKey = ({ done, came }: NonNullable<MapNightView['isle']>): string => `isle:${done.join()}:${came.join()}`
