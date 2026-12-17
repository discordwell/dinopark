/**
 * Unit `fp-view`. The map in your hands (R42, R56): the park as built, in day inks on map paper, on
 * the face of the held `fp.map`; what differs from it in blue ink; held a while, a circle grows over
 * where you are and shows it larger as it closes. No typed text. Drawn from the HUD's `MapView`,
 * numbers in MAP_FACE (src/core/data/look.ts). The builder's own isometric picture replaces the
 * ground here when its export exists (asked of the builder lane, 2026-12-17).
 */
import * as T from 'three'
import type { MapGround, MapView } from '../../contract/view.ts'
import { MAP } from '../../core/data/breach.ts'
import { MAP_FACE } from '../../core/data/look.ts'
import { SITE } from '../../core/data/scale.ts'
import { forward } from '../../core/geom/vec2.ts'

const F = MAP_FACE
const INK: Readonly<Record<MapGround, string>> = F.ground

/** Canvas pixels per site cell and the site's top-left corner on the canvas, for one drawing of the park. */
interface Frame { readonly px: number; readonly x0: number; readonly y0: number }

export interface MapFace {
  /** Puts the map's picture on the `face` mesh of an `fp.map` instance. */
  attach(root: T.Object3D): void
  /** Draws `map` on the face; cheap when nothing shown has changed. */
  draw(map: MapView): void
  dispose(): void
}

export function createMapFace(): MapFace {
  const canvas = document.createElement('canvas')
  canvas.width = F.pixels[0]
  canvas.height = F.pixels[1]
  const ctx = canvas.getContext('2d')!
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  const material = new T.MeshBasicMaterial({ map: texture, toneMapped: false })
  const margin = F.margin
  const px = Math.min((canvas.width - 2 * margin) / SITE.width, (canvas.height - 2 * margin) / SITE.height)
  const whole: Frame = { px, x0: (canvas.width - px * SITE.width) / 2, y0: (canvas.height - px * SITE.height) / 2 }
  let shown = ''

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
      const grow = map.circle ? Math.min(1, Math.max(0, (map.raisedSeconds - MAP.circleAfterSeconds) / F.circleGrowSeconds)) : 0
      const key = JSON.stringify([map.notes.length, map.circle && [map.circle.x.toFixed(2), map.circle.y.toFixed(2), map.circle.radius.toFixed(2)], grow.toFixed(2), map.facing.toFixed(2)])
      if (key === shown) return
      shown = key
      paper(ctx, canvas.width, canvas.height)
      park(ctx, map, whole)
      if (map.circle && grow > 0) {
        const c = map.circle
        const r = F.circleShare * canvas.height * (0.35 + 0.65 * grow)
        const cx = Math.min(canvas.width - r - 2, Math.max(r + 2, whole.x0 + c.x * whole.px))
        const cy = Math.min(canvas.height - r - 2, Math.max(r + 2, whole.y0 + c.y * whole.px))
        const near = r / c.radius
        ctx.save()
        ctx.beginPath()
        ctx.arc(cx, cy, r, 0, Math.PI * 2)
        ctx.clip()
        paper(ctx, canvas.width, canvas.height)
        park(ctx, map, { px: near, x0: cx - c.x * near, y0: cy - c.y * near })
        you(ctx, cx, cy, map.facing, Math.max(4, r * 0.12))
        ctx.restore()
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

function paper(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.fillStyle = F.paper
  ctx.fillRect(0, 0, w, h)
}

/** The park as built: ground, pens, then the built places, then the blue ink, in `f`'s scale. */
function park(ctx: CanvasRenderingContext2D, map: MapView, f: Frame): void {
  const { px, x0, y0 } = f
  const cell = (x: number, y: number): [number, number] => [x0 + x * px, y0 + y * px]
  map.ground.forEach((g, i) => {
    const [x, y] = cell(i % SITE.width, Math.floor(i / SITE.width))
    ctx.fillStyle = INK[g]
    // A hair over a cell, so no paper shows between neighbours.
    ctx.fillRect(x, y, px + 0.6, px + 0.6)
  })
  ctx.lineWidth = Math.max(1.5, px * 0.08)
  ctx.strokeStyle = F.line
  for (const p of map.pens) {
    const [x, y] = cell(p.x, p.y)
    ctx.strokeRect(x, y, p.side * px, p.side * px)
  }
  for (const m of map.markers) {
    const [x, y] = cell(m.x, m.y)
    const s = Math.max(3, px * 0.32)
    if (m.kind === 'station') {
      ctx.fillStyle = F.line
      ctx.fillRect(x - s / 2, y - s / 2, s, s)
    } else if (m.kind === 'strongpoint') {
      ctx.fillStyle = F.gold
      ctx.beginPath()
      ctx.moveTo(x, y - s)
      ctx.lineTo(x + s, y)
      ctx.lineTo(x, y + s)
      ctx.lineTo(x - s, y)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
    } else if (m.kind === 'relay' || m.kind === 'relayOn') {
      ctx.fillStyle = F.red
      ctx.fillRect(x - s / 3, y - s / 3, (2 * s) / 3, (2 * s) / 3)
    }
  }
  ctx.strokeStyle = F.blue
  ctx.fillStyle = F.blue
  ctx.lineWidth = Math.max(2, px * 0.1)
  ctx.lineCap = 'round'
  for (const n of map.notes) {
    const [x, y] = cell(n.x, n.y)
    const s = Math.max(4, px * 0.45)
    ctx.beginPath()
    switch (n.kind) {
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
}

/** You, at the circle's centre: a red point with the way you face. */
function you(ctx: CanvasRenderingContext2D, x: number, y: number, yaw: number, s: number): void {
  const d = forward(yaw)
  ctx.fillStyle = F.red
  ctx.strokeStyle = F.line
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(x + d.x * s * 1.6, y + d.z * s * 1.6)
  ctx.lineTo(x - d.z * s * 0.8 - d.x * s * 0.6, y + d.x * s * 0.8 - d.z * s * 0.6)
  ctx.lineTo(x + d.z * s * 0.8 - d.x * s * 0.6, y - d.x * s * 0.8 - d.z * s * 0.6)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
}
