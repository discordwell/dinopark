/** The brochure sheet's border, title, legend, scale and north (brochure.ts). */
import { emblem } from '../../../assets/looks/brochure/ui/emblem.ts'
import type { PaperLine } from '../../../contract/paper.ts'
import { drawKit, type Box, type SheetContext } from '../sheet.ts'
import { INK, LEAST_TYPE, TYPE, say, sizeOf, type Ctx } from './ink.ts'
import { drawBanks, drawLine, WAY } from './ground.ts'
import { nthOfKind } from './animal.ts'
import { cross, deck, fence, gate, hatch, nthMark, outline, stairs, stand, wayMark } from './marks.ts'

/** Metres to a bar of the border and of the scale, so the one measures with the other. */
const BAR = 60

/** The park's wall and round it a border in bars of BAR metres, light and dark, as survey sheets have. */
export function frame({ ctx, paper, k }: SheetContext, map: Box): void {
  ctx.save()
  ctx.lineJoin = 'miter'
  // The wall: a heavy line with its piers.
  ctx.strokeStyle = INK.navy
  ctx.lineWidth = 3.4
  ctx.strokeRect(map.x, map.y, map.w, map.h)
  ctx.strokeStyle = INK.rock[0]
  ctx.lineWidth = 1.3
  ctx.strokeRect(map.x, map.y, map.w, map.h)
  const out = 7
  const wide = 4
  const [x, y, w, h] = [map.x - out, map.y - out, map.w + 2 * out, map.h + 2 * out]
  ctx.fillStyle = INK.navy
  ctx.fillRect(x - wide - 0.8, y - wide - 0.8, w + 2 * wide + 1.6, wide + 1.6)
  ctx.fillRect(x - wide - 0.8, y + h - 0.8, w + 2 * wide + 1.6, wide + 1.6)
  ctx.fillRect(x - wide - 0.8, y, wide + 1.6, h)
  ctx.fillRect(x + w - 0.8, y, wide + 1.6, h)
  ctx.fillStyle = INK.cream
  const bar = BAR * k
  for (let i = 0; i * BAR < paper.site.width; i += 2) {
    ctx.fillRect(map.x + i * bar, y - wide, Math.min(bar, map.w - i * bar), wide)
    ctx.fillRect(map.x + i * bar, y + h, Math.min(bar, map.w - i * bar), wide)
  }
  for (let i = 0; i * BAR < paper.site.height; i += 2) {
    ctx.fillRect(x - wide, map.y + i * bar, wide, Math.min(bar, map.h - i * bar))
    ctx.fillRect(x + w, map.y + i * bar, wide, Math.min(bar, map.h - i * bar))
  }
  ctx.restore()
}

export function drawPanel(c: SheetContext, area: Box): void {
  const { ctx, paper } = c
  // The title: the plaque over the park's own door.
  const title: Box = { x: area.x, y: area.y, w: area.w, h: 98 }
  ctx.beginPath()
  ctx.roundRect(title.x, title.y, title.w, title.h, 6)
  ctx.fillStyle = INK.navy
  ctx.fill()
  ctx.beginPath()
  ctx.roundRect(title.x + 2.4, title.y + 2.4, title.w - 4.8, title.h - 4.8, 4.4)
  ctx.fillStyle = INK.red
  ctx.fill()
  ctx.beginPath()
  ctx.roundRect(title.x + 4.6, title.y + 4.6, title.w - 9.2, title.h - 9.2, 3.2)
  ctx.strokeStyle = INK.gold
  ctx.lineWidth = 1
  ctx.stroke()
  const seal = 42
  const mid = title.x + title.w / 2
  drawKit(ctx, emblem[96], mid - seal / 2, title.y + 8, seal)
  centred(ctx, { text: 'CALDERA', font: TYPE.name, size: 27, ink: INK.cream, track: 1.2 }, mid, title.y + 53)
  centred(ctx, { text: 'RESERVE', font: TYPE.name, size: 12, ink: INK.gold, track: 5 }, mid + 2.5, title.y + 78)

  // The legend: only what is on this sheet.
  let y = title.y + title.h + 9
  const foot = area.y + area.h
  const left = area.x + 2
  const swatch = 34
  const rows: (() => void)[] = []
  let tall = 0
  let spare = 0
  const row = (text: string, draw: (mid: readonly [number, number]) => void, high = 16): void => {
    tall += high
    rows.push(() => put(text, draw, high))
  }
  const put = (text: string, draw: (mid: readonly [number, number]) => void, high: number): void => {
    ctx.save()
    draw([left + swatch / 2, y + high / 2])
    ctx.restore()
    const words = { text, font: TYPE.label, size: LEAST_TYPE }
    say(ctx, words, left + swatch + 6, y + (high - sizeOf(ctx, { ...words, text: 'H' }).h) / 2)
    y += high + spare
  }
  const way = (width: number, edge: number, ink: string, line: string, dash = false) => ([mx, my]: readonly [number, number]): void => {
    for (const [w, colour] of [[width + edge, line], [width, ink]] as const) {
      ctx.fillStyle = colour
      ctx.fillRect(mx - swatch / 2, my - w / 2, swatch, w)
    }
    if (!dash) return
    ctx.beginPath()
    ctx.moveTo(mx - swatch / 2, my)
    ctx.lineTo(mx + swatch / 2, my)
    ctx.setLineDash([4, 3])
    ctx.strokeStyle = line
    ctx.lineWidth = 0.9
    ctx.stroke()
    ctx.setLineDash([])
  }
  row('Guest path', way(WAY.path, 2.4, INK.path, INK.pathEdge))
  row("Keepers' lane", way(WAY.lane, 1.8, INK.lane, INK.laneEdge, true))
  const pens = paper.pens
  const fenced = (kind: 'wire' | 'electric' | 'moat') => ([mx, my]: readonly [number, number]): void => {
    ctx.beginPath()
    ctx.rect(mx - swatch / 2, my - 8, swatch, 16)
    ctx.clip()
    const box = [[mx - 26, my - 1], [mx + 26, my - 1], [mx + 26, my + 40], [mx - 26, my + 40]] as const
    outline(ctx, box)
    ctx.fillStyle = INK.grazer
    ctx.fill()
    fence(ctx, box, kind)
  }
  // What a night is spent looking for comes first (2026-12-23): the ways up, the hatches and their gates, a station.
  const up = paper.lines.find((l) => l.kind === 'steps')
  if (up) row('Way up', ([mx, my]) => void stairs(ctx, [mx - 6.5, my], [1, 0]), 17)
  const own = paper.buildings.find((b) => b.own !== undefined)?.own?.way ?? (paper.rides?.some((r) => r.posts.some((p) => p.way)) ? 'cable' : undefined)
  if (own) row("Keepers' way", (m) => void wayMark(ctx, m, own, 9), 21)
  if (pens.some((p) => p.hatch)) row("Keepers' hatch", (m) => void hatch(ctx, m, 7), 17)
  if (pens.some((p) => p.gates.some((g) => g.for === 'keepers'))) row("Keepers' gate", ([mx, my]) => void gate(ctx, [mx, my], [0, -1], 'keepers'))
  row('Security hut', ([mx, my]) => void stand(c, { asset: 'station.security', turn: 0, pitch: 40, clip: 'staffed' }, [mx - 2, my], 21, { middle: true }), 25)
  if (paper.buildings.some((b) => b.aid === true)) row('First aid', (m) => cross(ctx, m, 5.4), 17)
  if (pens.some((p) => p.front)) row('Viewing deck', ([mx, my]) => void deck(ctx, [mx, my + 5], [0, -1], false), 17)
  if (pens.some((p) => p.gates.some((g) => g.for === 'guests'))) row("Guests' gate", ([mx, my]) => void gate(ctx, [mx, my], [0, -1], 'guests'))
  if (pens.some((p) => p.gates.some((g) => g.for === 'animals'))) row("Animal's gate", ([mx, my]) => void gate(ctx, [mx, my], [0, -1], 'animals'))
  for (const [kind, name] of [['wire', 'Wire fence'], ['electric', 'Electric fence'], ['moat', 'Moat']] as const) if (pens.some((p) => p.fence === kind)) row(name, fenced(kind))
  // 632 (playtest day-6, four times: "the numbers 1 and 2 on the pens: never clear"): they are on the doors under those pens too (animal.ts nthOfKind, namePlates.ts).
  if (pens.some((p) => nthOfKind(pens, p) !== null)) row('Door number', (m) => void nthMark(ctx, m, 1), 17)
  row('Plant-eaters', ([mx, my]) => tile(ctx, mx, my, INK.grazer))
  row('Hunters', ([mx, my]) => tile(ctx, mx, my, INK.hunter))
  const lines: Readonly<Partial<Record<PaperLine['kind'], string>>> = { track: 'Track', hedge: 'Hedge', footbridge: 'Footbridge', culvert: 'Culvert' }
  for (const kind of Object.keys(lines) as PaperLine['kind'][]) {
    const one = paper.lines.find((l) => l.kind === kind)
    if (one) row(lines[kind]!, ([mx, my]) => drawLine({ ctx, k: 1, at: (p) => [p.x, p.z] }, { kind, width: Math.min(6, Math.max(2, one.width)), at: [{ x: mx - swatch / 2, z: my }, { x: mx + swatch / 2, z: my }] }))
  }
  if (paper.ground.banks.length > 0) row('Bank', ([mx, my]) => {
    const [w, h] = [swatch / 2 - 1, 5]
    const ring: (readonly [number, number])[] = [[mx - w, my + h], [mx + w, my + h], [mx + w, my - h], [mx - w, my - h]]
    const shape = new Path2D()
    ring.forEach((p, i) => (i === 0 ? shape.moveTo(...p) : shape.lineTo(...p)))
    shape.closePath()
    drawBanks(ctx, shape, [ring])
  })
  if (paper.ground.houses.length > 0) row('Houses', ([mx, my]) => tile(ctx, mx, my, INK.roof))

  // Spread over the room there is, so a short legend does not leave a hole.
  const end = foot - 112
  spare = Math.max(0, Math.min(7, (end - y - tall) / Math.max(1, rows.length - 1)))
  for (const draw of rows) draw()

  // North and the scale, above the corner a hand holds.
  compass(ctx, area.x + 19, foot - 86)
  const bar = BAR * c.k
  const sx = area.x + 2
  const sy = foot - 46
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = INK.navy
    ctx.fillRect(sx + i * bar, sy, bar, 4.6)
    ctx.fillStyle = i === 0 ? INK.cream : INK.navy
    ctx.fillRect(sx + i * bar + 0.8, sy + 0.8, bar - 1.6, 3)
  }
  ;[0, BAR, BAR * 2].forEach((m, i) => {
    const set = { text: i === 2 ? `${m} m` : `${m}`, font: TYPE.label, size: LEAST_TYPE - 1 }
    const { w } = sizeOf(ctx, set)
    say(ctx, set, i === 0 ? sx : sx + i * bar - (i === 2 ? w - 3 : w / 2), sy - 10)
  })
}

const tile = (ctx: Ctx, mx: number, my: number, ink: string): void => {
  ctx.fillStyle = INK.navy
  ctx.fillRect(mx - 17, my - 5.4, 34, 10.8)
  ctx.fillStyle = ink
  ctx.fillRect(mx - 15.8, my - 4.2, 31.6, 8.4)
}

function centred(ctx: Ctx, s: Parameters<typeof say>[1], mid: number, y: number): void {
  say(ctx, s, mid - sizeOf(ctx, s).w / 2, y)
}

/** North, the one arrow on the sheet, its letter over its point. */
function compass(ctx: Ctx, x: number, y: number): void {
  ctx.beginPath()
  ctx.arc(x, y + 4, 12.5, 0, Math.PI * 2)
  ctx.fillStyle = INK.cream
  ctx.fill()
  ctx.strokeStyle = INK.navy
  ctx.lineWidth = 1.3
  ctx.stroke()
  for (const [side, ink] of [[-1, INK.red], [1, INK.navy]] as const) {
    ctx.beginPath()
    ctx.moveTo(x, y - 7.5)
    ctx.lineTo(x + side * 6, y + 13)
    ctx.lineTo(x, y + 9)
    ctx.closePath()
    ctx.fillStyle = ink
    ctx.fill()
  }
  const n = { text: 'N', font: TYPE.name, size: 11 }
  const { w } = sizeOf(ctx, n)
  say(ctx, n, x - w / 2, y - 18.5)
}
