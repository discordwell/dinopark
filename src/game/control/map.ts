/**
 * The park as the control screen draws it: pale lines on black glass, from the builder's own angle, so the player knows
 * their own ground at a glance. Drawn once for a frame of ground and kept; what moves is drawn over it (picture.ts).
 */
import { CELL_WORLD_METRES } from '../../core/data/scale.ts'
import { runFor } from '../../core/frontback/coaster.ts'
import { postsOf } from '../../core/frontback/coasterAct.ts'
import { headM, postAt, ropeAt, ropeOf } from '../../core/frontback/line.ts'
import { boxesOf, joinsOf, kindOn, middleOf } from '../../core/frontback/pieces.ts'
import { FINE, FH, FW, GROUND, PER_CELL, SITE_X, SITE_Y, cellMiddle, groundOf, type Spot } from '../../core/control/ground.ts'
import { doorOf, penEnds, sideOf, squareCells, xOf, yOf, type FbPark } from '../../core/frontback/park.ts'
import { createRng } from '../../core/rng.ts'
import { onScreen, type Lens } from '../../core/view/controlFrame.ts'
import { LOOK } from './look.ts'

type Ctx = CanvasRenderingContext2D
const poly = (c: Ctx, v: Lens, spots: readonly (Spot & { readonly up?: number })[], close = true): void => {
  c.beginPath()
  spots.forEach((s, i) => { const p = onScreen(v, s, s.up ?? 0); if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y) })
  if (close) c.closePath()
}
const square = (x: number, y: number, w: number, h = w): Spot[] => [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }]

/** Runs of squares of one kind along each row, as strips: far fewer shapes than squares. */
function strips(v: Lens, c: Ctx, is: (i: number) => boolean): void {
  c.beginPath()
  for (let y = 0; y < FH; y++) {
    for (let x = 0; x < FW; x++) {
      if (!is(y * FW + x)) continue
      let end = x
      while (end + 1 < FW && is(y * FW + end + 1)) end++
      square(x * FINE - 0.15, y * FINE - 0.15, (end - x + 1) * FINE + 0.3, FINE + 0.3).forEach((s, i) => { const p = onScreen(v, s); if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y) })
      c.closePath()
      x = end
    }
  }
}
/** The outline between squares that are and are not. */
function edges(v: Lens, c: Ctx, is: (i: number) => boolean): void {
  c.beginPath()
  const line = (a: Spot, b: Spot): void => { const p = onScreen(v, a), q = onScreen(v, b); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y) }
  const at = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < FW && y < FH && is(y * FW + x)
  for (let y = 0; y <= FH; y++) for (let x = 0; x <= FW; x++) {
    if (x < FW && at(x, y) !== at(x, y - 1)) line({ x: x * FINE, y: y * FINE }, { x: (x + 1) * FINE, y: y * FINE })
    if (y < FH && at(x, y) !== at(x - 1, y)) line({ x: x * FINE, y: y * FINE }, { x: x * FINE, y: (y + 1) * FINE })
  }
}

export interface MapPicture {
  readonly canvas: HTMLCanvasElement
}

/** One stand of trees: a few round crowns on short trunks. */
function tree(c: Ctx, v: Lens, s: Spot, size: number): void {
  const p = onScreen(v, s), r = size * v.k
  c.beginPath()
  c.moveTo(p.x, p.y)
  c.lineTo(p.x, p.y - r * 1.5)
  c.strokeStyle = LOOK.treeLine
  c.stroke()
  c.beginPath()
  c.ellipse(p.x, p.y - r * 1.9, r, r * 0.86, 0, 0, Math.PI * 2)
  c.fillStyle = LOOK.tree
  c.fill()
  c.stroke()
}

function block(c: Ctx, v: Lens, x: number, y: number, w: number, h: number, tall: number, lit = false): void {
  const a = { x, y: y + h }, b = { x: x + w, y: y + h }, d = { x: x + w, y }, o = { x, y }
  c.lineWidth = Math.max(1, v.k * 0.5)
  c.strokeStyle = lit ? '#9aa9ad' : '#7c898d'
  c.fillStyle = LOOK.wall
  poly(c, v, [a, b, { ...b, up: tall }, { ...a, up: tall }]); c.fill(); c.stroke()
  c.fillStyle = LOOK.wallDark
  poly(c, v, [b, d, { ...d, up: tall }, { ...b, up: tall }]); c.fill(); c.stroke()
  c.fillStyle = LOOK.roof
  poly(c, v, [{ ...o, up: tall }, { ...a, up: tall }, { ...b, up: tall }, { ...d, up: tall }]); c.fill(); c.stroke()
}

/** A mark on a roof, on the ground's own slant: what the building is. */
function roofMark(c: Ctx, v: Lens, x: number, y: number, tall: number, kind: string): void {
  const p = onScreen(v, { x, y }, tall)
  c.save()
  c.translate(p.x, p.y)
  c.transform(1, 0, 0, 0.62, 0, 0)
  const r = 5.6 * v.k
  c.strokeStyle = c.fillStyle = LOOK.line
  c.lineWidth = Math.max(1.4, v.k * 0.9)
  c.lineJoin = 'round'
  c.beginPath()
  if (kind === 'station') { c.moveTo(0, -r); c.lineTo(r * 0.85, -r * 0.55); c.quadraticCurveTo(r * 0.8, r * 0.7, 0, r); c.quadraticCurveTo(-r * 0.8, r * 0.7, -r * 0.85, -r * 0.55); c.closePath(); c.stroke() }
  else if (kind === 'yard') { for (const [dx, dy, s] of [[0, 0.35, 0.5], [-0.65, -0.2, 0.24], [-0.24, -0.62, 0.25], [0.24, -0.62, 0.25], [0.65, -0.2, 0.24]] as const) { c.moveTo(dx * r + s * r, dy * r); c.arc(dx * r, dy * r, s * r, 0, Math.PI * 2) } c.fill() }
  else if (kind === 'shelter') { c.moveTo(0, r); c.lineTo(0, -r); c.moveTo(-r, 0); c.lineTo(r, 0); c.stroke(); c.beginPath(); c.arc(0, 0, r * 1.35, 0, Math.PI * 2); c.stroke() }
  else if (kind === 'visitorCenter') { for (const s of [-1, 0, 1]) { c.moveTo(s * r * 0.75 + r * 0.24, -r * 0.4); c.arc(s * r * 0.75, -r * 0.4, r * 0.24, 0, Math.PI * 2); c.moveTo(s * r * 0.75, 0); c.lineTo(s * r * 0.75, r * 0.7) } c.stroke() }
  else if (kind === 'control') { c.arc(0, 0, r, 0, Math.PI * 2); c.moveTo(r * 0.35, 0); c.arc(0, 0, r * 0.35, 0, Math.PI * 2); c.stroke() }
  else { c.moveTo(-r * 0.4, -r); c.lineTo(-r * 0.4, 0); c.lineTo(-r * 0.9, r); c.lineTo(r * 0.9, r); c.lineTo(r * 0.4, 0); c.lineTo(r * 0.4, -r); c.stroke() }
  c.restore()
}

/** What stands up from the ground, back to front, so nearer things cover farther ones. */
export interface Standing {
  readonly depth: number
  draw(c: Ctx): void
  /** The part of the screen it may cover. */
  box(v: Lens): { readonly x0: number; readonly y0: number; readonly x1: number; readonly y1: number }
}

/** The still ground, and the standing things apart, to be drawn among what moves. */
export function drawMap(park: FbPark, v: Lens, width: number, height: number, ratio: number, out: ReadonlySet<number>): { readonly canvas: HTMLCanvasElement; readonly standing: readonly Standing[] } {
  const g = groundOf(park)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width * ratio)
  canvas.height = Math.round(height * ratio)
  const c = canvas.getContext('2d')!
  c.scale(ratio, ratio)
  c.fillStyle = LOOK.glass
  c.fillRect(0, 0, width, height)
  poly(c, v, square(0, 0, SITE_X, SITE_Y))
  c.fillStyle = LOOK.ground
  c.fill()
  c.save()
  c.clip()
  // Specks where cells meet: the ground reads as ground, and a move over it can be judged.
  c.fillStyle = LOOK.speck
  for (let y = 1; y < SITE_Y / CELL_WORLD_METRES; y++) for (let x = 1; x < SITE_X / CELL_WORLD_METRES; x++) {
    const p = onScreen(v, { x: x * CELL_WORLD_METRES, y: y * CELL_WORLD_METRES })
    c.fillRect(p.x - 2, p.y, 4, 1)
    c.fillRect(p.x, p.y - 1, 1, 3)
  }
  strips(v, c, (i) => g.kind[i] === GROUND.water)
  c.fillStyle = LOOK.water
  c.fill()
  c.strokeStyle = LOOK.wave
  c.lineWidth = 1
  edges(v, c, (i) => g.kind[i] === GROUND.water)
  c.stroke()
  c.beginPath()
  const ripple = createRng(park.mapSeed).fork('ripples')
  for (let i = 0; i < FW * FH; i++) {
    if (g.kind[i] !== GROUND.water || ripple.next() > 0.22) continue
    const p = onScreen(v, { x: ((i % FW) + 0.5) * FINE, y: (Math.floor(i / FW) + 0.5) * FINE })
    c.moveTo(p.x - 4 * v.k, p.y)
    c.lineTo(p.x + 4 * v.k, p.y)
  }
  c.stroke()
  // Lanes under paths: the keepers' ways narrow and dashed, the guests' broad and pale.
  strips(v, c, (i) => g.kind[i] === GROUND.road && g.path[i] === 0)
  c.fillStyle = LOOK.lane
  c.fill()
  edges(v, c, (i) => g.kind[i] === GROUND.road && g.path[i] === 0)
  c.strokeStyle = LOOK.laneLine
  c.setLineDash([3, 3])
  c.stroke()
  c.setLineDash([])
  strips(v, c, (i) => g.path[i] === 1)
  c.fillStyle = LOOK.path
  c.fill()
  // The pens: the ground inside, their fences, their animals' names.
  for (const p of park.pens) {
    const s = sideOf(p) * CELL_WORLD_METRES, x = xOf(p.corner) * CELL_WORLD_METRES, y = yOf(p.corner) * CELL_WORLD_METRES
    poly(c, v, square(x, y, s))
    c.fillStyle = LOOK.pen
    c.fill()
  }
  for (const gr of [...park.grounds.map((q) => q.cells), ...park.plots.map((q) => squareCells(q.corner, q.side) ?? [])]) {
    const cells = new Set(gr)
    const inside = (i: number): boolean => cells.has(Math.floor(Math.floor(i / FW) / PER_CELL) * (FW / PER_CELL) + Math.floor((i % FW) / PER_CELL))
    strips(v, c, inside)
    c.fillStyle = LOOK.pen
    c.fill()
    edges(v, c, inside)
    c.strokeStyle = LOOK.dim
    c.lineWidth = 1
    c.stroke()
  }
  c.restore()
  poly(c, v, square(0, 0, SITE_X, SITE_Y))
  c.strokeStyle = LOOK.edge
  c.lineWidth = 1.5
  c.stroke()

  const standing: Standing[] = []
  const deep = (s: Spot): number => s.x + s.y
  /** `ground`: the square of ground it stands on, `tall` metres high. */
  const add = (s: Spot, ground: readonly Spot[], tall: number, draw: (c: Ctx) => void): void => {
    const low = ground.map((q) => onScreen(v, q)), high = ground.map((q) => onScreen(v, q, tall))
    const xs = low.map((q) => q.x), box = { x0: Math.min(...xs) - 1, x1: Math.max(...xs) + 1, y0: Math.min(...high.map((q) => q.y)) - 1, y1: Math.max(...low.map((q) => q.y)) + 1 }
    standing.push({ depth: deep(s), draw, box: () => box })
  }
  // Fences stand up a little: two rails and posts, broken at the keepers' gate of a pen whose animal is out.
  for (const p of park.pens) {
    const s = sideOf(p) * CELL_WORLD_METRES, x = xOf(p.corner) * CELL_WORLD_METRES, y = yOf(p.corner) * CELL_WORLD_METRES
    const back = penEnds(p).back >= 0 ? cellMiddle(penEnds(p).back) : null
    const corners = square(x, y, s)
    const tall = 5
    corners.forEach((a, i) => {
      const b = corners[(i + 1) % 4]!
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
      add(i === 0 || i === 3 ? { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y) } : { x: Math.max(a.x, b.x) - 0.1, y: Math.max(a.y, b.y) - 0.1 }, [a, b], tall, (k) => {
        const gap = back && out.has(p.id) && Math.abs((back.x - mid.x) * (b.y - a.y) - (back.y - mid.y) * (b.x - a.x)) / s < CELL_WORLD_METRES * 0.7 && Math.hypot(back.x - mid.x, back.y - mid.y) < s * 0.8
        const n = Math.round(s / 8)
        k.strokeStyle = LOOK.fence
        k.lineWidth = Math.max(1, v.k * 0.42)
        k.beginPath()
        for (let j = 0; j <= n; j++) {
          const q = { x: a.x + ((b.x - a.x) * j) / n, y: a.y + ((b.y - a.y) * j) / n }
          const near = gap && back && Math.hypot(q.x - back.x, q.y - back.y) < CELL_WORLD_METRES * 0.72
          if (!near) { const p0 = onScreen(v, q), p1 = onScreen(v, q, tall); k.moveTo(p0.x, p0.y); k.lineTo(p1.x, p1.y) }
          if (j === n) break
          const r = { x: a.x + ((b.x - a.x) * (j + 1)) / n, y: a.y + ((b.y - a.y) * (j + 1)) / n }
          if (near || (gap && back && Math.hypot(r.x - back.x, r.y - back.y) < CELL_WORLD_METRES * 0.72)) continue
          for (const up of [tall, tall * 0.5]) { const p0 = onScreen(v, q, up), p1 = onScreen(v, r, up); k.moveTo(p0.x, p0.y); k.lineTo(p1.x, p1.y) }
        }
        k.stroke()
      })
    })
  }
  const TALL: Readonly<Record<string, number>> = { visitorCenter: 13, lab: 12, control: 10, station: 13, shelter: 12, yard: 9 }
  for (const b of park.buildings) {
    const x = xOf(b.corner) * CELL_WORLD_METRES + FINE, y = yOf(b.corner) * CELL_WORLD_METRES + FINE, s = 2 * CELL_WORLD_METRES - 2 * FINE
    const tall = TALL[b.kind] ?? 10
    add({ x: x + s * 0.72, y: y + s * 0.72 }, square(x, y, s), tall, (k) => {
      block(k, v, x, y, s, s, tall, true)
      roofMark(k, v, x + s / 2, y + s / 2, tall, b.kind)
      const d = cellMiddle(doorOf(b)), e = onScreen(v, { x: Math.min(x + s, Math.max(x, d.x)), y: Math.min(y + s, Math.max(y, d.y)) })
      k.fillStyle = LOOK.line
      k.fillRect(e.x - 2.5 * v.k, e.y - 4 * v.k, 5 * v.k, 4 * v.k)
    })
  }
  // The gondolas: a deck for each station, a stroke for each tower, and the cable over them.
  for (const l of park.lines ?? []) {
    const M = CELL_WORLD_METRES, rope = ropeOf(park, l)
    for (const p of l.posts) {
      const at = postAt(p), s = { x: at.x * M, y: at.y * M }, head = headM(park, p)
      if (p.what === 'station') { const x = s.x - M + FINE, y = s.y - M + FINE, side = 2 * M - 2 * FINE; add({ x: x + side * 0.72, y: y + side * 0.72 }, square(x, y, side), 9, (k) => block(k, v, x, y, side, side, 9)); continue }
      add(s, [s], head, (k) => {
        const a = onScreen(v, s), b = onScreen(v, s, head)
        k.strokeStyle = LOOK.fence
        k.lineWidth = Math.max(1, v.k * 0.9)
        k.beginPath(); k.moveTo(a.x, a.y); k.lineTo(b.x, b.y); k.moveTo(b.x - 4 * v.k, b.y); k.lineTo(b.x + 4 * v.k, b.y); k.stroke()
      })
    }
    for (const q of rope.spans) {
      const points = Array.from({ length: 9 }, (_, i) => ropeAt(rope, q.s + (q.long * i) / 8)), mid = points[4]!
      add({ x: mid.x * M, y: mid.y * M }, points.map((p) => ({ x: p.x * M, y: p.y * M })), Math.max(q.ha, q.hb), (k) => {
        k.strokeStyle = LOOK.dim
        k.lineWidth = Math.max(1, v.k * 0.3)
        k.beginPath()
        points.forEach((p, i) => { const o = onScreen(v, { x: p.x * M, y: p.y * M }, p.h); if (i) k.lineTo(o.x, o.y); else k.moveTo(o.x, o.y) })
        k.stroke()
      })
    }
  }
  // His coasters: the track over its posts, a mark at each, and the station; what a whole side of his zoo is made of, and what he knows his ground by.
  for (const t of park.coasters ?? []) {
    const M = CELL_WORLD_METRES, run = runFor(t)
    if (!run) continue
    const side = 2 * M - 2 * FINE, sx = xOf(t.station.corner) * M + FINE, sy = yOf(t.station.corner) * M + FINE
    add({ x: sx + side * 0.72, y: sy + side * 0.72 }, square(sx, sy, side), 11, (k) => block(k, v, sx, sy, side, side, 11))
    for (const cell of postsOf(park, t)) {
      const s = cellMiddle(cell), near = run.points.reduce((a, p) => (Math.hypot(p.x * M - s.x, p.y * M - s.y) < Math.hypot(a.x * M - s.x, a.y * M - s.y) ? p : a), run.points[0]!), foot = { x: near.x * M, y: near.y * M }
      add(foot, [foot], near.h, (k) => {
        const a = onScreen(v, foot), b = onScreen(v, foot, near.h)
        k.strokeStyle = LOOK.dim
        k.lineWidth = Math.max(0.8, v.k * 0.4)
        k.beginPath(); k.moveTo(a.x - 1.6 * v.k, a.y); k.lineTo(b.x, b.y); k.lineTo(a.x + 1.6 * v.k, a.y); k.stroke()
      })
    }
    for (const q of run.pieces) {
      const points = run.points.slice(q.a, q.b + 1).filter((_, i, all) => i % 3 === 0 || i === all.length - 1), mid = points[points.length >> 1]!
      add({ x: mid.x * M, y: mid.y * M }, points.map((p) => ({ x: p.x * M, y: p.y * M })), Math.max(...points.map((p) => p.h)), (k) => {
        k.strokeStyle = LOOK.fence
        k.lineWidth = Math.max(1, v.k * 0.9)
        k.beginPath()
        points.forEach((p, i) => { const o = onScreen(v, { x: p.x * M, y: p.y * M }, p.h); if (i) k.lineTo(o.x, o.y); else k.moveTo(o.x, o.y) })
        k.stroke()
      })
    }
  }
  // His garden: beds as dots on the ground; what stands in it by its own shape, as low as it is.
  const kinds = kindOn(park.decor)
  c.fillStyle = LOOK.treeLine
  for (const p of park.decor ?? []) {
    const at = middleOf(p), s = { x: at.x, y: at.z }
    if (p.kind === 'flowers') { for (const [dx, dy] of [[-1.7, -1.7], [1.7, -1.5], [0, 0], [-1.6, 1.7], [1.7, 1.7]] as const) { const o = onScreen(v, { x: s.x + dx, y: s.y + dy }); c.fillRect(o.x - 0.7 * v.k, o.y - 0.45 * v.k, 1.4 * v.k, 0.9 * v.k) } continue }
    if (p.kind === 'trees' || p.kind === 'shade') { const size = p.kind === 'shade' ? 3 : 2.4; add(s, square(s.x - size, s.y - size, size * 2), size * 3.4, (k) => { k.lineWidth = Math.max(0.8, v.k * 0.35); tree(k, v, s, size) }); continue }
    for (const b of boxesOf(p, joinsOf(p, kinds))) {
      const box = [{ x: b.x0, y: b.z0 }, { x: b.x1, y: b.z0 }, { x: b.x1, y: b.z1 }, { x: b.x0, y: b.z1 }]
      add({ x: (b.x0 + b.x1) / 2, y: (b.z0 + b.z1) / 2 }, box, b.to, (k) => {
        k.lineWidth = Math.max(0.8, v.k * 0.35)
        k.strokeStyle = p.kind === 'hedge' || p.kind === 'topiary' ? LOOK.treeLine : LOOK.dim
        k.fillStyle = p.kind === 'hedge' || p.kind === 'topiary' ? LOOK.tree : LOOK.wall
        // The two sides that are seen, and the top.
        for (const [i, j] of [[3, 2], [2, 1]] as const) { poly(k, v, [{ ...box[i]!, up: b.from }, { ...box[j]!, up: b.from }, { ...box[j]!, up: b.to }, { ...box[i]!, up: b.to }]); k.fill(); k.stroke() }
        poly(k, v, box.map((q) => ({ ...q, up: b.to }))); k.fill(); k.stroke()
      })
    }
  }
  // The island's own: a heart's houses and the resorts stand up, a yard has its rail, a runway lies.
  for (const p of park.stands ?? []) {
    const x = p.x * CELL_WORLD_METRES + FINE, y = p.y * CELL_WORLD_METRES + FINE, w = p.w * CELL_WORLD_METRES - 2 * FINE, h = p.d * CELL_WORLD_METRES - 2 * FINE
    // A pit is an edge and nothing in it.
    if (p.highM < 0) { poly(c, v, [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }]); c.fillStyle = LOOK.glass; c.fill(); c.strokeStyle = LOOK.dim; c.lineWidth = 1; c.stroke(); continue }
    if (p.walls === 'open' || p.walls === 'rail') {
      poly(c, v, [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }])
      c.fillStyle = LOOK.path
      c.fill()
      c.strokeStyle = LOOK.dim
      c.lineWidth = 1
      c.stroke()
      continue
    }
    const tall = 9 + p.storeys * 3.5
    add({ x: x + w * 0.72, y: y + h * 0.72 }, [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }], tall, (k) => block(k, v, x, y, w, h, tall, true))
  }
  // Rock and trees by their squares.
  const roll = createRng(park.mapSeed).fork('control:trees')
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
    const i = y * FW + x
    if (g.kind[i] === GROUND.trees) {
      const s = { x: (x + 0.25 + roll.next() * 0.5) * FINE, y: (y + 0.25 + roll.next() * 0.5) * FINE }, size = 2.7 + roll.next() * 1.3
      add(s, square(s.x - size, s.y - size, size * 2), size * 3.4, (k) => { k.lineWidth = Math.max(0.8, v.k * 0.35); tree(k, v, s, size) })
    } else if (g.kind[i] === GROUND.rock && x % 2 === 0 && y % 2 === 0) {
      const s = { x: x * FINE, y: y * FINE }, tall = 4 + roll.next() * 9
      add({ x: s.x + FINE * 1.7, y: s.y + FINE * 1.7 }, square(s.x, s.y, FINE * 2), tall, (k) => {
        k.lineWidth = 1
        k.strokeStyle = LOOK.rockLine
        k.fillStyle = LOOK.rock
        const o = square(s.x, s.y, FINE * 2), m = { x: s.x + FINE * (0.6 + 0.8 * ((x * 7) % 5) / 5), y: s.y + FINE, up: tall }
        for (const [a, b] of [[3, 2], [2, 1]] as const) { poly(k, v, [o[a]!, o[b]!, m]); k.fill(); k.stroke() }
      })
    }
  }
  standing.sort((a, b) => a.depth - b.depth)
  for (const s of standing) s.draw(c)
  return { canvas, standing }
}
