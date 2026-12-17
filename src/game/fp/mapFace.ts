/**
 * Unit `fp-view`. The map in your hands (R42, R56): the builder's own picture of the park by day
 * (src/game/builder/parkPicture.ts, its isometric camera and day inks) on map paper, on the face of
 * the held `fp.map`; what differs from the park as built in blue ink; held a while, a circle grows
 * over where you are and shows it larger as it closes. No typed text. Drawn from the HUD's
 * `MapView`, numbers in MAP_FACE (src/core/data/look.ts). Without the builder's picture (a scenery
 * with no plan) the ground is drawn cell by cell in the same inks.
 */
import * as T from 'three'
import type { MapNoteKind } from '../../contract/breach.ts'
import type { MapGround, MapView } from '../../contract/view.ts'
import { MAP } from '../../core/data/breach.ts'
import { MAP_FACE } from '../../core/data/look.ts'
import { SITE } from '../../core/data/scale.ts'
import { forward } from '../../core/geom/vec2.ts'

const F = MAP_FACE
const INK: Readonly<Record<MapGround, string>> = F.ground

/** The builder's picture of the park and where a ground point in world metres lies on it, 0 to 1 from the top left. */
export interface Picture {
  readonly canvas: HTMLCanvasElement
  toPicture(x: number, z: number): { u: number; v: number }
}

export interface MapFace {
  /** Puts the map's picture on the `face` mesh of an `fp.map` instance. */
  attach(root: T.Object3D): void
  /** Draws `map` on the face; cheap when nothing shown has changed. */
  draw(map: MapView): void
  dispose(): void
}

/** `picture` is asked for on the first draw (it renders once); `metres` is a site cell's side. */
export function createMapFace(picture: () => Picture | null, metres: number): MapFace {
  const canvas = document.createElement('canvas')
  canvas.width = F.pixels[0]
  canvas.height = F.pixels[1]
  const ctx = canvas.getContext('2d')!
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  const material = new T.MeshBasicMaterial({ map: texture, toneMapped: false })
  const W = canvas.width
  const H = canvas.height
  const margin = F.margin
  // The cell-by-cell fallback's scale: the whole site inside the margin.
  const px = Math.min((W - 2 * margin) / SITE.width, (H - 2 * margin) / SITE.height)
  const grid = { px, x0: (W - px * SITE.width) / 2, y0: (H - px * SITE.height) / 2 }
  let pic: Picture | null | undefined
  let shown = ''

  // R42: the part of the builder's picture the park stands on, at the face's shape (`fitted`).
  let crop = { x: 0, y: 0, w: 1, h: 1 }
  /** A point of the site in canvas pixels: on the builder's picture, or on the fallback's grid. */
  const at = (cx: number, cy: number): [number, number] => {
    if (!pic) return [grid.x0 + cx * grid.px, grid.y0 + cy * grid.px]
    const { u, v } = pic.toPicture(cx * metres, cy * metres)
    return [margin + ((u - crop.x) / crop.w) * (W - 2 * margin), margin + ((v - crop.y) / crop.h) * (H - 2 * margin)]
  }
  /** The builder's picture, its park filling the paper. */
  const paint = (): void => {
    if (!pic) return
    const { width, height } = pic.canvas
    ctx.drawImage(pic.canvas, crop.x * width, crop.y * height, crop.w * width, crop.h * height, margin, margin, W - 2 * margin, H - 2 * margin)
  }

  return {
    attach(root) {
      root.traverse((o) => {
        if (!(o instanceof T.Mesh) || o.name !== 'face') return
        // The face's own UVs point into the look's sheet; ours span the quad once.
        const geometry = (o.geometry as T.BufferGeometry).clone()
        geometry.computeBoundingBox()
        const box = geometry.boundingBox!
        const pos = geometry.getAttribute('position') as T.BufferAttribute
        const uv = new Float32Array(pos.count * 2)
        for (let i = 0; i < pos.count; i++) {
          uv[2 * i] = (pos.getX(i) - box.min.x) / (box.max.x - box.min.x)
          uv[2 * i + 1] = (pos.getY(i) - box.min.y) / (box.max.y - box.min.y)
        }
        geometry.setAttribute('uv', new T.BufferAttribute(uv, 2))
        o.geometry = geometry
        o.material = material
      })
    },
    draw(map) {
      if (pic === undefined) {
        pic = picture()
        if (pic) crop = fitted(pic, map, metres, (W - 2 * margin) / (H - 2 * margin))
      }
      const grow = map.circle ? Math.min(1, Math.max(0, (map.raisedSeconds - MAP.circleAfterSeconds) / F.circleGrowSeconds)) : 0
      const key = JSON.stringify([map.notes.length, map.circle && [map.circle.x.toFixed(2), map.circle.y.toFixed(2)], grow.toFixed(2), map.facing.toFixed(2)])
      if (key === shown) return
      shown = key
      ctx.fillStyle = F.paper
      ctx.fillRect(0, 0, W, H)
      if (pic) paint()
      else cells(ctx, map, grid)
      // A note is about a site cell across on the paper, so the broken command center reads at a glance.
      const [ox, oy] = at(0, 0)
      const [ux, uy] = at(1, 0)
      const ink = Math.max(F.noteMin, Math.hypot(ux - ox, uy - oy) * F.noteCells)
      for (const n of map.notes) note(ctx, n.kind, ...at(n.x, n.y), ink, F.noteLine)
      plan(ctx, map, at, ink, F.noteLine)
      if (map.circle && grow > 0) {
        const c = map.circle
        const r = F.circleShare * H * (0.35 + 0.65 * grow)
        const [px0, py0] = at(c.x, c.y)
        const near = circleZoom(at, c, r)
        const cx = Math.min(W - r - 2, Math.max(r + 2, px0))
        const cy = Math.min(H - r - 2, Math.max(r + 2, py0))
        ctx.save()
        ctx.beginPath()
        ctx.arc(cx, cy, r, 0, Math.PI * 2)
        ctx.clip()
        // The same map again, `near` times larger about where you are.
        ctx.translate(cx, cy)
        ctx.scale(near, near)
        ctx.translate(-px0, -py0)
        ctx.fillStyle = F.paper
        ctx.fillRect(px0 - r / near, py0 - r / near, (2 * r) / near, (2 * r) / near)
        if (pic) paint()
        else cells(ctx, map, grid)
        for (const n of map.notes) note(ctx, n.kind, ...at(n.x, n.y), ink / near, F.noteLine / near)
        plan(ctx, map, at, ink / near, F.noteLine / near)
        ctx.restore()
        // The way you face, as the map draws it (the builder's picture turns north up and to the left).
        const f = forward(map.facing)
        const [ax, ay] = at(c.x + f.x, c.y + f.z)
        const along = Math.max(1e-6, Math.hypot(ax - px0, ay - py0))
        you(ctx, cx, cy, (ax - px0) / along, (ay - py0) / along, r * F.arrowShare)
        ctx.lineWidth = 3
        ctx.strokeStyle = F.line
        ctx.beginPath()
        ctx.arc(cx, cy, r, 0, Math.PI * 2)
        ctx.stroke()
        // R88: a stop of the man's route that the circle covers on the paper but cannot show (it hid the
        // first leg, round five's replay) shows on the circle's rim in its direction, as its own mark.
        for (const stop of map.route) {
          const [sx, sy] = at(stop.x, stop.y)
          const dx = (sx - px0) * near
          const dy = (sy - py0) * near
          const d = Math.hypot(dx, dy)
          const covered = Math.hypot(sx - cx, sy - cy) <= r
          if (d <= r || !covered) continue
          rimMark(ctx, stop.kind, cx + (dx / d) * r, cy + (dy / d) * r, ink * F.rimShare, F.noteLine)
        }
      }
      texture.needsUpdate = true
    },
    dispose() {
      texture.dispose()
      material.dispose()
    },
  }
}

/**
 * R56, the second stranger's night: how many times larger the circle draws the map round you, so that
 * `MAP_FACE.circleCells` across and down fill its radius `r`; one zoom every time it opens, whatever the
 * rules' closing circle says. `at` puts a site cell on the face's canvas.
 */
export function circleZoom(at: (x: number, y: number) => readonly [number, number], you: { readonly x: number; readonly y: number }, r: number): number {
  const [px, py] = at(you.x, you.y)
  const [ex, ey] = at(you.x + MAP_FACE.circleCells, you.y)
  const [sx, sy] = at(you.x, you.y + MAP_FACE.circleCells)
  const spread = (Math.hypot(ex - px, ey - py) + Math.hypot(sx - px, sy - py)) / 2
  return r / Math.max(1e-6, spread)
}

/**
 * R42: the share of the builder's picture (0 to 1 from the top left) that the park as built stands on:
 * its walk, roads, pens and buildings and every place the map marks, `MAP_FACE.fitCells` round them,
 * widened to the face's `aspect` about its middle and kept inside the picture. The picture frames the
 * whole site; the park sits small in its field until it is cut out like this.
 */
export function fitted(pic: Picture, map: MapView, metres: number, aspect: number): { x: number; y: number; w: number; h: number } {
  const xs: number[] = []
  const ys: number[] = []
  map.ground.forEach((g, i) => {
    if (g === 'walk' || g === 'road' || g === 'pen' || g === 'building') xs.push(i % SITE.width) && ys.push(Math.floor(i / SITE.width))
  })
  for (const m of map.markers) if (m.kind !== 'player' && m.kind !== 'territory' && m.kind !== 'pack') xs.push(Math.floor(m.x)) && ys.push(Math.floor(m.y))
  if (xs.length === 0) return { x: 0, y: 0, w: 1, h: 1 }
  const pad = F.fitCells
  const [x0, x1, y0, y1] = [Math.min(...xs) - pad, Math.max(...xs) + 1 + pad, Math.min(...ys) - pad, Math.max(...ys) + 1 + pad]
  const corners = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => pic.toPicture(x! * metres, y! * metres))
  const us = corners.map((c) => c.u)
  const vs = corners.map((c) => c.v)
  const { width, height } = pic.canvas
  // In picture pixels, so the shape is the shape seen.
  let w = (Math.max(...us) - Math.min(...us)) * width
  let h = (Math.max(...vs) - Math.min(...vs)) * height
  if (w / h < aspect) w = h * aspect
  else h = w / aspect
  w = Math.min(w, width)
  h = Math.min(h, height)
  const cx = ((Math.max(...us) + Math.min(...us)) / 2) * width
  const cy = ((Math.max(...vs) + Math.min(...vs)) / 2) * height
  const x = Math.min(width - w, Math.max(0, cx - w / 2))
  const y = Math.min(height - h, Math.max(0, cy - h / 2))
  return { x: x / width, y: y / height, w: w / width, h: h / height }
}

/** The park cell by cell, in the builder's day inks, when there is no picture of it. */
function cells(ctx: CanvasRenderingContext2D, map: MapView, f: { readonly px: number; readonly x0: number; readonly y0: number }): void {
  const { px, x0, y0 } = f
  map.ground.forEach((g, i) => {
    ctx.fillStyle = INK[g]
    // A hair over a cell, so no paper shows between neighbours.
    ctx.fillRect(x0 + (i % SITE.width) * px, y0 + Math.floor(i / SITE.width) * px, px + 0.6, px + 0.6)
  })
  ctx.lineWidth = Math.max(1.5, px * 0.08)
  ctx.strokeStyle = F.line
  for (const p of map.pens) ctx.strokeRect(x0 + p.x * px, y0 + p.y * px, p.side * px, p.side * px)
}

/**
 * R79, R88: the man's plan, drawn on the map before you pick it up, in the same blue ink and with no
 * word: his route. A blot at the relay to throw first, a line from it to the station it wakes, a ring
 * round that station, and the line on to a double ring round the strongpoint, where you are going.
 * Each line stops at the marks it joins, so the rings stay whole.
 */
function plan(ctx: CanvasRenderingContext2D, map: MapView, at: (x: number, y: number) => readonly [number, number], s: number, line: number): void {
  ctx.strokeStyle = F.blue
  ctx.fillStyle = F.blue
  ctx.lineWidth = line
  ctx.lineCap = 'round'
  const reach = (kind: MapView['route'][number]['kind']) => s * (kind === 'relay' ? F.relayMark : kind === 'station' ? F.stationRing : F.goalRing + F.ringGap)
  const stops = map.route.map((stop) => ({ kind: stop.kind, at: at(stop.x, stop.y) }))
  ctx.beginPath()
  stops.forEach((stop, i) => {
    const [x, y] = stop.at
    if (stop.kind === 'relay') {
      ctx.moveTo(x + reach('relay'), y)
      ctx.arc(x, y, reach('relay'), 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
    }
    const rings = stop.kind === 'goal' ? [F.goalRing, F.goalRing + F.ringGap] : stop.kind === 'station' ? [F.stationRing] : []
    for (const r of rings) {
      ctx.moveTo(x + s * r, y)
      ctx.arc(x, y, s * r, 0, Math.PI * 2)
    }
    const next = stops[i + 1]
    if (!next) return
    const [nx, ny] = next.at
    const d = Math.hypot(nx - x, ny - y)
    const from = reach(stop.kind)
    const to = reach(next.kind)
    if (d <= from + to) return
    const ux = (nx - x) / d
    const uy = (ny - y) / d
    ctx.moveTo(x + ux * from, y + uy * from)
    ctx.lineTo(nx - ux * to, ny - uy * to)
  })
  ctx.stroke()
}

/** A stop of the man's route as a small copy of its own mark on the circle's rim, on paper so it reads over the line. */
function rimMark(ctx: CanvasRenderingContext2D, kind: MapView['route'][number]['kind'], x: number, y: number, s: number, line: number): void {
  const rings = kind === 'goal' ? [F.goalRing, F.goalRing + F.ringGap] : kind === 'station' ? [F.stationRing] : []
  const outer = s * (rings.at(-1) ?? F.relayMark)
  ctx.fillStyle = F.paper
  ctx.beginPath()
  ctx.arc(x, y, outer + line, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = F.blue
  ctx.fillStyle = F.blue
  ctx.lineWidth = line
  ctx.beginPath()
  if (kind === 'relay') {
    ctx.arc(x, y, s * F.relayMark, 0, Math.PI * 2)
    ctx.fill()
    return
  }
  for (const r of rings) {
    ctx.moveTo(x + s * r, y)
    ctx.arc(x, y, s * r, 0, Math.PI * 2)
  }
  ctx.stroke()
}

/** One note in blue ink, `s` across, its strokes `line` wide: bold enough to survive the night's print of the map in your hands. */
function note(ctx: CanvasRenderingContext2D, kind: MapNoteKind, x: number, y: number, s: number, line: number): void {
  ctx.strokeStyle = F.blue
  ctx.lineWidth = line
  ctx.lineCap = 'round'
  ctx.beginPath()
  switch (kind) {
    case 'fenceDown':
      // A zigzag across the broken fence.
      ctx.moveTo(x - s, y - s * 0.3)
      for (let k = 1; k <= 4; k++) ctx.lineTo(x - s + (k * s) / 2, y + (k % 2 ? s * 0.3 : -s * 0.3))
      break
    case 'relayDead':
      ctx.arc(x, y, s * 0.6, 0, Math.PI * 2)
      break
    case 'relayRestored':
      ctx.arc(x, y, s * 0.6, 0, Math.PI * 2)
      ctx.moveTo(x - s * 0.3, y)
      ctx.lineTo(x - s * 0.05, y + s * 0.3)
      ctx.lineTo(x + s * 0.35, y - s * 0.3)
      break
    case 'body':
      ctx.moveTo(x - s * 0.5, y - s * 0.5)
      ctx.lineTo(x + s * 0.5, y + s * 0.5)
      ctx.moveTo(x + s * 0.5, y - s * 0.5)
      ctx.lineTo(x - s * 0.5, y + s * 0.5)
      break
    case 'brokenIn':
      // Ringed and hatched over the building: the ring reads on the grass round a building drawn in blue.
      ctx.moveTo(x + s, y)
      ctx.arc(x, y, s, 0, Math.PI * 2)
      for (let k = -1; k <= 1; k++) {
        ctx.moveTo(x - s * 0.6 + k * s * 0.5, y + s * 0.6)
        ctx.lineTo(x + s * 0.6 + k * s * 0.5, y - s * 0.6)
      }
      break
    case 'wreck':
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 4
        ctx.moveTo(x - Math.cos(a) * s * 0.6, y - Math.sin(a) * s * 0.6)
        ctx.lineTo(x + Math.cos(a) * s * 0.6, y + Math.sin(a) * s * 0.6)
      }
      break
  }
  ctx.stroke()
}

/**
 * You, at the circle's centre: a red arrowhead `length` pixels from its notched tail to its tip
 * toward (dx, dy), the way you face on the map, outlined so it reads at the night's print (F11).
 */
function you(ctx: CanvasRenderingContext2D, x: number, y: number, dx: number, dy: number, length: number): void {
  const s = length / 2
  const px = -dy
  const py = dx
  ctx.fillStyle = F.red
  ctx.strokeStyle = F.line
  ctx.lineWidth = Math.max(2, length * 0.08)
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(x + dx * s, y + dy * s)
  ctx.lineTo(x - dx * s + px * s * 0.75, y - dy * s + py * s * 0.75)
  ctx.lineTo(x - dx * s * 0.45, y - dy * s * 0.45)
  ctx.lineTo(x - dx * s - px * s * 0.75, y - dy * s - py * s * 0.75)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
}
