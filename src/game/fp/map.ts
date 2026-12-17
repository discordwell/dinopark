/**
 * Unit `fp-view`. The breach map (hold M), drawn on a canvas from the MapView: the walk and service
 * roads as ways, pens outlined and named, relays numbered (filled when on, a ring of the time held
 * so far when not), stations with who waits there and whether they still hold their flare, the
 * strongpoint, packs and danger as unlabelled marks, and you with your heading. Labels are placed
 * so none overlaps another or a mark, and none leaves the frame; one that cannot fit is dropped.
 */
import type { MapGround, MapMarker, MapView } from '../../contract/view.ts'
import { SITE } from '../../core/data/scale.ts'
import { forward } from '../../core/geom/vec2.ts'

const CELL = 24
const MARGIN = 8
const LEGEND = 26
export const MAP_SIZE = { width: SITE.width * CELL + 2 * MARGIN, height: SITE.height * CELL + 2 * MARGIN + LEGEND }

const GROUND: Readonly<Record<MapGround, string>> = {
  meadow: '#15252a',
  forest: '#183a2b',
  water: '#1e4c69',
  pen: '#33291f',
  building: '#3a4247',
  walk: '#15252a',
  road: '#15252a',
}

export interface Rect { readonly x: number; readonly y: number; readonly w: number; readonly h: number }
export interface LabelAsk {
  readonly text: string
  readonly w: number
  readonly h: number
  /** The mark it names: centre and radius, in canvas pixels. */
  readonly ax: number
  readonly ay: number
  readonly r: number
  /** Kept even when every place overlaps something (you, the strongpoint). */
  readonly must: boolean
  /** Places to try instead of around the mark, in order. */
  readonly spots?: readonly Rect[]
}

const overlaps = (a: Rect, b: Rect): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
const inside = (a: Rect, b: Rect): boolean => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h

/**
 * Places each label beside its mark, in order (put the most important first): right, left, above,
 * below, then the corners. A place must lie inside `frame` and clear every placed label and every
 * mark in `marks`. A label with no clear place is null, unless it `must` show: then it takes the
 * place inside the frame that overlaps least.
 */
export function placeLabels(asks: readonly LabelAsk[], marks: readonly Rect[], frame: Rect): (Rect | null)[] {
  const placed: Rect[] = []
  return asks.map((a) => {
    const gap = a.r + 3
    const candidates: readonly Rect[] = a.spots ?? [
      { x: a.ax + gap, y: a.ay - a.h / 2, w: a.w, h: a.h },
      { x: a.ax - gap - a.w, y: a.ay - a.h / 2, w: a.w, h: a.h },
      { x: a.ax - a.w / 2, y: a.ay - gap - a.h, w: a.w, h: a.h },
      { x: a.ax - a.w / 2, y: a.ay + gap, w: a.w, h: a.h },
      { x: a.ax + gap, y: a.ay - gap - a.h, w: a.w, h: a.h },
      { x: a.ax + gap, y: a.ay + gap, w: a.w, h: a.h },
      { x: a.ax - gap - a.w, y: a.ay - gap - a.h, w: a.w, h: a.h },
      { x: a.ax - gap - a.w, y: a.ay + gap, w: a.w, h: a.h },
    ]
    const own = { x: a.ax - a.r, y: a.ay - a.r, w: 2 * a.r, h: 2 * a.r }
    const others = marks.filter((m) => !overlaps(m, own))
    const clash = (c: Rect) => placed.filter((p) => overlaps(p, c)).length + others.filter((m) => overlaps(m, c)).length
    const fits = candidates.filter((c) => inside(c, frame))
    const clear = fits.find((c) => clash(c) === 0)
    const chosen = clear ?? (a.must ? [...fits].sort((p, q) => clash(p) - clash(q))[0] ?? clampInto(candidates[0]!, frame) : null)
    if (chosen) placed.push(chosen)
    return chosen
  })
}

const clampInto = (r: Rect, frame: Rect): Rect => ({
  ...r,
  x: Math.min(Math.max(r.x, frame.x), frame.x + frame.w - r.w),
  y: Math.min(Math.max(r.y, frame.y), frame.y + frame.h - r.h),
})

const px = (cells: number) => MARGIN + cells * CELL

export function drawMap(canvas: HTMLCanvasElement, map: MapView): void {
  const { width: W, height: H } = MAP_SIZE
  if (canvas.width !== W || canvas.height !== H) [canvas.width, canvas.height] = [W, H]
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.fillStyle = '#0b1418'
  ctx.fillRect(0, 0, W, H)
  const at = (i: number) => ({ x: i % SITE.width, y: Math.floor(i / SITE.width) })

  // Ground.
  map.ground.forEach((g, i) => {
    const { x, y } = at(i)
    ctx.fillStyle = GROUND[g]
    ctx.fillRect(px(x), px(y), CELL, CELL)
  })
  // Danger: where a loose large animal hunts, hatched.
  ctx.strokeStyle = 'rgba(255,110,70,.22)'
  ctx.lineWidth = 1
  for (const t of map.markers.filter((m) => m.kind === 'territory')) {
    const x0 = px(t.x - 0.5)
    const y0 = px(t.y - 0.5)
    ctx.beginPath()
    for (let k = -CELL; k < CELL; k += 6) {
      ctx.moveTo(x0 + Math.max(0, k), y0 + Math.max(0, -k))
      ctx.lineTo(x0 + Math.min(CELL, CELL + k), y0 + Math.min(CELL, CELL - k))
    }
    ctx.stroke()
  }
  // Ways: a line from each paved cell's centre to each paved neighbour, the walk over the roads.
  const way = (g: MapGround | undefined) => g === 'walk' || g === 'road'
  for (const kind of ['road', 'walk'] as const) {
    ctx.strokeStyle = kind === 'walk' ? '#e6d49d' : '#7f877e'
    ctx.lineWidth = kind === 'walk' ? 6 : 4
    ctx.lineCap = 'round'
    ctx.beginPath()
    map.ground.forEach((g, i) => {
      if (g !== kind) return
      const { x, y } = at(i)
      const cx = px(x + 0.5)
      const cy = px(y + 0.5)
      ctx.moveTo(cx, cy)
      ctx.lineTo(cx + 0.01, cy)
      const east = x + 1 < SITE.width ? map.ground[i + 1] : undefined
      const south = map.ground[i + SITE.width]
      if (way(east)) {
        ctx.moveTo(cx, cy)
        ctx.lineTo(cx + CELL, cy)
      }
      if (way(south)) {
        ctx.moveTo(cx, cy)
        ctx.lineTo(cx, cy + CELL)
      }
    })
    ctx.stroke()
  }
  // Pens: outlined, dashed where the animal is out.
  ctx.lineWidth = 2
  for (const p of map.pens) {
    ctx.strokeStyle = p.loose ? '#ff7d5c' : '#d8c99c'
    ctx.setLineDash(p.loose ? [6, 4] : [])
    ctx.strokeRect(px(p.x) + 1, px(p.y) + 1, p.side * CELL - 2, p.side * CELL - 2)
  }
  ctx.setLineDash([])

  // Marks, then labels placed around them.
  const marks: Rect[] = []
  const asks: (LabelAsk & { colour: string })[] = []
  ctx.font = '12px ui-sans-serif, system-ui, sans-serif'
  const ask = (m: MapMarker, text: string, r: number, colour: string, must = false) => {
    if (!text) return
    asks.push({ text, w: ctx.measureText(text).width + 6, h: 15, ax: px(m.x), ay: px(m.y), r, must, colour })
  }
  const by = (kind: MapMarker['kind']) => map.markers.filter((m) => m.kind === kind)
  for (const m of [...by('pack'), ...by('tunnel')]) {
    ctx.fillStyle = m.kind === 'pack' ? '#ff6a5a' : '#8fd0ff'
    ctx.beginPath()
    ctx.arc(px(m.x), px(m.y), 3.5, 0, 2 * Math.PI)
    ctx.fill()
    marks.push({ x: px(m.x) - 4, y: px(m.y) - 4, w: 8, h: 8 })
  }
  for (const m of by('strongpoint')) {
    const x = px(m.x)
    const y = px(m.y)
    ctx.fillStyle = '#b6ff8a'
    ctx.beginPath()
    ctx.moveTo(x, y - 10)
    ctx.lineTo(x + 10, y)
    ctx.lineTo(x, y + 10)
    ctx.lineTo(x - 10, y)
    ctx.closePath()
    ctx.fill()
    marks.push({ x: x - 10, y: y - 10, w: 20, h: 20 })
    ask(m, m.label, 10, '#d9ffc4', true)
  }
  for (const m of by('station')) {
    const x = px(m.x)
    const y = px(m.y)
    ctx.fillStyle = '#5fc8ff'
    ctx.fillRect(x - 7, y - 7, 14, 14)
    if (m.flare) {
      ctx.fillStyle = '#ff3b2a'
      ctx.beginPath()
      ctx.arc(x + 7, y - 7, 4, 0, 2 * Math.PI)
      ctx.fill()
    }
    marks.push({ x: x - 8, y: y - 11, w: 19, h: 19 })
    ask(m, m.label, 9, '#cdeeff')
  }
  for (const m of [...by('relay'), ...by('relayOn')]) {
    const x = px(m.x)
    const y = px(m.y)
    const on = m.kind === 'relayOn'
    ctx.fillStyle = on ? '#ffe27a' : '#1b2a30'
    ctx.beginPath()
    ctx.arc(x, y, 9, 0, 2 * Math.PI)
    ctx.fill()
    ctx.lineWidth = 2
    ctx.strokeStyle = on ? '#ffe27a' : '#8d989c'
    ctx.stroke()
    if (!on && (m.progress ?? 0) > 0) {
      ctx.strokeStyle = '#ffe27a'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.arc(x, y, 9, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * (m.progress ?? 0))
      ctx.stroke()
    }
    ctx.fillStyle = on ? '#1b2a30' : '#e8eef0'
    ctx.font = 'bold 11px ui-sans-serif, system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(m.label, x, y + 4)
    ctx.textAlign = 'left'
    ctx.font = '12px ui-sans-serif, system-ui, sans-serif'
    marks.push({ x: x - 10, y: y - 10, w: 20, h: 20 })
  }
  for (const m of by('player')) {
    const x = px(m.x)
    const y = px(m.y)
    const f = forward(map.facing)
    const side = { x: -f.z, z: f.x }
    ctx.fillStyle = '#ffffff'
    ctx.strokeStyle = '#0b1418'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(x + f.x * 11, y + f.z * 11)
    ctx.lineTo(x - f.x * 7 + side.x * 7, y - f.z * 7 + side.z * 7)
    ctx.lineTo(x - f.x * 3, y - f.z * 3)
    ctx.lineTo(x - f.x * 7 - side.x * 7, y - f.z * 7 - side.z * 7)
    ctx.closePath()
    ctx.stroke()
    ctx.fill()
    marks.push({ x: x - 11, y: y - 11, w: 22, h: 22 })
    ask(m, m.label, 11, '#ffffff', true)
  }
  // Pen names sit inside their pens (top, bottom or middle), else just above, so a mark is never covered.
  for (const p of map.pens) {
    const text = p.loose ? `${p.name} (out)` : p.name
    const w = ctx.measureText(text).width + 6
    const h = 15
    const left = px(p.x) + 3
    const top = px(p.y)
    const size = p.side * CELL
    const spots = [
      { x: left, y: top + 4, w, h },
      { x: left, y: top + size - h - 4, w, h },
      { x: left, y: top + size / 2 - h / 2, w, h },
      { x: left, y: top - h - 2, w, h },
      { x: left, y: top + size + 2, w, h },
    ]
    asks.push({ text, w, h, ax: left, ay: top, r: 0, must: false, colour: p.loose ? '#ffb29c' : '#e9dfbf', spots })
  }
  const frame = { x: 2, y: 2, w: W - 4, h: H - LEGEND - 2 }
  const order = [...asks].sort((a, b) => Number(b.must) - Number(a.must))
  const spots = placeLabels(order, marks, frame)
  order.forEach((a, i) => {
    const spot = spots[i]
    if (!spot) return
    ctx.fillStyle = 'rgba(8,14,18,.78)'
    ctx.fillRect(spot.x, spot.y, spot.w, spot.h)
    ctx.fillStyle = a.colour
    ctx.fillText(a.text, spot.x + 3, spot.y + 11.5)
  })

  // Legend.
  const ly = H - LEGEND / 2 + 4
  ctx.font = '12px ui-sans-serif, system-ui, sans-serif'
  ctx.fillStyle = '#c7d3d6'
  const items: [string, (x: number) => void][] = [
    ['walk', (x) => { ctx.fillStyle = '#e6d49d'; ctx.fillRect(x, ly - 6, 14, 4) }],
    ['relay (lit when on)', (x) => { ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.arc(x + 6, ly - 4, 5, 0, 7); ctx.fill() }],
    ['station', (x) => { ctx.fillStyle = '#5fc8ff'; ctx.fillRect(x, ly - 9, 10, 10) }],
    ['flare left', (x) => { ctx.fillStyle = '#ff3b2a'; ctx.beginPath(); ctx.arc(x + 5, ly - 4, 4, 0, 7); ctx.fill() }],
    ['pack', (x) => { ctx.fillStyle = '#ff6a5a'; ctx.beginPath(); ctx.arc(x + 4, ly - 4, 3.5, 0, 7); ctx.fill() }],
    ['danger', (x) => { ctx.strokeStyle = 'rgba(255,110,70,.6)'; ctx.lineWidth = 1; ctx.strokeRect(x, ly - 9, 10, 10) }],
  ]
  let x = MARGIN
  for (const [text, swatch] of items) {
    swatch(x)
    ctx.fillStyle = '#c7d3d6'
    ctx.fillText(text, x + 16, ly)
    x += 16 + ctx.measureText(text).width + 16
  }
}
