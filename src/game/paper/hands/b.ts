import type { AssetName } from '../../../contract/asset-names.ts'
import { assetSpec } from '../../../contract/asset-names.ts'
import { emblem } from '../../../assets/looks/brochure/ui/emblem.ts'
import type { PaperBuilding, PaperLine, PaperPen, PaperPlace } from '../../../contract/paper.ts'
import type { SpeciesId } from '../../../contract/park.ts'
import { around, grown, overlap, placeWords, roomsIn, type Ground, type Wish } from '../labels.ts'
import { FONT } from '../fonts/faces.ts'
import type { Box, PaperHand, Printed, PrintedThing, PrintedWord, SheetContext } from '../sheet.ts'
import { scatter } from '../sheet.ts'

/**
 * Hand B is a survey map rather than a brochure illustration. The left rail is a compact key and
 * the rest of the sheet is a large, north-up site plan. The map is deliberately calm so that the
 * things a keeper follows, especially the two sorts of way, stay visible at arm's length.
 */
const map = { x: 145, y: 55, w: 875, h: 553 }
const PAPER_PIXELS = 4096 / 1060
const PAPER = '#f7f0d8'
const INK = '#173c48'
const SOFT_INK = '#52636a'
const GREEN = '#c8dda6'
const WATER = '#9bd4d2'
const WATER_DARK = '#247b86'
const RED = '#c95542'
const HERB = '#2f8b5b'
const HUNTER = '#a5423f'

type XY = readonly [number, number]
type Drawn = { readonly box: Box; readonly foot: XY }
type GridCell = { readonly x: number; readonly y: number }
const engraved = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>()

const speciesAsset = (species: SpeciesId): AssetName => (species === 'tyrannosaurus' ? 'animal.apex' : `animal.${species}` as AssetName)
const herbivore = (species: SpeciesId): boolean => !['tyrannosaurus', 'dilophosaurus', 'velociraptor'].includes(species)
const mapPoint = (at: SheetContext['at'], p: { readonly x: number; readonly z: number }): XY => at(p)

const boxFromPoints = (points: readonly XY[], pad = 0): Box => {
  const xs = points.map((p) => p[0])
  const ys = points.map((p) => p[1])
  const x = Math.min(...xs) - pad
  const y = Math.min(...ys) - pad
  return { x, y, w: Math.max(...xs) - Math.min(...xs) + pad * 2, h: Math.max(...ys) - Math.min(...ys) + pad * 2 }
}

const boxFromPen = (at: SheetContext['at'], pen: PaperPen, pad = 0): Box => boxFromPoints(pen.outline.map((p) => mapPoint(at, p)), pad)

const drawPolygon = (ctx: CanvasRenderingContext2D, points: readonly XY[], fill: string, stroke: string, width: number): void => {
  if (points.length === 0) return
  ctx.beginPath()
  points.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])))
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.fill()
  ctx.strokeStyle = stroke
  ctx.lineWidth = width
  ctx.stroke()
}

const drawLine = (ctx: CanvasRenderingContext2D, points: readonly XY[], colour: string, width: number, dash: readonly number[] = []): void => {
  if (points.length < 2) return
  ctx.save()
  ctx.beginPath()
  points.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])))
  ctx.strokeStyle = colour
  ctx.lineWidth = width
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.setLineDash([...dash])
  ctx.stroke()
  ctx.restore()
}

const drawCircle = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, stroke = INK, width = 1): void => {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fillStyle = fill
  ctx.fill()
  ctx.strokeStyle = stroke
  ctx.lineWidth = width
  ctx.stroke()
}

const cellGroups = (points: readonly { readonly x: number; readonly z: number }[], cell: number): GridCell[][] => {
  const all = points.map((p) => ({ x: Math.round(p.x / cell), y: Math.round(p.z / cell) }))
  const known = new Set(all.map((p) => `${p.x},${p.y}`))
  const groups: GridCell[][] = []
  while (known.size > 0) {
    const first = [...known][0]!
    const [fx, fy] = first.split(',').map(Number)
    const group: GridCell[] = []
    const queue: GridCell[] = [{ x: fx!, y: fy! }]
    known.delete(first)
    while (queue.length > 0) {
      const current = queue.shift()!
      group.push(current)
      for (const next of [{ x: current.x + 1, y: current.y }, { x: current.x - 1, y: current.y }, { x: current.x, y: current.y + 1 }, { x: current.x, y: current.y - 1 }]) {
        const key = `${next.x},${next.y}`
        if (known.delete(key)) queue.push(next)
      }
    }
    groups.push(group)
  }
  return groups
}

const cellBoundary = (group: readonly GridCell[]): XY[][] => {
  const set = new Set(group.map((cell) => `${cell.x},${cell.y}`))
  const edges: XY[][] = []
  for (const cell of group) {
    const { x, y } = cell
    if (!set.has(`${x},${y - 1}`)) edges.push([[x, y], [x + 1, y]])
    if (!set.has(`${x + 1},${y}`)) edges.push([[x + 1, y], [x + 1, y + 1]])
    if (!set.has(`${x},${y + 1}`)) edges.push([[x + 1, y + 1], [x, y + 1]])
    if (!set.has(`${x - 1},${y}`)) edges.push([[x, y + 1], [x, y]])
  }
  return edges
}

const boundaryChains = (group: readonly GridCell[]): XY[][] => {
  const edges = cellBoundary(group)
  const unused = new Set(edges.map((_, i) => i))
  const key = (p: XY): string => `${p[0]},${p[1]}`
  const chains: XY[][] = []
  while (unused.size > 0) {
    const first = [...unused][0]!
    unused.delete(first)
    const edge = edges[first]!
    const chain: XY[] = [edge[0]!, edge[1]!]
    while (key(chain[chain.length - 1]!) !== key(chain[0]!)) {
      const last = chain[chain.length - 1]!
      const nextIndex = [...unused].find((i) => {
        const next = edges[i]!
        return key(next[0]!) === key(last) || key(next[1]!) === key(last)
      })
      if (nextIndex === undefined) break
      unused.delete(nextIndex)
      const next = edges[nextIndex]!
      chain.push(key(next[0]!) === key(last) ? next[1]! : next[0]!)
    }
    chains.push(chain)
  }
  return chains
}

const mapGridPoint = (c: SheetContext, p: XY): XY => {
  const [x, y] = c.at({ x: p[0] * c.paper.site.cell, z: p[1] * c.paper.site.cell })
  return [x, y]
}

const insetChain = (chain: readonly XY[], toward: XY, amount: number): XY[] => chain.map((p) => {
  const dx = toward[0] - p[0]
  const dy = toward[1] - p[1]
  const d = Math.hypot(dx, dy) || 1
  return [p[0] + (dx / d) * amount, p[1] + (dy / d) * amount]
})

const screenCell = (c: SheetContext, cell: GridCell): { readonly x: number; readonly y: number; readonly size: number } => {
  const [x, y] = c.at({ x: cell.x * c.paper.site.cell, z: cell.y * c.paper.site.cell })
  return { x, y, size: c.paper.site.cell * c.k }
}

const drawTerrainMass = (c: SheetContext, group: readonly GridCell[], fill: string, edge: string, wave = false): void => {
  const { ctx } = c
  for (const cell of group) {
    const screen = screenCell(c, cell)
    ctx.fillStyle = fill
    ctx.fillRect(screen.x, screen.y, screen.size + 0.4, screen.size + 0.4)
  }
  const chains = boundaryChains(group)
  const center: XY = [group.reduce((sum, cell) => sum + cell.x + 0.5, 0) / group.length, group.reduce((sum, cell) => sum + cell.y + 0.5, 0) / group.length]
  for (const chain of chains) {
    const screenChain = chain.map((point) => mapGridPoint(c, point))
    drawLine(ctx, screenChain, edge, wave ? 2.1 : 1.8)
    if (wave) {
      for (const amount of [0.1, 0.2]) {
        const ruling = insetChain(chain, center, amount).map((point) => mapGridPoint(c, point))
        drawLine(ctx, ruling, 'rgba(36,123,134,.58)', 0.65)
      }
    }
  }
}

const drawTree = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, turn: number): void => {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(turn)
  ctx.fillStyle = '#8f5c42'
  ctx.fillRect(-r * 0.12, r * 0.2, r * 0.24, r * 0.75)
  ctx.fillStyle = '#4a9b5a'
  ctx.beginPath()
  ctx.moveTo(0, -r)
  ctx.lineTo(r * 0.72, r * 0.22)
  ctx.lineTo(r * 0.3, r * 0.18)
  ctx.lineTo(r * 0.55, r * 0.62)
  ctx.lineTo(0, r * 0.38)
  ctx.lineTo(-r * 0.55, r * 0.62)
  ctx.lineTo(-r * 0.3, r * 0.18)
  ctx.lineTo(-r * 0.72, r * 0.22)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = '#276c55'
  ctx.lineWidth = 1.1
  ctx.stroke()
  ctx.restore()
}

const drawRock = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, turn: number): void => {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(turn)
  ctx.fillStyle = '#8a918a'
  ctx.beginPath()
  ctx.moveTo(-r, r * 0.45)
  ctx.lineTo(-r * 0.55, -r * 0.35)
  ctx.lineTo(r * 0.08, -r * 0.8)
  ctx.lineTo(r, -r * 0.08)
  ctx.lineTo(r * 0.72, r * 0.55)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = '#56636a'
  ctx.lineWidth = 1.1
  ctx.stroke()
  ctx.restore()
}

const drawRockOutcrop = (c: SheetContext, group: readonly GridCell[]): void => {
  const { ctx } = c
  const minX = Math.min(...group.map((cell) => cell.x))
  const maxX = Math.max(...group.map((cell) => cell.x + 1))
  const minY = Math.min(...group.map((cell) => cell.y))
  const maxY = Math.max(...group.map((cell) => cell.y + 1))
  const corners = [
    mapGridPoint(c, [minX + 0.15, minY + 0.48]),
    mapGridPoint(c, [minX + 0.38, minY + 0.12]),
    mapGridPoint(c, [minX + (maxX - minX) * 0.58, minY + 0.18]),
    mapGridPoint(c, [maxX - 0.12, minY + (maxY - minY) * 0.36]),
    mapGridPoint(c, [maxX - 0.28, maxY - 0.13]),
    mapGridPoint(c, [minX + (maxX - minX) * 0.44, maxY - 0.06]),
    mapGridPoint(c, [minX + 0.08, maxY - 0.28]),
  ]
  ctx.save()
  ctx.beginPath()
  corners.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])))
  ctx.closePath()
  ctx.fillStyle = '#c9b989'
  ctx.fill()
  ctx.strokeStyle = '#6c6655'
  ctx.lineWidth = 1.1
  ctx.stroke()
  ctx.clip()
  const left = Math.min(...corners.map((p) => p[0]))
  const right = Math.max(...corners.map((p) => p[0]))
  const top = Math.min(...corners.map((p) => p[1]))
  const bottom = Math.max(...corners.map((p) => p[1]))
  ctx.fillStyle = '#8d846e'
  ctx.beginPath()
  ctx.moveTo(left, bottom)
  ctx.lineTo(left + (right - left) * 0.38, top + (bottom - top) * 0.25)
  ctx.lineTo(left + (right - left) * 0.62, top + (bottom - top) * 0.44)
  ctx.lineTo(left + (right - left) * 0.82, bottom)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = 'rgba(74,70,59,.6)'
  ctx.lineWidth = 0.65
  for (let x = left - 10; x < right + 10; x += 5) {
    ctx.beginPath()
    ctx.moveTo(x, bottom + 4)
    ctx.lineTo(x + 13, top - 4)
    ctx.stroke()
  }
  ctx.restore()
}

const drawRelief = (ctx: CanvasRenderingContext2D): void => {
  ctx.save()
  ctx.beginPath()
  ctx.rect(map.x + 1, map.y + 1, map.w - 2, map.h - 2)
  ctx.clip()
  ctx.strokeStyle = 'rgba(42,76,74,.13)'
  ctx.lineWidth = 0.48
  for (let i = 0; i < 10; i++) {
    const y = map.y + 30 + i * 53
    ctx.beginPath()
    ctx.moveTo(map.x - 20, y)
    ctx.bezierCurveTo(map.x + map.w * 0.24, y - 17 + (i % 3) * 6, map.x + map.w * 0.48, y + 22 - (i % 4) * 5, map.x + map.w * 0.74, y - 6)
    ctx.bezierCurveTo(map.x + map.w * 0.86, y - 14, map.x + map.w + 10, y + 7, map.x + map.w + 20, y - 2)
    ctx.stroke()
    if (i % 2 === 0) {
      ctx.beginPath()
      ctx.moveTo(map.x + 18, y + 13)
      ctx.bezierCurveTo(map.x + map.w * 0.28, y - 1, map.x + map.w * 0.58, y + 33, map.x + map.w * 0.93, y + 11)
      ctx.stroke()
    }
  }
  ctx.restore()
}

const drawLeaf = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void => {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(-0.45)
  ctx.fillStyle = HERB
  ctx.beginPath()
  ctx.moveTo(0, r)
  ctx.quadraticCurveTo(r * 1.55, 0, 0, -r)
  ctx.quadraticCurveTo(-r * 0.5, 0, 0, r)
  ctx.fill()
  ctx.strokeStyle = '#1e6748'
  ctx.lineWidth = 0.8
  ctx.stroke()
  ctx.restore()
}

const drawTooth = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void => {
  ctx.fillStyle = HUNTER
  ctx.beginPath()
  ctx.moveTo(x - r, y - r * 0.55)
  ctx.lineTo(x + r, y - r * 0.55)
  ctx.lineTo(x, y + r)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = '#7e3436'
  ctx.lineWidth = 0.8
  ctx.stroke()
}

const drawDeck = (ctx: CanvasRenderingContext2D, x: number, y: number, tower: boolean): Box => {
  const w = tower ? 19 : 16
  const h = tower ? 15 : 10
  ctx.save()
  ctx.translate(x, y)
  ctx.fillStyle = '#2b6d76'
  ctx.beginPath()
  ctx.moveTo(-w / 2, h / 2)
  ctx.lineTo(w / 2, h / 2)
  ctx.lineTo(w * 0.38, -h / 2)
  ctx.lineTo(-w * 0.38, -h / 2)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = INK
  ctx.lineWidth = 1.2
  ctx.stroke()
  ctx.strokeStyle = '#f8e2ac'
  ctx.lineWidth = 1.5
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath()
    ctx.moveTo(i * w * 0.24, h / 2)
    ctx.lineTo(i * w * 0.2, h / 2 + 3)
    ctx.stroke()
  }
  if (tower) {
    ctx.fillStyle = '#d8883a'
    ctx.fillRect(-w * 0.22, -h * 0.88, w * 0.44, 2)
    ctx.strokeStyle = INK
    ctx.lineWidth = 0.9
    ctx.strokeRect(-w * 0.22, -h * 0.88, w * 0.44, 2)
  }
  ctx.restore()
  return { x: x - w / 2 - 2, y: y - h / 2 - (tower ? 4 : 2), w: w + 4, h: h + (tower ? 8 : 4) }
}

const drawGate = (ctx: CanvasRenderingContext2D, x: number, y: number, horizontal: boolean, animal: boolean): Box => {
  const w = animal ? 6 : 10
  const h = animal ? 4 : 6
  ctx.save()
  ctx.translate(x, y)
  if (!horizontal) ctx.rotate(Math.PI / 2)
  ctx.fillStyle = animal ? '#7c8585' : '#c68137'
  ctx.fillRect(-w / 2, -h / 2, w, h)
  ctx.strokeStyle = INK
  ctx.lineWidth = 1
  ctx.strokeRect(-w / 2, -h / 2, w, h)
  ctx.strokeStyle = animal ? '#56636a' : '#f7e0a4'
  ctx.lineWidth = 0.7
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath()
    ctx.moveTo(i * w * 0.24, -h / 2)
    ctx.lineTo(i * w * 0.24, h / 2)
    ctx.stroke()
  }
  ctx.restore()
  return { x: x - Math.max(w, h) / 2, y: y - Math.max(w, h) / 2, w: Math.max(w, h), h: Math.max(w, h) }
}

const drawHatch = (ctx: CanvasRenderingContext2D, x: number, y: number): Box => {
  drawCircle(ctx, x, y, 4, '#788486', INK, 1)
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(-0.45)
  ctx.strokeStyle = '#d8ded5'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(-2.4, 0)
  ctx.lineTo(2.4, 0)
  ctx.moveTo(0, -2.4)
  ctx.lineTo(0, 2.4)
  ctx.stroke()
  ctx.restore()
  return { x: x - 5, y: y - 5, w: 10, h: 10 }
}

const drawFirstAid = (ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void => {
  ctx.fillStyle = '#e75345'
  ctx.fillRect(x - size / 2, y - size / 2, size, size)
  ctx.fillStyle = PAPER
  ctx.fillRect(x - size * 0.13, y - size * 0.38, size * 0.26, size * 0.76)
  ctx.fillRect(x - size * 0.38, y - size * 0.13, size * 0.76, size * 0.26)
}

const picture = (c: SheetContext, asset: AssetName, x: number, y: number, width: number, turn = 0, pitch = 0, variant = 0, maxHeight = Infinity): Drawn => {
  const spec = assetSpec(asset)
  const modelWidth = Math.max(spec.size[0], spec.size[2], 1)
  const pic = c.pictures.take({ asset, turn, pitch, variant, scale: PAPER_PIXELS * width / modelWidth })
  const sourceWidth = Math.max(1, pic.canvas.width)
  const unitPerPixel = Math.min(width / sourceWidth, maxHeight / Math.max(1, pic.canvas.height))
  const w = pic.canvas.width * unitPerPixel
  const h = pic.canvas.height * unitPerPixel
  const left = x - pic.foot.x * unitPerPixel
  const top = y - pic.foot.y * unitPerPixel
  c.ctx.drawImage(engravedCanvas(pic.canvas), left, top, w, h)
  return { box: { x: left, y: top, w, h }, foot: [x, y] }
}

const engravedCanvas = (from: HTMLCanvasElement): HTMLCanvasElement => {
  const known = engraved.get(from)
  if (known !== undefined) return known
  const canvas = document.createElement('canvas')
  canvas.width = from.width
  canvas.height = from.height
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(from, 0, 0)
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height)
  for (let i = 0; i < image.data.length; i += 4) {
    const alpha = image.data[i + 3]!
    if (alpha < 8) continue
    const [r, g, b] = [image.data[i]!, image.data[i + 1]!, image.data[i + 2]!]
    if (r > g * 1.35 && r > b * 1.2) [image.data[i], image.data[i + 1], image.data[i + 2]] = [157, 65, 55]
    else {
      const light = r * 0.3 + g * 0.59 + b * 0.11 > 142
      ;[image.data[i], image.data[i + 1], image.data[i + 2]] = light ? [119, 151, 139] : [27, 65, 73]
    }
  }
  ctx.putImageData(image, 0, 0)
  engraved.set(from, canvas)
  return canvas
}

const labelSize = (ctx: CanvasRenderingContext2D, text: string, font: string): { readonly w: number; readonly h: number } => {
  ctx.save()
  ctx.font = font
  const lines = text.split('\n')
  const w = Math.max(...lines.map((line) => ctx.measureText(line).width))
  ctx.restore()
  return { w, h: lines.length === 1 ? 15 : 30 }
}

const drawInkLine = (ctx: CanvasRenderingContext2D, text: string, x: number, baseline: number, font: string, colour = INK, halo = false): Box => {
  ctx.save()
  ctx.font = font
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  const width = ctx.measureText(text).width
  const size = Number(font.match(/(\d+)px/)?.[1] ?? 10)
  if (halo) {
    ctx.strokeStyle = PAPER
    ctx.lineWidth = size <= 8 ? 2.2 : 3
    ctx.strokeText(text, x, baseline)
  }
  ctx.fillStyle = colour
  ctx.fillText(text, x, baseline)
  ctx.restore()
  const height = size + 2
  return { x: x - width / 2, y: baseline - height / 2, w: width, h: height }
}

const penTitleLines = (ctx: CanvasRenderingContext2D, room: Box, pen: PaperPen, font = '700 14px Bitter'): string[] => {
  if (pen.name === null) return []
  if (pen.name === 'the Raptor Safari') return ['the Raptor', 'Safari']
  ctx.save()
  ctx.font = font
  const fits = ctx.measureText(pen.name).width + 2 <= room.w
  ctx.restore()
  if (fits) return [pen.name]
  const words = pen.name.split(' ')
  if (words.length < 2) return [pen.name]
  const middle = Math.ceil(words.length / 2)
  return [words.slice(0, middle).join(' '), words.slice(middle).join(' ')]
}

const penDetailLines = (ctx: CanvasRenderingContext2D, room: Box, pen: PaperPen, font = '600 8px Archivo'): string[] => {
  const combined = pen.kind === 'ground' ? `${pen.species} · ${pen.head ?? 0} animals` : pen.species
  ctx.save()
  ctx.font = font
  const fits = ctx.measureText(combined).width + 2 <= room.w
  ctx.restore()
  return fits || pen.kind !== 'ground' ? [combined] : [pen.species, `${pen.head ?? 0} animals`]
}

type PenLabelLayout = {
  readonly title: readonly string[]
  readonly detailLines: readonly string[]
  readonly titleHeight: number
  readonly detailHeight: number
  readonly titleBoxHeight: number
  readonly detailBoxHeight: number
  readonly gap: number
  readonly total: number
  readonly contentTop: number
}

const penLabelLayout = (ctx: CanvasRenderingContext2D, room: Box, pen: PaperPen): PenLabelLayout => {
  const compact = room.w < 110 || room.h < 65
  const titleFont = compact ? '700 12px Bitter' : '700 14px Bitter'
  const detailFont = compact ? '600 7px Archivo' : '600 8px Archivo'
  const detailLines = penDetailLines(ctx, room, pen, detailFont)
  const title = penTitleLines(ctx, room, pen, titleFont)
  const titleHeight = compact ? 17 : 18
  const detailHeight = compact ? 12 : 13
  const titleBoxHeight = compact ? 16 : 18
  const detailBoxHeight = compact ? 11 : 12
  const gap = title.length > 0 && detailLines.length > 0 ? 3 : 0
  const total = title.length * titleHeight + detailLines.length * detailHeight + gap
  const centredTop = room.y + Math.max(0, (room.h - total) / 2) - 2
  const contentTop = Math.max(map.y + 2, Math.min(centredTop, map.y + map.h - 2 - total))
  return { title, detailLines, titleHeight, detailHeight, titleBoxHeight, detailBoxHeight, gap, total, contentTop }
}

const drawPenLabel = (ctx: CanvasRenderingContext2D, room: Box, pen: PaperPen): PrintedWord[] => {
  const layout = penLabelLayout(ctx, room, pen)
  const { title, detailLines, titleHeight, detailHeight, titleBoxHeight, detailBoxHeight, gap, contentTop } = layout
  const compact = room.w < 110 || room.h < 65
  const titleFont = compact ? '700 12px Bitter' : '700 14px Bitter'
  const detailFont = compact ? '600 7px Archivo' : '600 8px Archivo'
  const words: PrintedWord[] = []
  let y = contentTop + titleBoxHeight / 2
  for (const line of title) {
    const box = drawInkLine(ctx, line, room.x + room.w / 2, y, titleFont)
    words.push({ text: line, of: `pen:${pen.id}`, box })
    y += titleHeight
  }
  y = title.length === 0 ? contentTop + detailBoxHeight / 2 : y - titleHeight + titleBoxHeight / 2 + gap + detailBoxHeight / 2
  for (const detail of detailLines) {
    const detailBox = drawInkLine(ctx, detail, room.x + room.w / 2, y, detailFont, SOFT_INK)
    words.push({ text: detail, of: `pen:${pen.id}`, box: detailBox })
    y += detailHeight
  }
  return words
}

const drawLabel = (ctx: CanvasRenderingContext2D, box: Box, text: string): void => {
  const lines = text.split('\n')
  const compact = text === 'Security' || text === 'Laboratory' || text === 'Labora\ntory' || text === 'Lab\noratory'
  ctx.save()
  ctx.fillStyle = INK
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  ctx.font = compact ? '650 10px Signika Negative' : '650 14px Signika Negative'
  if (lines.length === 1) {
    ctx.strokeStyle = PAPER
    ctx.lineWidth = compact ? 2.2 : 3
    ctx.strokeText(lines[0]!, box.x + box.w / 2, box.y + box.h / 2)
    ctx.fillText(lines[0]!, box.x + box.w / 2, box.y + box.h / 2)
  }
  else {
    ctx.strokeStyle = PAPER
    ctx.lineWidth = 2.8
    ctx.strokeText(lines[0]!, box.x + box.w / 2, box.y + 9.4)
    ctx.fillText(lines[0]!, box.x + box.w / 2, box.y + 9.4)
    ctx.font = '600 8px Archivo'
    ctx.fillStyle = SOFT_INK
    ctx.strokeStyle = PAPER
    ctx.lineWidth = 2.1
    ctx.strokeText(lines.slice(1).join(' · '), box.x + box.w / 2, box.y + box.h - 7.5)
    ctx.fillText(lines.slice(1).join(' · '), box.x + box.w / 2, box.y + box.h - 7.5)
  }
  ctx.restore()
}

const legendWord = (text: string, x: number, y: number, w: number, h = 11): PrintedWord => ({ text, of: null, box: { x, y, w, h } })

const drawLegend = (c: SheetContext): PrintedWord[] => {
  const { ctx } = c
  const words: PrintedWord[] = []
  const x = 22
  const y = 67
  ctx.save()
  ctx.fillStyle = '#e7d8ab'
  ctx.strokeStyle = '#c4a86e'
  ctx.lineWidth = 1
  ctx.roundRect(x - 6, y - 12, 118, 525, 5)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = INK
  ctx.font = '700 15px Signika Negative'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.fillText('LEGEND', x, y)
  ctx.strokeStyle = '#b47735'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.moveTo(x, y + 6)
  ctx.lineTo(x + 112, y + 6)
  ctx.stroke()

  const row = (i: number, text: string, icon: (yy: number) => void): void => {
    const yy = y + 25 + i * 21
    icon(yy)
    ctx.fillStyle = INK
    ctx.font = '600 9px Archivo'
    ctx.fillText(text, x + 25, yy + 3)
    words.push(legendWord(text, x + 25, yy - 7, 94, 13))
  }
  const rows: { readonly text: string; readonly icon: (yy: number) => void }[] = []
  const add = (condition: boolean, text: string, icon: (yy: number) => void): void => { if (condition) rows.push({ text, icon }) }
  add(c.paper.paths.length > 0, 'Guest path', (yy) => {
    drawLine(ctx, [[x + 2, yy], [x + 19, yy]], '#fff7dc', 5)
    drawLine(ctx, [[x + 2, yy], [x + 19, yy]], '#715b47', 1.1)
  })
  add(c.paper.lanes.length > 0, "Keeper's lane", (yy) => drawLine(ctx, [[x + 2, yy], [x + 19, yy]], '#bf7a35', 3, [4, 2]))
  add(c.paper.water.length > 0 || c.paper.paths.some((run) => run.bridge) || c.paper.lanes.some((run) => run.bridge), 'Water / bridge', (yy) => {
    drawLine(ctx, [[x + 2, yy], [x + 19, yy]], WATER_DARK, 5)
    ctx.strokeStyle = '#f5e3ae'
    ctx.lineWidth = 1
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(x + 5 + i * 5, yy - 3); ctx.lineTo(x + 5 + i * 5, yy + 3); ctx.stroke()
    }
  })
  const fences = new Set(c.paper.pens.map((pen) => pen.fence))
  add(fences.has('wire'), 'Wire fence', (yy) => drawLine(ctx, [[x + 2, yy], [x + 19, yy]], '#4f6868', 1.4, [2, 2]))
  add(fences.has('electric'), 'Electric fence', (yy) => {
    drawLine(ctx, [[x + 2, yy - 2], [x + 19, yy - 2]], '#9b4b3e', 1)
    drawLine(ctx, [[x + 2, yy + 2], [x + 19, yy + 2]], '#d59d3a', 1)
  })
  add(fences.has('moat'), 'Moat', (yy) => drawLine(ctx, [[x + 2, yy], [x + 19, yy]], WATER_DARK, 4))
  add(c.paper.pens.some((pen) => pen.front !== null), 'Viewing deck', (yy) => drawDeck(ctx, x + 11, yy, false))
  add(c.paper.pens.some((pen) => pen.gates.some((gate) => gate.for === 'keepers')), "Keepers' gate", (yy) => drawGate(ctx, x + 11, yy, true, false))
  add(c.paper.pens.some((pen) => pen.hatch !== null), 'Hatch', (yy) => drawHatch(ctx, x + 11, yy))
  add(c.paper.pens.some((pen) => !herbivore(pen.species)), 'Hunter', (yy) => drawTooth(ctx, x + 11, yy, 4))
  add(c.paper.pens.some((pen) => herbivore(pen.species)), 'Plant-eater', (yy) => drawLeaf(ctx, x + 11, yy, 4))
  add(c.paper.trees.length > 0 || c.paper.rock.length > 0, 'Tree / rock', (yy) => {
    drawTree(ctx, x + 7, yy, 5, 0)
    drawRock(ctx, x + 16, yy + 1, 3, 0)
  })
  add(c.paper.buildings.some((building) => building.kind === 'station'), 'First aid', (yy) => drawFirstAid(ctx, x + 11, yy, 8))
  add(c.paper.buildings.some((building) => building.kind === 'station'), 'Security station', (yy) => {
    ctx.fillStyle = '#2b6d76'
    ctx.fillRect(x + 4, yy - 5, 14, 10)
    ctx.strokeStyle = INK
    ctx.lineWidth = 1
    ctx.strokeRect(x + 4, yy - 5, 14, 10)
    drawFirstAid(ctx, x + 11, yy, 5)
  })
  rows.forEach((entry, i) => row(i, entry.text, entry.icon))
  const lineKinds = new Set(c.paper.lines.map((line) => line.kind))
  const lineRows: readonly (readonly [string, string])[] = [
    ['Park wall', 'parkWall'],
    ['Wall', 'wall'],
    ['Hedge', 'hedge'],
    ['Bank', 'bank'],
    ['Steps', 'steps'],
    ['Footbridge', 'footbridge'],
    ['Culvert', 'culvert'],
  ]
  let rowIndex = rows.length
  for (const [text, kind] of lineRows) {
    if (!lineKinds.has(kind as PaperLine['kind'])) continue
    row(rowIndex++, text, (yy) => {
      const colour: Record<string, string> = { parkWall: INK, wall: '#586a6e', hedge: '#3c805a', bank: '#a27243', steps: '#8e6f55', footbridge: WATER_DARK, culvert: '#63777a' }
      const dash: Record<string, readonly number[]> = { parkWall: [], wall: [], hedge: [2, 2], bank: [5, 2], steps: [1, 2], footbridge: [3, 2], culvert: [4, 2] }
      drawLine(ctx, [[x + 2, yy], [x + 19, yy]], colour[kind]!, 2, dash[kind]!)
    })
  }
  words.push(legendWord('LEGEND', x, y - 11, 76, 15))
  ctx.restore()
  return words
}

const drawNorth = (ctx: CanvasRenderingContext2D): PrintedWord => {
  const x = map.x + map.w - 34
  const y = 92
  ctx.save()
  ctx.fillStyle = PAPER
  ctx.strokeStyle = '#b47735'
  ctx.lineWidth = 1
  ctx.roundRect(x - 22, y - 21, 42, 51, 4)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = INK
  ctx.font = '700 11px Signika Negative'
  ctx.textAlign = 'center'
  ctx.fillText('N', x - 1, y - 7)
  ctx.beginPath()
  ctx.moveTo(x - 1, y + 1)
  ctx.lineTo(x - 7, y + 16)
  ctx.lineTo(x - 1, y + 13)
  ctx.lineTo(x + 5, y + 16)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = RED
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(x - 1, y + 1)
  ctx.lineTo(x - 1, y + 22)
  ctx.stroke()
  ctx.restore()
  return { text: 'N', of: null, box: { x: x - 9, y: y - 15, w: 16, h: 13 } }
}

const drawScale = (ctx: CanvasRenderingContext2D, lines: readonly PaperLine[]): PrintedWord[] => {
  const x = 28
  void lines
  const y = 555
  const w = 98
  ctx.save()
  ctx.fillStyle = INK
  ctx.font = '600 9px Archivo'
  ctx.textAlign = 'left'
  ctx.fillText('SCALE', x, y - 16)
  ctx.fillStyle = INK
  ctx.fillRect(x, y, w, 3)
  ctx.fillStyle = PAPER
  ctx.fillRect(x + w / 2, y, w / 2, 3)
  ctx.strokeStyle = INK
  ctx.lineWidth = 1
  ctx.strokeRect(x, y, w, 3)
  ctx.fillStyle = INK
  ctx.font = '500 8px Archivo'
  ctx.fillText('0', x - 2, y + 14)
  ctx.fillText('50', x + w / 2 - 4, y + 14)
  ctx.fillText('100 meters', x + w - 41, y + 14)
  ctx.restore()
  return [legendWord('SCALE', x, y - 24, 50, 11), legendWord('0 50 100 meters', x, y + 5, 114, 11)]
}

const drawSite = (c: SheetContext): { readonly things: PrintedThing[]; readonly anchors: readonly Anchor[]; readonly words: readonly PrintedWord[]; readonly blocked: readonly Box[] } => {
  const { ctx, paper, at, k } = c
  const things: PrintedThing[] = []
  const anchors: Anchor[] = []
  const words: PrintedWord[] = []
  const allPenBoxes = paper.pens.map((pen) => ({ id: pen.id, box: boxFromPen(at, pen, 1.3) }))
  const rand = scatter(0x6ca1d3)
  const site = { x: map.x, y: map.y, w: map.w, h: map.h }

  ctx.save()
  ctx.fillStyle = GREEN
  ctx.fillRect(site.x, site.y, site.w, site.h)
  ctx.strokeStyle = '#d1bf8d'
  ctx.lineWidth = 1.5
  ctx.strokeRect(site.x, site.y, site.w, site.h)
  ctx.strokeStyle = 'rgba(79,112,93,.12)'
  ctx.lineWidth = 0.55
  for (let x = 0; x <= paper.site.width; x += paper.site.cell) {
    const sx = map.x + (x / paper.site.width) * map.w
    ctx.beginPath(); ctx.moveTo(sx, map.y); ctx.lineTo(sx, map.y + map.h); ctx.stroke()
  }
  for (let z = 0; z <= paper.site.height; z += paper.site.cell) {
    const sy = map.y + (z / paper.site.height) * map.h
    ctx.beginPath(); ctx.moveTo(map.x, sy); ctx.lineTo(map.x + map.w, sy); ctx.stroke()
  }

  drawRelief(ctx)

  for (const group of cellGroups(paper.water, paper.site.cell)) drawTerrainMass(c, group, WATER, WATER_DARK, true)
  const penCellKeys = new Set(paper.pens.flatMap((pen) => pen.cells.map((cell) => `${Math.round(cell.x / paper.site.cell)},${Math.round(cell.z / paper.site.cell)}`)))
  for (const group of cellGroups(paper.trees, paper.site.cell)) {
    drawTerrainMass(c, group, '#a7c58e', '#4b815f')
    ctx.save()
    ctx.fillStyle = 'rgba(61,108,76,.16)'
    for (const chain of boundaryChains(group)) {
      for (const point of chain) {
        const [sx, sy] = mapGridPoint(c, point)
        ctx.beginPath()
        ctx.arc(sx, sy, 2.2 + rand() * 2.4, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    ctx.restore()
    const visible = group.filter((cell) => !penCellKeys.has(`${cell.x},${cell.y}`))
    const crowns = Math.min(5, Math.max(1, Math.ceil(visible.length / 3)))
    for (let i = 0; i < crowns; i++) {
      const chosen = visible[Math.floor(rand() * Math.max(1, visible.length))]
      if (chosen === undefined) continue
      const center = mapPoint(at, { x: (chosen.x + 0.5 + (rand() - 0.5) * 0.25) * paper.site.cell, z: (chosen.y + 0.5 + (rand() - 0.5) * 0.25) * paper.site.cell })
      picture(c, rand() > 0.5 ? 'plant.areca' : 'plant.sea-almond', center[0], center[1], Math.min(20, paper.site.cell * k * 0.72), 0, 0, i % 2, 24)
    }
  }
  for (const group of cellGroups(paper.rock, paper.site.cell)) {
    drawTerrainMass(c, group, '#d6c898', '#7d735b')
    drawRockOutcrop(c, group)
    const minX = Math.min(...group.map((cell) => cell.x))
    const maxX = Math.max(...group.map((cell) => cell.x + 1))
    const minY = Math.min(...group.map((cell) => cell.y))
    const maxY = Math.max(...group.map((cell) => cell.y + 1))
    const [x, y] = mapPoint(at, { x: ((minX + maxX) / 2) * paper.site.cell, z: ((minY + maxY) / 2) * paper.site.cell })
    drawRock(ctx, x - 3, y + 2, Math.min(10, paper.site.cell * k * 0.33), 0)
    drawRock(ctx, x + 5, y - 3, Math.min(7, paper.site.cell * k * 0.24), 0.25)
  }

  for (const run of paper.paths) {
    const points = [mapPoint(at, run.a), mapPoint(at, run.b)]
    drawLine(ctx, points, '#fff3cf', 9.2)
    const dx = points[1]![0] - points[0]![0]
    const dy = points[1]![1] - points[0]![1]
    const length = Math.hypot(dx, dy) || 1
    const nx = -dy / length
    const ny = dx / length
    drawLine(ctx, points.map((p) => [p[0] + nx * 4.05, p[1] + ny * 4.05] as const), '#59493f', 1.05)
    drawLine(ctx, points.map((p) => [p[0] - nx * 4.05, p[1] - ny * 4.05] as const), '#59493f', 1.05)
    if (run.bridge) drawBridge(ctx, points)
    things.push({ key: `guest-path:${run.a.x},${run.a.z}:${run.b.x},${run.b.z}`, what: 'line', box: boxFromPoints(points, 4) })
  }
  for (const run of paper.lanes) {
    const points = [mapPoint(at, run.a), mapPoint(at, run.b)]
    drawLine(ctx, points, '#bd6d2e', 4.7, [7, 3])
    drawLine(ctx, points, '#523f38', 0.95, [7, 3])
    if (run.bridge) drawBridge(ctx, points)
    things.push({ key: `keeper-lane:${run.a.x},${run.a.z}:${run.b.x},${run.b.z}`, what: 'line', box: boxFromPoints(points, 2.6) })
  }

  for (const line of paper.lines) drawLineFeature(c, line, things)

  const buildingFootprints = paper.buildings.map((building) => {
    const [x, y] = mapPoint(at, building.at)
    const width = building.kind === 'station' ? 25 : building.kind === 'visitorCenter' ? 42 : building.kind === 'laboratory' ? 36 : building.kind === 'controlRoom' ? 32 : 30
    return { x: x - width / 2 - 3, y: y - width / 2 - 3, w: width + 6, h: width + 6 }
  })
  const placeFootprints = paper.places.map((place) => {
    const [x, y] = mapPoint(at, place.at)
    const width = place.kind === 'airfield' ? 32 : place.kind === 'townGate' ? 34 : 22
    return { x: x - width / 2 - 3, y: y - width / 2 - 3, w: width + 6, h: width + 6 }
  })
  const wayBoxes = things.filter((thing) => thing.what === 'line').map((thing) => grown(thing.box, 4))
  const siteObstacles = [...wayBoxes, ...buildingFootprints.map((box) => grown(box, 8)), ...placeFootprints.map((box) => grown(box, 8))]

  for (const pen of paper.pens) {
    const outline = pen.outline.map((p) => mapPoint(at, p))
    const fill = pen.kind === 'ground' ? '#d7e8a7' : herbivore(pen.species) ? '#f1ecc0' : '#f1c7b5'
    drawPolygon(ctx, outline, fill, '#35545b', 1.2)
    drawFence(ctx, outline, pen.fence)
    const penBox = allPenBoxes.find((item) => item.id === pen.id)!.box
    const keepOff: Box[] = [...allPenBoxes.filter((item) => item.id !== pen.id).map((item) => item.box), ...siteObstacles.filter((obstacle) => overlap(obstacle, penBox) > 0)]
    if (pen.front) {
      const deckAt = { x: pen.front.at.x + pen.front.to.x * 5, z: pen.front.at.z + pen.front.to.z * 5 }
      const [x, y] = mapPoint(at, deckAt)
      const deck = drawDeck(ctx, x, y, pen.front.tower)
      things.push({ key: `pen:${pen.id}`, what: 'front', box: deck })
      keepOff.push(grown(deck, 8))
    }
    for (let i = 0; i < pen.gates.length; i++) {
      const gate = pen.gates[i]!
      const [x, y] = mapPoint(at, gate.at)
      const horizontal = Math.abs(gate.out.x) > Math.abs(gate.out.z)
      const gateBox = drawGate(ctx, x, y, horizontal, gate.for === 'animals')
      things.push({ key: `pen:${pen.id}`, what: 'gate', box: gateBox })
      keepOff.push(grown(gateBox, 8))
      if (gate.for === 'keepers') anchors.push({ kind: 'keeperGate', id: `pen:${pen.id}:gate:${i}`, pen, box: gateBox })
    }
    if (pen.hatch) {
      const [x, y] = mapPoint(at, pen.hatch)
      const hatch = drawHatch(ctx, x, y)
      things.push({ key: `pen:${pen.id}`, what: 'hatch', box: hatch })
      keepOff.push(grown(hatch, 8))
    }
    const cellBoxes = pen.cells.map((cell) => {
      const [x, y] = mapPoint(at, cell)
      const [right, bottom] = mapPoint(at, { x: cell.x + paper.site.cell, z: cell.z + paper.site.cell })
      return { x, y, w: right - x, h: bottom - y }
    })
    const wrappedName = pen.name === 'the Raptor Safari'
    const room = roomsIn(cellBoxes, keepOff, { w: 12, h: wrappedName ? 18 : 12 })[0] ?? { x: penBox.x + 4, y: penBox.y + 4, w: Math.max(12, penBox.w - 8), h: Math.max(12, penBox.h - 8) }
    const inner = { x: room.x + 2, y: room.y + 2, w: Math.max(12, room.w - 4), h: Math.max(12, room.h - 4) }
    const animalRoom = { x: inner.x, y: inner.y, w: inner.w, h: inner.h * 0.25 }
    const labelRoom = { x: inner.x, y: inner.y + animalRoom.h + 2, w: inner.w, h: Math.max(12, inner.h - animalRoom.h - 2) }
    const animalWidth = Math.min(penBox.w - 10, pen.species === 'diplodocus' ? 112 : pen.species === 'velociraptor' ? 72 : 100)
    const labelLayout = penLabelLayout(ctx, labelRoom, pen)
    const currentFoot = animalRoom.y + animalRoom.h * 0.55
    const animalFoot = Math.min(currentFoot, labelLayout.contentTop - 2)
    const animalX = penBox.x + penBox.w * 0.5
    const animal = picture(c, speciesAsset(pen.species), animalX, animalFoot, animalWidth, 90, 0, 0, animalRoom.h * 1.8)
    things.push({ key: `pen:${pen.id}`, what: 'animal', box: { ...animal.box, x: animal.box.x - 1, y: animal.box.y - 1, w: animal.box.w + 2, h: animal.box.h + 2 } })
    const directWords = drawPenLabel(ctx, labelRoom, pen)
    words.push(...directWords)
  }

  for (const building of paper.buildings) {
    const [x, y] = mapPoint(at, building.at)
    const asset = buildingAsset(building.kind)
    const width = building.kind === 'station' ? 25 : building.kind === 'visitorCenter' ? 42 : building.kind === 'laboratory' ? 36 : building.kind === 'controlRoom' ? 32 : 30
    const art = picture(c, asset, x, y, width, 0, 40)
    const box = { ...art.box, x: art.box.x - 2, y: art.box.y - 2, w: art.box.w + 4, h: art.box.h + 4 }
    things.push({ key: building.key, what: 'building', box })
    anchors.push({ kind: 'building', id: `building:${building.key}`, building, box })
    if (building.kind === 'station') drawFirstAid(ctx, x + width * 0.18, y - width * 0.18, 8)
  }
  for (const place of paper.places) {
    const [x, y] = mapPoint(at, place.at)
    const asset = place.kind === 'townGate' ? 'gate.containment' : place.kind === 'airfield' ? 'vehicle.helicopter' : 'station.checkpoint'
    const width = place.kind === 'airfield' ? 32 : place.kind === 'townGate' ? 34 : 22
    const art = picture(c, asset, x, y, width, 0, 40)
    const box = { ...art.box, x: art.box.x - 2, y: art.box.y - 2, w: art.box.w + 4, h: art.box.h + 4 }
    things.push({ key: place.kind, what: 'place', box })
    anchors.push({ kind: 'place', id: `place:${place.kind}`, place, box })
  }
  ctx.restore()
  return { things, anchors, words, blocked: allPenBoxes.map((item) => item.box) }
}

const drawBridge = (ctx: CanvasRenderingContext2D, points: readonly XY[]): void => {
  if (points.length < 2) return
  const [a, b] = points
  if (!a || !b) return
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const length = Math.hypot(dx, dy) || 1
  const nx = -dy / length
  const ny = dx / length
  ctx.save()
  ctx.strokeStyle = '#f5e2ad'
  ctx.lineWidth = 5.2
  ctx.setLineDash([2, 2])
  ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke()
  ctx.strokeStyle = '#2a626e'
  ctx.lineWidth = 0.8
  ctx.setLineDash([])
  for (let t = 0.18; t < 0.9; t += 0.18) {
    const x = a[0] + dx * t
    const y = a[1] + dy * t
    ctx.beginPath(); ctx.moveTo(x - nx * 3, y - ny * 3); ctx.lineTo(x + nx * 3, y + ny * 3); ctx.stroke()
  }
  ctx.restore()
}

const drawFence = (ctx: CanvasRenderingContext2D, outline: readonly XY[], fence: PaperPen['fence']): void => {
  if (fence === 'wire') drawLine(ctx, [...outline, outline[0]!], '#385b5d', 1.8, [4, 2])
  else if (fence === 'electric') {
    drawLine(ctx, [...outline, outline[0]!], '#9e4139', 1.6)
    const shifted = outline.map((p, i) => [p[0] + (i % 2 ? 1 : -1), p[1] + (i % 2 ? -1 : 1)] as const)
    drawLine(ctx, [...shifted, shifted[0]!], '#d69c2d', 1.4, [4, 2])
    outline.forEach((p) => drawCircle(ctx, p[0], p[1], 1.3, '#d09a39', '#8b5832', 0.5))
  } else {
    drawLine(ctx, [...outline, outline[0]!], WATER_DARK, 5.2)
    drawLine(ctx, [...outline, outline[0]!], '#d4f0dc', 1.4)
  }
}

const drawLineFeature = (c: SheetContext, line: PaperLine, things: PrintedThing[]): void => {
  const points = line.at.map((p) => mapPoint(c.at, p))
  const colours: Record<PaperLine['kind'], string> = {
    parkWall: INK,
    wall: '#586a6e',
    hedge: '#3c805a',
    bank: '#a27243',
    steps: '#8e6f55',
    footbridge: WATER_DARK,
    culvert: '#63777a',
  }
  const dashes: Record<PaperLine['kind'], readonly number[]> = {
    parkWall: [], wall: [], hedge: [2, 2], bank: [5, 2], steps: [1, 2], footbridge: [3, 2], culvert: [4, 2],
  }
  drawLine(c.ctx, points, colours[line.kind], Math.max(1.3, line.width * c.k * 0.7), dashes[line.kind])
  if (line.kind === 'steps') for (let i = 0; i < points.length - 1; i++) drawLine(c.ctx, [points[i]!, points[i + 1]!], '#ead4a3', 0.7)
  const pad = Math.max(1.5, line.width * c.k * 0.7)
  for (let i = 0; i < points.length - 1; i++) {
    const segment = [points[i]!, points[i + 1]!]
    things.push({ key: `line:${line.kind}:${i}:${points[i]?.[0] ?? 0}:${points[i]?.[1] ?? 0}`, what: 'line', box: boxFromPoints(segment, pad) })
  }
}

type Anchor =
  | { readonly kind: 'pen'; readonly id: string; readonly pen: PaperPen; readonly box: Box }
  | { readonly kind: 'keeperGate'; readonly id: string; readonly pen: PaperPen; readonly box: Box }
  | { readonly kind: 'building'; readonly id: string; readonly building: PaperBuilding; readonly box: Box }
  | { readonly kind: 'place'; readonly id: string; readonly place: PaperPlace; readonly box: Box }

const buildingAsset = (kind: PaperBuilding['kind']): AssetName => ({
  visitorCenter: 'building.visitor-center',
  laboratory: 'building.lab',
  controlRoom: 'building.bunker',
  station: 'station.security',
  shelter: 'building.strongpoint',
}[kind] as AssetName)

const placeDisplayLabel = (kind: PaperPlace['kind']): string => ({ townGate: 'Town\ngate', airfield: 'Airfield', guardPost: 'Guard\npost' }[kind])
const buildingDisplayLabel = (kind: PaperBuilding['kind']): string => ({
  visitorCenter: 'Visitor\ncenter',
  laboratory: 'Labora\ntory',
  controlRoom: 'Control\nroom',
  station: 'Security',
  shelter: 'Staff\nshelter',
}[kind])

const makeLabel = (ctx: CanvasRenderingContext2D, text: string, font = '650 14px Signika Negative'): { readonly w: number; readonly h: number } => {
  const measured = labelSize(ctx, text, font)
  return { w: measured.w + 8, h: measured.h + (text.includes('\n') ? 1 : 5) }
}

const boxGap = (a: Box, b: Box): number => Math.hypot(Math.max(0, Math.max(a.x - (b.x + b.w), b.x - (a.x + a.w))), Math.max(0, Math.max(a.y - (b.y + b.h), b.y - (a.y + a.h))))

const nearestClearSpot = (anchor: Box, ownKey: string, wish: Wish, field: Box, obstacles: readonly Box[], used: readonly Box[], named: readonly PrintedThing[]): Box | null => {
  let best: Box | null = null
  let bestDistance = Infinity
  let nearest: Box | null = null
  let nearestDistance = Infinity
  const target = { x: anchor.x + anchor.w / 2, y: anchor.y + anchor.h / 2 }
  for (let y = field.y; y <= field.y + field.h - wish.h + 0.01; y += 2) {
    for (let x = field.x; x <= field.x + field.w - wish.w + 0.01; x += 2) {
      const candidate = { x, y, w: wish.w, h: wish.h }
      if (obstacles.some((obstacle) => overlap(candidate, obstacle) > 0.05) || used.some((box) => overlap(candidate, box) > 0.05)) continue
      const distance = Math.hypot(x + wish.w / 2 - target.x, y + wish.h / 2 - target.y)
      if (distance < bestDistance) {
        best = candidate
        bestDistance = distance
      }
      const own = named.find((thing) => thing.key === ownKey)
      const ownGap = own === undefined ? Infinity : boxGap(candidate, own.box)
      const isNearest = own !== undefined && named.filter((thing) => thing.key !== ownKey).every((thing) => ownGap <= boxGap(candidate, thing.box) - 2)
      if (isNearest && distance < nearestDistance) {
        nearest = candidate
        nearestDistance = distance
      }
    }
  }
  return nearest ?? best
}

const drawPlacedLabels = (c: SheetContext, things: readonly PrintedThing[], anchors: readonly Anchor[], fixed: readonly Box[], blocked: readonly Box[]): PrintedWord[] => {
  const wishes: Wish[] = []
  for (const anchor of anchors) {
    if (anchor.kind === 'pen') {
      const pen = anchor.pen
      const second = pen.kind === 'ground' ? `${pen.species} · ${pen.head ?? 0} animals` : pen.species
      const text = pen.name ? `${pen.name}\n${second}` : second
      const size = makeLabel(c.ctx, text)
      wishes.push({ id: anchor.id, w: size.w, h: size.h, spots: around(anchor.box, size.w, size.h, 4, { rings: 10, step: 3, order: 'below' }) })
    } else if (anchor.kind === 'building') {
      const text = buildingDisplayLabel(anchor.building.kind)
      const size = makeLabel(c.ctx, text, anchor.building.kind === 'station' || anchor.building.kind === 'laboratory' ? '650 10px Signika Negative' : '650 14px Signika Negative')
      const order = anchor.building.kind === 'station' || anchor.building.kind === 'laboratory' ? 'right' : anchor.box.y > map.y + map.h * 0.54 ? 'above' : 'below'
      wishes.push({ id: anchor.id, w: size.w, h: size.h, spots: around(anchor.box, size.w, size.h, 4, { rings: 150, step: 3, order }) })
    } else if (anchor.kind === 'place') {
      const size = makeLabel(c.ctx, placeDisplayLabel(anchor.place.kind))
      const order = anchor.place.kind === 'guardPost' || anchor.box.y > map.y + map.h * 0.54 ? 'above' : 'below'
      wishes.push({ id: anchor.id, w: size.w, h: size.h, spots: around(anchor.box, size.w, size.h, 4, { rings: 150, step: 3, order }) })
    }
  }
  const field = { x: map.x + 4, y: map.y + 4, w: map.w - 8, h: map.h - 8 }
  const ground: Ground[] = [
    ...things.map((thing) => ({ box: thing.box, cost: Infinity })),
    ...blocked.map((box) => ({ box, cost: Infinity })),
    ...fixed.map((box) => ({ box, cost: Infinity })),
  ]
  const placed = placeWords(wishes, ground, field, 1.5)
  const words: PrintedWord[] = []
  const usedLabels: Box[] = []
  for (const wish of wishes) {
    const original = placed.get(wish.id)
    const anchor = anchors.find((a) => a.id === wish.id)
    if (!original || !anchor) continue
    const fieldObstacles = [
      ...things.map((thing) => thing.box),
      ...blocked,
      ...fixed,
    ]
    const locationBox = anchor.kind === 'building' || anchor.kind === 'place'
      ? nearestClearSpot(anchor.box, anchor.kind === 'building' ? anchor.building.key : anchor.place.kind, wish, field, fieldObstacles, usedLabels, things.filter((thing) => thing.what === 'building' || thing.what === 'place')) ?? original.box
      : original.box
    if (anchor.kind === 'keeperGate') continue
    const text = anchor.kind === 'pen'
      ? (anchor.pen.name ? `${anchor.pen.name}\n${anchor.pen.kind === 'ground' ? `${anchor.pen.species} · ${anchor.pen.head ?? 0} animals` : anchor.pen.species}` : anchor.pen.species)
      : anchor.kind === 'building' ? buildingDisplayLabel(anchor.building.kind) : placeDisplayLabel(anchor.place.kind)
    let labelBox = locationBox
    if (anchor.kind === 'building' && (anchor.building.kind === 'laboratory' || anchor.building.kind === 'visitorCenter')) {
      const preferredY = anchor.box.y > map.y + map.h * 0.6 ? map.y + map.h - wish.h - 2 : anchor.box.y - wish.h - 8
      const preferred = anchor.building.kind === 'laboratory'
        ? { x: anchor.box.x + (anchor.box.w - wish.w) / 2 - 12, y: preferredY, w: wish.w, h: wish.h }
        : { x: anchor.box.x + anchor.box.w + 8, y: anchor.box.y - wish.h - 8, w: wish.w, h: wish.h }
      const clear = overlap(preferred, field) >= preferred.w * preferred.h - 0.05 &&
        !things.some((thing) => overlap(preferred, thing.box) > 0.05) &&
        !blocked.some((box) => overlap(preferred, box) > 0.05) &&
        !fixed.some((box) => overlap(preferred, box) > 0.05) &&
        !usedLabels.some((box) => overlap(preferred, box) > 0.05)
      if (clear) labelBox = preferred
    }
    drawLabel(c.ctx, labelBox, text)
    const of = anchor.kind === 'pen' ? `pen:${anchor.pen.id}` : anchor.kind === 'building' ? anchor.building.key : anchor.place.kind
    if (anchor.kind === 'pen' && anchor.pen.name) {
      const split = labelBox.h / 2
      words.push({ text: anchor.pen.name, of, box: { x: labelBox.x, y: labelBox.y, w: labelBox.w, h: split } })
      words.push({ text: anchor.pen.kind === 'ground' ? `${anchor.pen.species} · ${anchor.pen.head ?? 0} animals` : anchor.pen.species, of, box: { x: labelBox.x, y: labelBox.y + split, w: labelBox.w, h: split } })
    } else words.push({ text, of, box: labelBox })
    usedLabels.push(labelBox)
  }
  return words
}

export const handB: PaperHand = {
  id: 'b',
  shape: { width: 1060, height: 620, map },
  faces: [
    { family: 'Signika Negative', url: FONT.url('SignikaNegative'), weight: '100 900' },
    { family: 'Archivo', url: FONT.url('Archivo'), weight: '100 900' },
    { family: 'Bitter', url: FONT.url('Bitter'), weight: '100 900' },
  ],
  draw(c: SheetContext): Printed {
    const { ctx } = c
    ctx.fillStyle = PAPER
    ctx.fillRect(0, 0, 1060, 620)
    ctx.strokeStyle = INK
    ctx.lineWidth = 2.2
    ctx.strokeRect(12, 10, 1036, 600)
    ctx.strokeStyle = '#c4a86e'
    ctx.lineWidth = 0.8
    ctx.strokeRect(17, 15, 1026, 590)
    drawEmblem(ctx, 38, 37, 18)
    ctx.fillStyle = INK
    ctx.textAlign = 'left'
    ctx.textBaseline = 'alphabetic'
    ctx.font = '700 25px Bitter'
    ctx.fillText('CALDERA RESERVE', 66, 36)
    ctx.font = '600 9px Archivo'
    ctx.fillStyle = SOFT_INK
    ctx.fillText('PARK PLAN  ·  NORTH UP', 68, 49)
    ctx.textAlign = 'right'
    ctx.fillStyle = INK
    ctx.font = '600 9px Archivo'
    ctx.fillText('PARK PLAN', 1025, 31)

    const fixedWords: PrintedWord[] = [
      { text: 'Caldera Reserve', of: null, box: { x: 64, y: 13, w: 250, h: 31 } },
      { text: 'Park plan · north up', of: null, box: { x: 66, y: 39, w: 180, h: 13 } },
      { text: 'Park plan', of: null, box: { x: 970, y: 20, w: 55, h: 12 } },
    ]
    const legendWords = drawLegend(c)
    const scaleWords = drawScale(ctx, c.paper.lines)
    const northWord = drawNorth(ctx)
    const site = drawSite(c)
    const labels = drawPlacedLabels(c, site.things, site.anchors, [...fixedWords.map((word) => word.box), ...site.words.map((word) => word.box), ...legendWords.map((word) => word.box), ...scaleWords.map((word) => word.box), northWord.box], site.blocked)
    return { words: [...site.words, ...labels], things: site.things }
  },
}

const drawEmblem = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void => {
  const colours: Record<string, string> = {
    '#fff5d5': PAPER,
    '#ffb928': '#b47735',
    '#2ec4c7': WATER_DARK,
    '#123849': INK,
    '#ed4034': RED,
    '#94ebe3': '#739d7c',
    '#136372': '#4f817b',
  }
  const parsed = new DOMParser().parseFromString(emblem[96], 'image/svg+xml')
  ctx.save()
  ctx.translate(x - r, y - r)
  ctx.scale((2 * r) / 96, (2 * r) / 96)
  for (const element of parsed.querySelectorAll('path, circle')) {
    const rawFill = element.getAttribute('fill') ?? 'none'
    const fill = rawFill === 'none' ? 'none' : colours[rawFill] ?? INK
    const stroke = colours[element.getAttribute('stroke') ?? ''] ?? INK
    const weight = Number(element.getAttribute('stroke-width') ?? 0)
    const path = new Path2D()
    if (element.tagName.toLowerCase() === 'circle') {
      const cx = Number(element.getAttribute('cx') ?? 0)
      const cy = Number(element.getAttribute('cy') ?? 0)
      const radius = Number(element.getAttribute('r') ?? 0)
      path.arc(cx, cy, radius, 0, Math.PI * 2)
    }
    else {
      const d = element.getAttribute('d')
      if (d === null) continue
      const shape = new Path2D(d)
      ctx.fillStyle = fill
      if (fill !== 'none') ctx.fill(shape)
      if (weight > 0) {
        ctx.strokeStyle = stroke
        ctx.lineWidth = weight
        ctx.lineJoin = 'round'
        ctx.stroke(shape)
      }
      continue
    }
    ctx.fillStyle = fill
    if (fill !== 'none') ctx.fill(path)
    if (weight > 0) {
      ctx.strokeStyle = stroke
      ctx.lineWidth = weight
      ctx.lineJoin = 'round'
      ctx.stroke(path)
    }
  }
  ctx.restore()
}
