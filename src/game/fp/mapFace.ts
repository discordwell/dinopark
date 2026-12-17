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

  /** A point of the site in canvas pixels: on the builder's picture, or on the fallback's grid. */
  const at = (cx: number, cy: number): [number, number] => {
    if (!pic) return [grid.x0 + cx * grid.px, grid.y0 + cy * grid.px]
    const { u, v } = pic.toPicture(cx * metres, cy * metres)
    return [margin + u * (W - 2 * margin), margin + v * (H - 2 * margin)]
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
      if (pic === undefined) pic = picture()
      const grow = map.circle ? Math.min(1, Math.max(0, (map.raisedSeconds - MAP.circleAfterSeconds) / F.circleGrowSeconds)) : 0
      const key = JSON.stringify([map.notes.length, map.circle && [map.circle.x.toFixed(2), map.circle.y.toFixed(2), map.circle.radius.toFixed(2)], grow.toFixed(2), map.facing.toFixed(2)])
      if (key === shown) return
      shown = key
      ctx.fillStyle = F.paper
      ctx.fillRect(0, 0, W, H)
      if (pic) ctx.drawImage(pic.canvas, margin, margin, W - 2 * margin, H - 2 * margin)
      else cells(ctx, map, grid)
      const ink = Math.max(4, H * 0.022)
      for (const n of map.notes) note(ctx, n.kind, ...at(n.x, n.y), ink)
      if (map.circle && grow > 0) {
        const c = map.circle
        const r = F.circleShare * H * (0.35 + 0.65 * grow)
        const [px0, py0] = at(c.x, c.y)
        // How many canvas pixels the circle's radius spans on the whole map, across and down.
        const [ex, ey] = at(c.x + c.radius, c.y)
        const [sx, sy] = at(c.x, c.y + c.radius)
        const spread = (Math.hypot(ex - px0, ey - py0) + Math.hypot(sx - px0, sy - py0)) / 2
        const near = r / Math.max(1e-6, spread)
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
        if (pic) ctx.drawImage(pic.canvas, margin, margin, W - 2 * margin, H - 2 * margin)
        else cells(ctx, map, grid)
        for (const n of map.notes) note(ctx, n.kind, ...at(n.x, n.y), ink / near)
        ctx.restore()
        // The way you face, as the map draws it (the builder's picture turns north up and to the left).
        const f = forward(map.facing)
        const [ax, ay] = at(c.x + f.x, c.y + f.z)
        const along = Math.max(1e-6, Math.hypot(ax - px0, ay - py0))
        you(ctx, cx, cy, (ax - px0) / along, (ay - py0) / along, Math.max(4, r * 0.1))
        ctx.lineWidth = 3
        ctx.strokeStyle = F.line
        ctx.beginPath()
        ctx.arc(cx, cy, r, 0, Math.PI * 2)
        ctx.stroke()
      }
      texture.needsUpdate = true
    },
    dispose() {
      texture.dispose()
      material.dispose()
    },
  }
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

/** One note in blue ink, `s` across. */
function note(ctx: CanvasRenderingContext2D, kind: MapNoteKind, x: number, y: number, s: number): void {
  ctx.strokeStyle = F.blue
  ctx.lineWidth = Math.max(1, s * 0.22)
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
      // Hatched over the building.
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

/** You, at the circle's centre: a red point toward (dx, dy), the way you face on the map. */
function you(ctx: CanvasRenderingContext2D, x: number, y: number, dx: number, dy: number, s: number): void {
  ctx.fillStyle = F.red
  ctx.strokeStyle = F.line
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(x + dx * s * 1.6, y + dy * s * 1.6)
  ctx.lineTo(x - dy * s * 0.8 - dx * s * 0.6, y + dx * s * 0.8 - dy * s * 0.6)
  ctx.lineTo(x + dy * s * 0.8 - dx * s * 0.6, y - dx * s * 0.8 - dy * s * 0.6)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
}
