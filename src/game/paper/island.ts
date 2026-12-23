/**
 * The second sheet of the paper map (R342), printed on the back of the first in the same inks: the island in its sea, his areas by their names with a
 * keepers' wheel where each has a hall, the roads, the town and its gate. What he has put on it (`drawIsleMarks`) is in the same blue ballpoint: a ring
 * round each hall he has still to sound, a cross through one that is done, and the way he has come.
 */
import type { IslePaper } from '../../contract/paper.ts'
import type { MapNightView } from '../../contract/way.ts'
import type { Vec2 } from '../../core/geom/vec2.ts'
import { HEART_PIECES } from '../../core/view/firstPersonView.ts'
import { emblem } from '../../assets/looks/brochure/ui/emblem.ts'
import { SHEET_SHAPE, FOLDS, brochure } from './brochure.ts'
import { INK, TYPE, say, sizeOf, type Ctx } from './brochure/ink.ts'
import { hatch, stand } from './brochure/marks.ts'
import { wear } from './brochure/wear.ts'
import { cross as crossed, line as penLine, ring as penRing } from './ink.ts'
import { drawKit, scatter, type Box, type Printed, type PrintedThing, type PrintedWord, type SheetContext, type SheetDrawing } from './sheet.ts'

type Point = readonly [number, number]
const M = SHEET_SHAPE.map
/** The piece of the sea that is on the sheet: its north-west corner and its width, metres of the island. */
const SEA = { x: -190, z: -260, w: 3330 }
const K = M.w / SEA.w
const at = (p: Vec2): Point => [M.x + (p.x - SEA.x) * K, M.y + (p.z - SEA.z) * K]

/** The ground each kind of country is printed in, and its edge. */
const LAND: Readonly<Record<IslePaper['areas'][number]['land'], readonly [string, string]>> = {
  shore: ['#d8e9b1', '#a9bf74'], meadow: ['#cfe2a4', '#a5b96e'], plain: ['#f0dfa0', '#c9ae62'], cliff: ['#dcd9b4', '#a9a071'], high: ['#c9ddb4', '#93a878'], forest: ['#a9cf88', '#76a25e'],
}
/** What stands for an area: the largest thing of its heart, as the first sheet prints it. */
const STANDS: Readonly<Record<string, { readonly what: string; readonly turn: number; readonly wide: number }>> = {
  landing: { what: 'hotel', turn: 28, wide: 46 }, stables: { what: 'barn', turn: 28, wide: 50 }, safari: { what: 'lodge', turn: 28, wide: 50 }, aviary: { what: 'mast', turn: 20, wide: 26 }, hatchery: { what: 'nestHouse', turn: 28, wide: 48 },
}

/** The island's edge: round every area and every road, as far out as the land goes, and never the same twice along it. */
function coast(isle: IslePaper): Point[] {
  const next = scatter(4021), mid = { x: 1440, z: 820 }
  const points: Vec2[] = [...isle.areas.flatMap((a) => [[0, 0], [1, 0], [1, 1], [0, 1]].map(([i, j]) => ({ x: a.at.x + i! * isle.size.x, z: a.at.z + j! * isle.size.z }))), { x: isle.town.x + 170, z: isle.town.z - 150 }, { x: isle.town.x + 170, z: isle.town.z + 170 }]
  const n = 96
  const out = Array.from({ length: n }, (_, i): Point => {
    const a = (i / n) * Math.PI * 2, d = { x: Math.cos(a), z: Math.sin(a) * 0.72 }
    const far = Math.max(...points.map((p) => { const [x, z] = [p.x - mid.x, p.z - mid.z], along = x * d.x + z * d.z, off = Math.abs(x * d.z - z * d.x); return along - off * 0.42 }))
    const reach = far / (d.x * d.x + d.z * d.z) + 60 + 42 * Math.sin(i * 0.9) + 26 * Math.sin(i * 2.3 + 1) + 20 * next()
    return at({ x: mid.x + d.x * reach, z: mid.z + d.z * reach })
  })
  return out
}
function closed(ctx: Ctx, p: readonly Point[]): void {
  ctx.beginPath()
  p.forEach((q, i) => { const r = p[(i + 1) % p.length]!, m: Point = [(q[0] + r[0]) / 2, (q[1] + r[1]) / 2]; if (i === 0) { const l = p[p.length - 1]!; ctx.moveTo((l[0] + q[0]) / 2, (l[1] + q[1]) / 2) } ctx.quadraticCurveTo(q[0], q[1], m[0], m[1]) })
  ctx.closePath()
}

/** The way of a road on the sheet, its corners rounded. */
function way(ctx: Ctx, road: readonly Vec2[]): void {
  const p = road.map(at)
  ctx.beginPath()
  ctx.moveTo(...p[0]!)
  for (let i = 1; i + 1 < p.length; i++) ctx.arcTo(...p[i]!, ...p[i + 1]!, 9)
  ctx.lineTo(...p[p.length - 1]!)
}

export const islandSheet = (isle: IslePaper): SheetDrawing => ({
  shape: SHEET_SHAPE,
  faces: brochure.faces,
  draw(c) {
    const { ctx } = c, words: PrintedWord[] = [], things: PrintedThing[] = []
    ctx.fillStyle = INK.paper
    ctx.fillRect(0, 0, SHEET_SHAPE.width, SHEET_SHAPE.height)
    ctx.save()
    ctx.beginPath()
    ctx.rect(M.x, M.y, M.w, M.h)
    ctx.clip()
    sea(ctx, coast(isle))
    for (const a of isle.areas) ground(c, isle, a)
    for (const [width, ink] of [[9.4, INK.navy], [6.6, INK.cream]] as const) for (const r of isle.roads) { way(ctx, r); ctx.lineWidth = width; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = ink; ctx.stroke() }
    for (const r of isle.roads) { way(ctx, r); ctx.setLineDash([5, 5]); ctx.lineWidth = 0.9; ctx.strokeStyle = '#c9b98f'; ctx.stroke(); ctx.setLineDash([]) }
    trees(c, isle)
    for (const a of isle.areas) if (a.own) things.push({ key: `area:${a.id}`, what: 'building', box: heart(c, isle, a) })
    town(c, isle)
    for (const a of isle.areas) words.push(name(ctx, isle, a))
    ctx.restore()
    border(ctx)
    panel(c, isle)
    wear(ctx, SHEET_SHAPE.width, SHEET_SHAPE.height, FOLDS, { x: 172, y: 96, r: 30 })
    return { words, things } satisfies Printed
  },
})

function sea(ctx: Ctx, edge: readonly Point[]): void {
  ctx.fillStyle = INK.water
  ctx.fillRect(M.x, M.y, M.w, M.h)
  // Waves, short and in rows, and the shallows round the shore.
  const next = scatter(77)
  ctx.strokeStyle = INK.waterLight
  ctx.lineWidth = 1.3
  for (let y = M.y + 14, j = 0; y < M.y + M.h; y += 17, j++) for (let x = M.x + (j % 2) * 23 + next() * 16; x < M.x + M.w; x += 46 + next() * 22) { ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 4, y - 4, x + 8, y); ctx.quadraticCurveTo(x + 12, y + 3, x + 16, y - 1); ctx.stroke() }
  for (const [width, ink] of [[34, '#a9dcd6'], [18, '#c4e9e2'], [7, '#f2e2ab'], [2.2, INK.navy]] as const) { closed(ctx, edge); ctx.lineWidth = width; ctx.lineJoin = 'round'; ctx.strokeStyle = ink; ctx.stroke() }
  closed(ctx, edge)
  ctx.fillStyle = '#dcebb8'
  ctx.fill()
}

const boxOf = (isle: IslePaper, a: IslePaper['areas'][number]): Box => { const [x, y] = at(a.at); return { x, y, w: isle.size.x * K, h: isle.size.z * K } }

function ground(c: SheetContext, isle: IslePaper, a: IslePaper['areas'][number]): void {
  const { ctx } = c, b = boxOf(isle, a), [ink, edge] = LAND[a.land]
  ctx.beginPath()
  ctx.roundRect(b.x, b.y, b.w, b.h, a.own ? 5 : 22)
  ctx.fillStyle = ink
  ctx.fill()
  if (a.own) {
    // His: walled, as the first sheet has the park's own wall.
    ctx.strokeStyle = INK.navy
    ctx.lineWidth = 3
    ctx.stroke()
    ctx.strokeStyle = INK.gold
    ctx.lineWidth = 1.1
    ctx.stroke()
  } else {
    ctx.setLineDash([4, 5])
    ctx.strokeStyle = edge
    ctx.lineWidth = 1.2
    ctx.stroke()
    ctx.setLineDash([])
  }
  if (a.id === 'lake') {
    ctx.beginPath()
    ctx.ellipse(b.x + b.w * 0.52, b.y + b.h * 0.42, b.w * 0.34, b.h * 0.25, -0.12, 0, Math.PI * 2)
    ctx.fillStyle = INK.water
    ctx.fill()
    ctx.strokeStyle = INK.waterLine
    ctx.lineWidth = 1.6
    ctx.stroke()
  }
}

function trees(c: SheetContext, isle: IslePaper): void {
  const next = scatter(911), spots: Point[] = []
  for (const a of isle.areas) {
    const b = boxOf(isle, a), n = a.land === 'forest' ? 17 : a.land === 'high' ? 8 : a.own ? 4 : 7
    for (let i = 0; i < n; i++) { const e = next() < 0.5; spots.push([b.x + 9 + (e ? next() * (b.w - 18) : next() < 0.5 ? 4 : b.w - 22), b.y + 16 + (e ? (next() < 0.5 ? 2 : b.h - 26) : next() * (b.h - 24))]) }
  }
  const near = (p: Point): boolean => isle.roads.some((r) => r.map(at).some((q, i, l) => { const s = l[i + 1]; if (!s) return false; const [dx, dy] = [s[0] - q[0], s[1] - q[1]], t = Math.max(0, Math.min(1, ((p[0] - q[0]) * dx + (p[1] - 4 - q[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - q[0] - dx * t, p[1] - 4 - q[1] - dy * t) < 12 }))
  for (const p of spots.sort((a, b) => a[1] - b[1])) if (!near(p)) stand(c, { asset: next() < 0.3 ? 'plant.areca' : 'plant.sea-almond', pitch: 35 }, p, 11, { line: 0.7 })
}

/** Its heart and, where the night has a hall to sound in it, the keepers' wheel. */
function heart(c: SheetContext, isle: IslePaper, a: IslePaper['areas'][number]): Box {
  const b = boxOf(isle, a), s = STANDS[a.id], foot: Point = [b.x + b.w * 0.3, b.y + b.h * 0.6]
  const box = s === undefined ? { x: foot[0] - 14, y: foot[1] - 14, w: 28, h: 14 } : stand(c, { asset: 'building.heart', variant: HEART_PIECES.indexOf(s.what), turn: s.turn, pitch: 38 }, foot, s.wide, { line: 1 })
  if (a.hall) hatch(c.ctx, hallAt(isle, a), 9)
  return box
}
const hallAt = (isle: IslePaper, a: IslePaper['areas'][number]): Point => { const b = boxOf(isle, a); return [b.x + b.w * 0.7, b.y + b.h * 0.42] }

function name(ctx: Ctx, isle: IslePaper, a: IslePaper['areas'][number]): PrintedWord {
  const b = boxOf(isle, a), set = a.own ? { text: a.name, font: TYPE.name, size: 17, halo: INK.cream } : { text: a.name, font: TYPE.slant, size: 13, ink: '#5c6b52', halo: LAND[a.land][0] }
  const { w, h } = sizeOf(ctx, set)
  return { text: a.name, of: `area:${a.id}`, box: say(ctx, set, b.x + (b.w - w) / 2, b.y + b.h - h - (a.own ? 10 : b.h * 0.34)) }
}

/** The town past its gate: roofs, a church, and the wall the road goes through. */
function town(c: SheetContext, isle: IslePaper): void {
  const { ctx } = c, [x, y] = at(isle.town), next = scatter(31)
  const houses = Array.from({ length: 17 }, (_, i): Point => [x - 34 + (i % 5) * 15 + next() * 6, y - 26 + Math.floor(i / 5) * 15 + next() * 5]).sort((a, b) => a[1] - b[1])
  for (const [i, [hx, hy]] of houses.entries()) {
    const w = 9 + next() * 4
    ctx.fillStyle = INK.navy
    ctx.fillRect(hx - 0.8, hy - 6.8, w + 1.6, 8.6)
    ctx.fillStyle = INK.cream
    ctx.fillRect(hx, hy - 6, w, 7)
    ctx.beginPath(); ctx.moveTo(hx - 1.8, hy - 5.6); ctx.lineTo(hx + w / 2, hy - 11.6); ctx.lineTo(hx + w + 1.8, hy - 5.6); ctx.closePath()
    ctx.fillStyle = i % 3 === 0 ? INK.red : '#c9553f'
    ctx.fill()
    ctx.strokeStyle = INK.navy
    ctx.lineWidth = 0.9
    ctx.stroke()
  }
  stand(c, { asset: 'gate.containment', turn: 90, pitch: 35, clip: 'closed' }, [x - 62, y + 5], 25)
  const plate = { text: 'Town gate', font: TYPE.name, size: 12.5, ink: INK.cream }, m = sizeOf(ctx, plate), px = x - 62 - m.w / 2, py = y - 30
  ctx.beginPath(); ctx.roundRect(px - 4, py - 4, m.w + 8, m.h + 8, 2.6); ctx.fillStyle = INK.navy; ctx.fill()
  say(ctx, plate, px, py)
  const t = { text: 'Town', font: TYPE.name, size: 16, halo: '#dcebb8' }
  say(ctx, t, x - sizeOf(ctx, t).w / 2, y + 40)
}

function border(ctx: Ctx): void {
  ctx.strokeStyle = INK.navy
  ctx.lineWidth = 3.4
  ctx.strokeRect(M.x, M.y, M.w, M.h)
  ctx.lineWidth = 1.1
  ctx.strokeRect(M.x - 7, M.y - 7, M.w + 14, M.h + 14)
}

function panel(c: SheetContext, isle: IslePaper): void {
  const { ctx } = c, x = M.x + M.w + 16, w = SHEET_SHAPE.width - x - 18, mid = x + w / 2
  ctx.beginPath(); ctx.roundRect(x, 18, w, 118, 6); ctx.fillStyle = INK.navy; ctx.fill()
  ctx.beginPath(); ctx.roundRect(x + 4.6, 22.6, w - 9.2, 108.8, 3.2); ctx.strokeStyle = INK.gold; ctx.lineWidth = 1; ctx.stroke()
  drawKit(ctx, emblem[96], mid - 21, 26, 42)
  const centred = (s: Parameters<typeof say>[1], y: number): void => void say(ctx, s, mid - sizeOf(ctx, s).w / 2, y)
  centred({ text: 'THE', font: TYPE.name, size: 12, ink: INK.gold, track: 4 }, 74)
  centred({ text: 'ISLAND', font: TYPE.name, size: 29, ink: INK.cream, track: 1.4 }, 93)
  let y = 158
  const row = (text: string, draw: (m: Point) => void): void => { draw([x + 19, y + 9]); say(ctx, { text, font: TYPE.label, size: 12.5 }, x + 42, y + 4); y += 30 }
  row("Keepers' hall", (m) => void hatch(ctx, m, 8))
  row('Road', ([a, b]) => { for (const [h, ink] of [[9.4, INK.navy], [6.6, INK.cream]] as const) { ctx.fillStyle = ink; ctx.fillRect(a - 17, b - h / 2, 34, h) } })
  row('Yours', ([a, b]) => { ctx.beginPath(); ctx.roundRect(a - 16, b - 8, 32, 16, 3); ctx.fillStyle = LAND.shore[0]; ctx.fill(); ctx.strokeStyle = INK.navy; ctx.lineWidth = 3; ctx.stroke(); ctx.strokeStyle = INK.gold; ctx.lineWidth = 1.1; ctx.stroke() })
  if (isle.areas.some((a) => !a.own)) row('Wild', ([a, b]) => { ctx.beginPath(); ctx.roundRect(a - 16, b - 8, 32, 16, 8); ctx.fillStyle = LAND.forest[0]; ctx.fill(); ctx.setLineDash([4, 4]); ctx.strokeStyle = LAND.forest[1]; ctx.lineWidth = 1.2; ctx.stroke(); ctx.setLineDash([]) })
  // North, and a kilometre.
  const n = { text: 'N', font: TYPE.name, size: 14 }
  ctx.beginPath(); ctx.moveTo(x + 19, 486); ctx.lineTo(x + 27, 512); ctx.lineTo(x + 19, 506); ctx.lineTo(x + 11, 512); ctx.closePath(); ctx.fillStyle = INK.red; ctx.fill()
  say(ctx, n, x + 19 - sizeOf(ctx, n).w / 2, 470)
  ctx.fillStyle = INK.navy; ctx.fillRect(x + 2, 546, 500 * K, 4.6)
  say(ctx, { text: '500 m', font: TYPE.label, size: 11 }, x + 2, 532)
}

/** What he has written on it: `isle` as the night stands. */
export function drawIsleMarks(ctx: Ctx, isle: NonNullable<MapNightView['isle']>): void {
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, SHEET_SHAPE.width, SHEET_SHAPE.height)
  const { sheet, done, came } = isle, hall = (id: string): Point => { const a = sheet.areas.find((x) => x.id === id)!; return hallAt(sheet, a) }
  // The way he has come, from hall to hall.
  for (let i = 0; i + 1 < came.length; i++) { const [p, q] = [hall(came[i]!), hall(came[i + 1]!)]; penLine(ctx, p, q, 40 + i) }
  for (const a of sheet.areas) {
    if (!a.hall) continue
    const [x, y] = hallAt(sheet, a), is = done.includes(a.id)
    penRing(ctx, x, y, 19, a.at.x + a.at.z, is)
    if (is) crossed(ctx, x, y, 17, a.at.x)
  }
  const [x, y] = at(sheet.town)
  penRing(ctx, x - 62, y - 6, 24, 9, false)
}
export const isleMarksKey = ({ done, came }: NonNullable<MapNightView['isle']>): string => `isle:${done.join()}:${came.join()}`
