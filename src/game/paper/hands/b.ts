import type { AssetName } from '../../../contract/asset-names.ts'
import { assetSpec } from '../../../contract/asset-names.ts'
import type { PaperBuilding, PaperLine, PaperPen, PaperPlace } from '../../../contract/paper.ts'
import type { SpeciesId } from '../../../contract/park.ts'
import { around, placeWords, roomsIn, type Ground, type Wish } from '../labels.ts'
import { FONT } from '../fonts/faces.ts'
import type { Box, PaperHand, Printed, PrintedThing, PrintedWord, SheetContext } from '../sheet.ts'
import { scatter } from '../sheet.ts'

/**
 * Hand B is a survey map rather than a brochure illustration. The left rail is a compact key and
 * the rest of the sheet is a large, north-up site plan. The map is deliberately calm so that the
 * things a keeper follows, especially the two sorts of way, stay visible at arm's length.
 */
const map = { x: 160, y: 68, w: 790, h: 526 }
const PAPER_PIXELS = 4096 / 1060
const PAPER = '#f7f0d8'
const INK = '#173c48'
const SOFT_INK = '#52636a'
const GREEN = '#dce9c5'
const WATER = '#9bd4d2'
const WATER_DARK = '#247b86'
const RED = '#c95542'
const HERB = '#2f8b5b'
const HUNTER = '#b54a48'

type XY = readonly [number, number]
type Drawn = { readonly box: Box; readonly foot: XY }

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
  return { x: x - Math.max(w, h) / 2 - 1, y: y - Math.max(w, h) / 2 - 1, w: Math.max(w, h) + 2, h: Math.max(w, h) + 2 }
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

const picture = (c: SheetContext, asset: AssetName, x: number, y: number, width: number, turn = 0, pitch = 0, variant = 0): Drawn => {
  const spec = assetSpec(asset)
  const modelWidth = Math.max(spec.size[0], spec.size[2], 1)
  const pic = c.pictures.take({ asset, turn, pitch, variant, scale: PAPER_PIXELS * width / modelWidth })
  const sourceWidth = Math.max(1, pic.canvas.width)
  const unitPerPixel = width / sourceWidth
  const w = width
  const h = pic.canvas.height * unitPerPixel
  const left = x - pic.foot.x * unitPerPixel
  const top = y - pic.foot.y * unitPerPixel
  c.ctx.drawImage(pic.canvas, left, top, w, h)
  return { box: { x: left, y: top, w, h }, foot: [x, y] }
}

const labelSize = (ctx: CanvasRenderingContext2D, text: string, font: string): { readonly w: number; readonly h: number } => {
  ctx.save()
  ctx.font = font
  const lines = text.split('\n')
  const w = Math.max(...lines.map((line) => ctx.measureText(line).width))
  ctx.restore()
  return { w, h: lines.length === 1 ? 15 : 30 }
}

const drawLabel = (ctx: CanvasRenderingContext2D, box: Box, text: string): void => {
  const lines = text.split('\n')
  const compact = text === 'Security station'
  ctx.save()
  ctx.fillStyle = 'rgba(247,240,216,.96)'
  ctx.strokeStyle = '#5f6e6c'
  ctx.lineWidth = 0.65
  ctx.beginPath()
  ctx.roundRect(box.x, box.y, box.w, box.h, 1.7)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = INK
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = compact ? '650 10px Signika Negative' : '650 14px Signika Negative'
  if (lines.length === 1) ctx.fillText(lines[0]!, box.x + box.w / 2, box.y + box.h / 2)
  else {
    ctx.fillText(lines[0]!, box.x + box.w / 2, box.y + 9.4)
    ctx.font = '600 8px Archivo'
    ctx.fillStyle = SOFT_INK
    ctx.fillText(lines.slice(1).join(' · '), box.x + box.w / 2, box.y + box.h - 7.5)
  }
  ctx.restore()
}

const legendWord = (text: string, x: number, y: number, w: number, h = 11): PrintedWord => ({ text, of: null, box: { x, y, w, h } })

const drawLegend = (ctx: CanvasRenderingContext2D, lines: readonly PaperLine[]): PrintedWord[] => {
  const words: PrintedWord[] = []
  const x = 22
  const y = 91
  ctx.save()
  ctx.fillStyle = '#e7d8ab'
  ctx.strokeStyle = '#c4a86e'
  ctx.lineWidth = 1
  ctx.roundRect(x - 6, y - 12, 130, 500, 5)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = INK
  ctx.font = '700 15px Signika Negative'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.fillText('MAP KEY', x, y)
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
  row(0, 'Guest path', (yy) => {
    drawLine(ctx, [[x + 2, yy], [x + 19, yy]], '#fff7dc', 5)
    drawLine(ctx, [[x + 2, yy], [x + 19, yy]], '#715b47', 1.1)
  })
  row(1, "Keeper's lane", (yy) => drawLine(ctx, [[x + 2, yy], [x + 19, yy]], '#bf7a35', 3, [4, 2]))
  row(2, 'Water / bridge', (yy) => {
    drawLine(ctx, [[x + 2, yy], [x + 19, yy]], WATER_DARK, 5)
    ctx.strokeStyle = '#f5e3ae'
    ctx.lineWidth = 1
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(x + 5 + i * 5, yy - 3); ctx.lineTo(x + 5 + i * 5, yy + 3); ctx.stroke()
    }
  })
  row(3, 'Wire fence', (yy) => drawLine(ctx, [[x + 2, yy], [x + 19, yy]], '#4f6868', 1.4, [2, 2]))
  row(4, 'Electric fence', (yy) => {
    drawLine(ctx, [[x + 2, yy - 2], [x + 19, yy - 2]], '#9b4b3e', 1)
    drawLine(ctx, [[x + 2, yy + 2], [x + 19, yy + 2]], '#d59d3a', 1)
  })
  row(5, 'Moat', (yy) => drawLine(ctx, [[x + 2, yy], [x + 19, yy]], WATER_DARK, 4))
  row(6, 'Viewing deck', (yy) => drawDeck(ctx, x + 11, yy, false))
  row(7, "Keepers' gate", (yy) => drawGate(ctx, x + 11, yy, true, false))
  row(8, 'Hatch', (yy) => drawHatch(ctx, x + 11, yy))
  row(9, 'Hunter', (yy) => drawTooth(ctx, x + 11, yy, 4))
  row(10, 'Plant-eater', (yy) => drawLeaf(ctx, x + 11, yy, 4))
  row(11, 'Tree / rock', (yy) => {
    drawTree(ctx, x + 7, yy, 5, 0)
    drawRock(ctx, x + 16, yy + 1, 3, 0)
  })
  row(12, 'First aid', (yy) => drawFirstAid(ctx, x + 11, yy, 8))
  row(13, 'Security station', (yy) => {
    ctx.fillStyle = '#2b6d76'
    ctx.fillRect(x + 4, yy - 5, 14, 10)
    ctx.strokeStyle = INK
    ctx.lineWidth = 1
    ctx.strokeRect(x + 4, yy - 5, 14, 10)
    drawFirstAid(ctx, x + 11, yy, 5)
  })
  const lineKinds = new Set(lines.map((line) => line.kind))
  const lineRows: readonly (readonly [string, string])[] = [
    ['Park wall', 'parkWall'],
    ['Wall', 'wall'],
    ['Hedge', 'hedge'],
    ['Bank', 'bank'],
    ['Steps', 'steps'],
    ['Footbridge', 'footbridge'],
    ['Culvert', 'culvert'],
  ]
  let rowIndex = 15
  for (const [text, kind] of lineRows) {
    if (!lineKinds.has(kind as PaperLine['kind'])) continue
    row(rowIndex++, text, (yy) => {
      const colour: Record<string, string> = { parkWall: INK, wall: '#586a6e', hedge: '#3c805a', bank: '#a27243', steps: '#8e6f55', footbridge: WATER_DARK, culvert: '#63777a' }
      const dash: Record<string, readonly number[]> = { parkWall: [], wall: [], hedge: [2, 2], bank: [5, 2], steps: [1, 2], footbridge: [3, 2], culvert: [4, 2] }
      drawLine(ctx, [[x + 2, yy], [x + 19, yy]], colour[kind]!, 2, dash[kind]!)
    })
  }
  words.push(legendWord('MAP KEY', x, y - 11, 76, 15))
  ctx.restore()
  return words
}

const drawNorth = (ctx: CanvasRenderingContext2D): PrintedWord => {
  const x = 921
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

const drawScale = (ctx: CanvasRenderingContext2D): PrintedWord[] => {
  const x = 28
  const y = 582
  const w = 110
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
  ctx.font = '500 8px Archivo'
  ctx.fillText('0', x - 2, y + 14)
  ctx.fillText('50 m', x + w / 2 - 8, y + 14)
  ctx.fillText('100 m', x + w - 13, y + 14)
  ctx.restore()
  return [legendWord('SCALE', x, y - 24, 50, 11), legendWord('0 50 m 100 m', x, y + 5, 114, 11)]
}

const drawSite = (c: SheetContext): { readonly things: PrintedThing[]; readonly anchors: readonly Anchor[] } => {
  const { ctx, paper, at, k } = c
  const things: PrintedThing[] = []
  const anchors: Anchor[] = []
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

  for (const water of paper.water) {
    const [x, y] = mapPoint(at, water)
    const cellW = paper.site.cell * k
    ctx.fillStyle = WATER
    ctx.fillRect(x, y, cellW, cellW)
    ctx.strokeStyle = WATER_DARK
    ctx.lineWidth = 1.2
    ctx.strokeRect(x + 1, y + 1, cellW - 2, cellW - 2)
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = 'rgba(36,123,134,.7)'
      ctx.lineWidth = 0.65
      ctx.beginPath()
      ctx.moveTo(x + 4, y + 7 + i * 7)
      ctx.quadraticCurveTo(x + cellW * 0.5, y + 2 + i * 7, x + cellW - 4, y + 7 + i * 7)
      ctx.stroke()
    }
  }
  paper.rock.forEach((rock) => {
    const [x, y] = mapPoint(at, { x: rock.x + paper.site.cell / 2, z: rock.z + paper.site.cell / 2 })
    drawRock(ctx, x, y, Math.min(8, paper.site.cell * k * 0.28), rand() * Math.PI)
  })
  paper.trees.forEach((tree) => {
    const [x, y] = mapPoint(at, { x: tree.x + paper.site.cell / 2, z: tree.z + paper.site.cell / 2 })
    drawTree(ctx, x, y, Math.min(9, paper.site.cell * k * 0.38), rand() * Math.PI)
  })

  for (const run of paper.paths) {
    const points = [mapPoint(at, run.a), mapPoint(at, run.b)]
    drawLine(ctx, points, '#fff8df', 7.2)
    drawLine(ctx, points, '#705d4d', 1.35)
    if (run.bridge) drawBridge(ctx, points)
    things.push({ key: `guest-path:${run.a.x},${run.a.z}:${run.b.x},${run.b.z}`, what: 'line', box: boxFromPoints(points, 4) })
  }
  for (const run of paper.lanes) {
    const points = [mapPoint(at, run.a), mapPoint(at, run.b)]
    drawLine(ctx, points, '#c27b37', 4.1, [6, 3])
    drawLine(ctx, points, '#5b4a43', 0.95, [6, 3])
    if (run.bridge) drawBridge(ctx, points)
    things.push({ key: `keeper-lane:${run.a.x},${run.a.z}:${run.b.x},${run.b.z}`, what: 'line', box: boxFromPoints(points, 2.6) })
  }

  for (const line of paper.lines) drawLineFeature(c, line, things)

  for (const pen of paper.pens) {
    const outline = pen.outline.map((p) => mapPoint(at, p))
    const fill = pen.kind === 'ground' ? 'rgba(187,211,153,.45)' : herbivore(pen.species) ? 'rgba(239,238,194,.58)' : 'rgba(244,215,199,.58)'
    drawPolygon(ctx, outline, fill, 'rgba(23,60,72,.4)', 0.8)
    drawFence(ctx, outline, pen.fence)
    const penBox = boxFromPen(at, pen, 1.3)
    things.push({ key: `pen:${pen.id}`, what: 'place', box: penBox })
    anchors.push({ kind: 'pen', id: `pen:${pen.id}`, pen, box: penBox })

    const cellBoxes = pen.cells.map((cell) => {
      const [x, y] = mapPoint(at, cell)
      const [right, bottom] = mapPoint(at, { x: cell.x + paper.site.cell, z: cell.z + paper.site.cell })
      return { x, y, w: right - x, h: bottom - y }
    })
    const room = roomsIn(cellBoxes, [], { w: 12, h: 12 })[0] ?? { x: penBox.x + 5, y: penBox.y + 5, w: Math.max(12, penBox.w - 10), h: Math.max(12, penBox.h - 10) }
    const inner = { x: room.x + 2, y: room.y + 2, w: Math.max(12, room.w - 4), h: Math.max(12, room.h - 4) }
    const animalWidth = Math.min(inner.w * 0.64, pen.species === 'diplodocus' ? 46 : 35)
    const animal = picture(c, speciesAsset(pen.species), inner.x + inner.w * 0.5, inner.y + inner.h * 0.72, animalWidth, 90, 0)
    things.push({ key: `pen:${pen.id}:animal`, what: 'animal', box: { ...animal.box, x: animal.box.x - 1, y: animal.box.y - 1, w: animal.box.w + 2, h: animal.box.h + 2 } })
    const markX = Math.min(penBox.x + penBox.w - 6, animal.box.x + animal.box.w - 2)
    const markY = Math.max(penBox.y + 6, animal.box.y + 6)
    if (herbivore(pen.species)) drawLeaf(ctx, markX, markY, 3.5)
    else drawTooth(ctx, markX, markY, 3.6)

    if (pen.front) {
      const [x, y] = mapPoint(at, pen.front.at)
      const deck = drawDeck(ctx, x, y, pen.front.tower)
      things.push({ key: `pen:${pen.id}:front`, what: 'front', box: deck })
    }
    for (let i = 0; i < pen.gates.length; i++) {
      const gate = pen.gates[i]!
      const [x, y] = mapPoint(at, gate.at)
      const horizontal = Math.abs(gate.out.x) > Math.abs(gate.out.z)
      const gateBox = drawGate(ctx, x, y, horizontal, gate.for === 'animals')
      things.push({ key: `pen:${pen.id}:gate:${i}`, what: 'gate', box: gateBox })
      if (gate.for === 'keepers') anchors.push({ kind: 'keeperGate', id: `pen:${pen.id}:gate:${i}`, pen, box: gateBox })
    }
    if (pen.hatch) {
      const [x, y] = mapPoint(at, pen.hatch)
      const hatch = drawHatch(ctx, x, y)
      things.push({ key: `pen:${pen.id}:hatch`, what: 'hatch', box: hatch })
    }
  }

  for (const building of paper.buildings) {
    const [x, y] = mapPoint(at, building.at)
    const asset = buildingAsset(building.kind)
    const width = building.kind === 'station' ? 17 : building.kind === 'visitorCenter' ? 34 : building.kind === 'laboratory' ? 30 : 25
    const art = picture(c, asset, x, y, width, 0, 40)
    const box = { ...art.box, x: art.box.x - 2, y: art.box.y - 2, w: art.box.w + 4, h: art.box.h + 4 }
    things.push({ key: `building:${building.key}`, what: 'building', box })
    anchors.push({ kind: 'building', id: `building:${building.key}`, building, box })
    if (building.kind === 'station') drawFirstAid(ctx, x + width * 0.18, y - width * 0.18, 5)
  }
  for (const place of paper.places) {
    const [x, y] = mapPoint(at, place.at)
    const asset = place.kind === 'townGate' ? 'gate.containment' : place.kind === 'airfield' ? 'vehicle.helicopter' : 'station.checkpoint'
    const width = place.kind === 'airfield' ? 32 : place.kind === 'townGate' ? 34 : 22
    const art = picture(c, asset, x, y, width, 0, 40)
    const box = { ...art.box, x: art.box.x - 2, y: art.box.y - 2, w: art.box.w + 4, h: art.box.h + 4 }
    things.push({ key: `place:${place.kind}`, what: 'place', box })
    anchors.push({ kind: 'place', id: `place:${place.kind}`, place, box })
  }
  ctx.restore()
  return { things, anchors }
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
  if (fence === 'wire') drawLine(ctx, [...outline, outline[0]!], '#4e6868', 1.5, [3, 2])
  else if (fence === 'electric') {
    drawLine(ctx, [...outline, outline[0]!], '#a64d40', 1.2)
    const shifted = outline.map((p, i) => [p[0] + (i % 2 ? 1 : -1), p[1] + (i % 2 ? -1 : 1)] as const)
    drawLine(ctx, [...shifted, shifted[0]!], '#d09a39', 1.2, [4, 2])
    outline.forEach((p) => drawCircle(ctx, p[0], p[1], 1.3, '#d09a39', '#8b5832', 0.5))
  } else {
    drawLine(ctx, [...outline, outline[0]!], WATER_DARK, 4.2)
    drawLine(ctx, [...outline, outline[0]!], '#d4f0dc', 1.1)
  }
}

const drawLineFeature = (c: SheetContext, line: PaperLine, things: PrintedThing[]): void => {
  const points = line.at.map((p) => mapPoint(c.at, p))
  const box = boxFromPoints(points, Math.max(1.5, line.width * c.k * 0.7))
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
  things.push({ key: `line:${line.kind}:${points[0]?.[0] ?? 0}:${points[0]?.[1] ?? 0}`, what: 'line', box })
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

const placeLabel = (kind: PaperPlace['kind']): string => ({ townGate: 'Town gate', airfield: 'Airfield', guardPost: 'Guard post' }[kind])
const buildingLabel = (kind: PaperBuilding['kind']): string => ({
  visitorCenter: 'Visitor center',
  laboratory: 'Laboratory',
  controlRoom: 'Control room',
  station: 'Security station',
  shelter: 'Staff shelter',
}[kind])

const makeLabel = (ctx: CanvasRenderingContext2D, text: string, font = '650 14px Signika Negative'): { readonly w: number; readonly h: number } => {
  const measured = labelSize(ctx, text, font)
  return { w: measured.w + 8, h: measured.h + 5 }
}

const drawPlacedLabels = (c: SheetContext, things: readonly PrintedThing[], anchors: readonly Anchor[], fixed: readonly Box[]): PrintedWord[] => {
  const wishes: Wish[] = []
  for (const anchor of anchors) {
    if (anchor.kind === 'pen') {
      const pen = anchor.pen
      const second = pen.kind === 'ground' ? `${pen.species} · ${pen.head ?? 0} animals` : pen.species
      const text = pen.name ? `${pen.name}\n${second}` : second
      const size = makeLabel(c.ctx, text)
      wishes.push({ id: anchor.id, w: size.w, h: size.h, spots: around(anchor.box, size.w, size.h, 4, { rings: 10, step: 3, order: 'below' }) })
    } else if (anchor.kind === 'building') {
      const text = buildingLabel(anchor.building.kind)
      const size = makeLabel(c.ctx, text, anchor.building.kind === 'station' ? '650 10px Signika Negative' : '650 14px Signika Negative')
      wishes.push({ id: anchor.id, w: size.w, h: size.h, spots: around(anchor.box, size.w, size.h, 4, { rings: 9, step: 3, order: 'below' }) })
    } else if (anchor.kind === 'place') {
      const size = makeLabel(c.ctx, placeLabel(anchor.place.kind))
      wishes.push({ id: anchor.id, w: size.w, h: size.h, spots: around(anchor.box, size.w, size.h, 4, { rings: 9, step: 3, order: 'below' }) })
    }
  }
  const field = { x: 144, y: 64, w: 826, h: 540 }
  const ground: Ground[] = [
    ...things.map((thing) => ({ box: thing.box, cost: Infinity })),
    ...fixed.map((box) => ({ box, cost: Infinity })),
  ]
  const placed = placeWords(wishes, ground, field, 1.5)
  const words: PrintedWord[] = []
  for (const wish of wishes) {
    const location = placed.get(wish.id)
    if (!location) continue
    const anchor = anchors.find((a) => a.id === wish.id)
    if (!anchor) continue
    if (anchor.kind === 'keeperGate') continue
    const text = anchor.kind === 'pen'
      ? (anchor.pen.name ? `${anchor.pen.name}\n${anchor.pen.kind === 'ground' ? `${anchor.pen.species} · ${anchor.pen.head ?? 0} animals` : anchor.pen.species}` : anchor.pen.species)
      : anchor.kind === 'building' ? buildingLabel(anchor.building.kind) : placeLabel(anchor.place.kind)
    drawLabel(c.ctx, location.box, text)
    const of = anchor.kind === 'pen' ? anchor.id : anchor.kind === 'building' ? anchor.building.key : anchor.place.kind
    if (anchor.kind === 'pen' && anchor.pen.name) {
      const split = location.box.h / 2
      words.push({ text: anchor.pen.name, of, box: { x: location.box.x, y: location.box.y, w: location.box.w, h: split } })
      words.push({ text: anchor.pen.kind === 'ground' ? `${anchor.pen.species} · ${anchor.pen.head ?? 0} animals` : anchor.pen.species, of, box: { x: location.box.x, y: location.box.y + split, w: location.box.w, h: split } })
    } else words.push({ text, of, box: location.box })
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
    ctx.font = '700 27px Bitter'
    ctx.fillText('CALDERA RESERVE', 66, 40)
    ctx.font = '600 10px Archivo'
    ctx.fillStyle = SOFT_INK
    ctx.fillText('PARK MAP  ·  NORTH UP  ·  PRINTED IN THE BUILDER', 68, 55)
    ctx.textAlign = 'right'
    ctx.fillStyle = INK
    ctx.font = '600 9px Archivo'
    ctx.fillText('VISITOR & KEEPER MAP', 1025, 31)

    const fixedWords: PrintedWord[] = [
      { text: 'Caldera Reserve', of: null, box: { x: 64, y: 13, w: 250, h: 31 } },
      { text: 'Park map · north up · printed in the builder', of: null, box: { x: 66, y: 46, w: 280, h: 13 } },
      { text: 'Visitor & keeper map', of: null, box: { x: 918, y: 20, w: 108, h: 12 } },
    ]
    const legendWords = drawLegend(ctx, c.paper.lines)
    const scaleWords = drawScale(ctx)
    const northWord = drawNorth(ctx)
    const site = drawSite(c)
    const labels = drawPlacedLabels(c, site.things, site.anchors, [...fixedWords.map((word) => word.box), ...legendWords.map((word) => word.box), ...scaleWords.map((word) => word.box), northWord.box])
    return { words: [...fixedWords, ...legendWords, ...scaleWords, northWord, ...labels], things: site.things }
  },
}

const drawEmblem = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void => {
  drawCircle(ctx, x, y, r, '#f3cf59', INK, 1.2)
  ctx.fillStyle = '#2b9aa2'
  ctx.beginPath()
  ctx.moveTo(x - r * 0.7, y + r * 0.35)
  ctx.quadraticCurveTo(x - r * 0.75, y - r * 0.65, x - r * 0.08, y - r * 0.35)
  ctx.quadraticCurveTo(x + r * 0.42, y - r * 0.5, x + r * 0.72, y - r * 0.05)
  ctx.quadraticCurveTo(x + r * 0.52, y + r * 0.28, x + r * 0.1, y + r * 0.18)
  ctx.lineTo(x + r * 0.38, y + r * 0.68)
  ctx.lineTo(x - r * 0.05, y + r * 0.48)
  ctx.lineTo(x - r * 0.28, y + r * 0.7)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = INK
  ctx.lineWidth = 1
  ctx.stroke()
  ctx.fillStyle = PAPER
  ctx.beginPath(); ctx.arc(x + r * 0.35, y - r * 0.06, r * 0.11, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = INK
  ctx.beginPath(); ctx.arc(x + r * 0.35, y - r * 0.06, r * 0.045, 0, Math.PI * 2); ctx.fill()
}
