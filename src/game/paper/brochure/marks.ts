/** The brochure sheet's marks (brochure.ts): fences, gates, decks, hatches and the kit's pictures standing on the ground. */
import type { PaperFence } from '../../../contract/paper.ts'
import type { WayIn } from '../../../core/data/waysIn.ts'
import type { Box, SheetContext } from '../sheet.ts'
import type { PictureOf } from '../pictures.ts'
import { INK, TYPE, type Ctx } from './ink.ts'

type Point = readonly [number, number]

export function outline(ctx: Ctx, points: readonly Point[]): void {
  ctx.beginPath()
  points.forEach((p, i) => (i === 0 ? ctx.moveTo(...p) : ctx.lineTo(...p)))
  ctx.closePath()
}

/** Walks a closed outline, calling `each` every `every` units with the point and the side's direction. */
function round(points: readonly Point[], every: number, each: (p: Point, dir: Point) => void): void {
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length]!
    const l = Math.hypot(q[0] - p[0], q[1] - p[1])
    const n = Math.max(1, Math.round(l / every))
    const dir: Point = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]
    for (let k = 0; k < n; k++) each([p[0] + (dir[0] * l * k) / n, p[1] + (dir[1] * l * k) / n], dir)
  })
}

/** How wide a moat lies inside its fence. */
export const MOAT = 6

export function fence(ctx: Ctx, points: readonly Point[], kind: PaperFence): void {
  ctx.save()
  ctx.lineJoin = 'miter'
  if (kind === 'moat') {
    ctx.save()
    outline(ctx, points)
    ctx.clip()
    ctx.strokeStyle = INK.waterLine
    ctx.lineWidth = MOAT * 2 + 1.6
    ctx.stroke()
    ctx.strokeStyle = INK.water
    ctx.lineWidth = MOAT * 2
    ctx.stroke()
    ctx.restore()
  }
  outline(ctx, points)
  if (kind === 'electric') {
    ctx.strokeStyle = INK.navy
    ctx.lineWidth = 4
    ctx.stroke()
    ctx.strokeStyle = INK.gold
    ctx.lineWidth = 1.8
    ctx.stroke()
    round(points, 14, (p) => bolt(ctx, p, 1))
  } else {
    ctx.strokeStyle = INK.navy
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.fillStyle = INK.navy
    round(points, 7, (p) => ctx.fillRect(p[0] - 1.6, p[1] - 1.6, 3.2, 3.2))
  }
  ctx.restore()
}

/** The mark of an electric fence: a gold bolt on a navy disc. */
export function bolt(ctx: Ctx, [x, y]: Point, s: number): void {
  ctx.beginPath()
  ctx.arc(x, y, 3.2 * s, 0, Math.PI * 2)
  ctx.fillStyle = INK.navy
  ctx.fill()
  ctx.beginPath()
  ;([[0.9, -2.5], [-1.5, 0.5], [-0.1, 0.5], [-0.9, 2.5], [1.5, -0.5], [0.1, -0.5]] as const).forEach(([dx, dy], i) => (i === 0 ? ctx.moveTo(x + dx * s, y + dy * s) : ctx.lineTo(x + dx * s, y + dy * s)))
  ctx.closePath()
  ctx.fillStyle = INK.gold
  ctx.fill()
}

const turned = (ctx: Ctx, [x, y]: Point, out: Point, draw: () => void): void => {
  ctx.save()
  ctx.translate(x, y)
  // Its own up (0, -1) is the way out of the pen.
  ctx.rotate(Math.atan2(out[0], -out[1]))
  draw()
  ctx.restore()
}

/** A gate in a fence, `out` the way out of the pen: keepers' yellow and black, guests' red and white, the animal's own plain steel. */
export function gate(ctx: Ctx, p: Point, out: Point, kind: 'keepers' | 'guests' | 'animals'): Box {
  const half = kind === 'animals' ? 5 : 6.4
  turned(ctx, p, out, () => {
    if (kind === 'animals') {
      ctx.fillStyle = INK.navy
      ctx.fillRect(-half - 1, -1.9, 2 * half + 2, 3.8)
      ctx.fillStyle = INK.steel
      ctx.fillRect(-half, -1, 2 * half, 2)
      return
    }
    ctx.fillStyle = INK.navy
    ctx.fillRect(-half - 2.6, -3.6, 2 * half + 5.2, 7.2)
    const [ground, stripe] = kind === 'keepers' ? [INK.gold, INK.navy] : [INK.cream, INK.red]
    ctx.save()
    ctx.beginPath()
    ctx.rect(-half, -2.5, 2 * half, 5)
    ctx.clip()
    ctx.fillStyle = ground
    ctx.fillRect(-half, -2.5, 2 * half, 5)
    ctx.fillStyle = stripe
    for (let x = -half - 2.5; x < half + 2; x += 4.3) {
      ctx.beginPath()
      ctx.moveTo(x, 2.5)
      ctx.lineTo(x + 2.1, 2.5)
      ctx.lineTo(x + (kind === 'keepers' ? 4.6 : 2.1), -2.5)
      ctx.lineTo(x + (kind === 'keepers' ? 2.5 : 0), -2.5)
      ctx.closePath()
      ctx.fill()
    }
    ctx.restore()
  })
  return { x: p[0] - 9.2, y: p[1] - 9.2, w: 18.4, h: 18.4 }
}

/** A pen's public front: the deck against its fence, its awning in the park's red and white, its steps down to the path. */
export function deck(ctx: Ctx, onFence: Point, out: Point, tower: boolean): Box {
  const [w, d] = [23, 9]
  turned(ctx, onFence, out, () => {
    ctx.lineJoin = 'round'
    ctx.fillStyle = INK.navy
    ctx.fillRect(-w / 2 - 1, -d - 1.6, w + 2, d + 1.4)
    ctx.fillStyle = '#e9b766'
    ctx.fillRect(-w / 2, -d - 0.6, w, d - 0.6)
    // The awning over the rail, and the steps beside it.
    const stripes = 6
    const [from, wide] = [-w / 2 + 6.6, w - 6.6]
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? INK.red : INK.cream
      ctx.fillRect(from + (wide * i) / stripes, -d - 0.6, wide / stripes, d - 2.6)
    }
    ctx.fillStyle = INK.cream
    ctx.fillRect(-w / 2, -d - 0.6, 5.4, d - 0.6)
    ctx.strokeStyle = INK.navy
    ctx.lineWidth = 0.7
    ctx.beginPath()
    for (let i = 1; i < 5; i++) {
      ctx.moveTo(-w / 2, -d - 0.6 + (i * (d - 0.6)) / 5)
      ctx.lineTo(-w / 2 + 5.4, -d - 0.6 + (i * (d - 0.6)) / 5)
    }
    ctx.moveTo(-w / 2 + 6, -d - 0.6)
    ctx.lineTo(-w / 2 + 6, -1.2)
    ctx.stroke()
    if (tower) {
      ctx.beginPath()
      ctx.arc(3.3, -d / 2 - 1, 4.4, 0, Math.PI * 2)
      ctx.fillStyle = INK.gold
      ctx.fill()
      ctx.lineWidth = 1.2
      ctx.stroke()
    }
  })
  const [cx, cy] = [onFence[0] + (out[0] * d) / 2, onFence[1] + (out[1] * d) / 2]
  return out[0] === 0 ? { x: cx - w / 2 - 1, y: cy - d / 2 - 1, w: w + 2, h: d + 2 } : { x: cx - d / 2 - 1, y: cy - w / 2 - 1, w: d + 2, h: w + 2 }
}

/** Where the mark of a thing that lies in a house goes, on the house's picture `box`: where the thing is, and never at the picture's edge, where it is taken for what stands beside the house. */
export function markOn([x, y]: Point, box: Box): Point {
  const keep = (v: number, from: number, long: number): number => { const in_ = Math.min(11, long / 2); return Math.max(from + in_, Math.min(from + long - in_, v)) }
  return [keep(x, box.x, box.w), keep(y, box.y, box.h)]
}
/** R402: how an area's own way runs under the ground from its house to the hall: two fine broken lines side by side, as a gallery is drawn on a plan. */
export function gallery(ctx: Ctx, runs: readonly Point[]): void {
  ctx.save()
  ctx.lineJoin = 'round'
  for (const [color, width, dash] of [['#fbf3da', 6.2, []], [INK.navy, 5, [5.5, 3.4]], ['#fbf3da', 2.4, []]] as const) {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.setLineDash([...dash])
    ctx.beginPath()
    runs.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)))
    ctx.stroke()
  }
  ctx.restore()
}
/** R402: the plate that shows an area's own way down, the picture its boards have (ways/a-signs.ts), nearly twice as large as a hatch: a sack on a chute, an egg in a nest, a net with a wing in it, a cabin on its cable. */
export function wayMark(ctx: Ctx, [x, y]: Point, way: WayIn, r = 11.5): Box {
  ctx.save()
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fillStyle = INK.navy
  ctx.fill()
  ctx.beginPath()
  ctx.arc(x, y, r * 0.86, 0, Math.PI * 2)
  ctx.fillStyle = '#ffc23d'
  ctx.fill()
  ctx.clip()
  ctx.strokeStyle = INK.navy
  ctx.fillStyle = INK.navy
  ctx.lineCap = 'round'
  const line = (width: number, ...of: readonly Point[]): void => { ctx.lineWidth = r * width; ctx.beginPath(); of.forEach(([a, b], i) => (i === 0 ? ctx.moveTo(x + a * r, y + b * r) : ctx.lineTo(x + a * r, y + b * r))); ctx.stroke() }
  if (way === 'feed') {
    line(0.17, [-0.8, -0.28], [0.12, 0.42], [0.8, 0.5])
    ctx.translate(x - 0.02 * r, y - 0.2 * r)
    ctx.rotate(0.65)
    ctx.beginPath()
    ctx.ellipse(0, 0, r * 0.42, r * 0.27, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillRect(-r * 0.6, -r * 0.13, r * 0.26, r * 0.26)
  } else if (way === 'nest') {
    ctx.beginPath()
    ctx.ellipse(x, y - 0.12 * r, r * 0.29, r * 0.4, 0, 0, Math.PI * 2)
    ctx.fillStyle = '#fbf3da'
    ctx.fill()
    ctx.lineWidth = r * 0.09
    ctx.stroke()
    for (const k of [0, 1, 2]) { ctx.lineWidth = r * 0.12; ctx.beginPath(); ctx.arc(x, y - (0.34 - 0.13 * k) * r, r * 0.72, Math.PI * (0.16 + 0.04 * k), Math.PI * (0.84 - 0.04 * k)); ctx.stroke() }
  } else if (way === 'cable') {
    // A cabin on its cable.
    line(0.12, [-1, -0.36], [1, -0.72])
    line(0.12, [0, -0.54], [0, -0.16])
    ctx.fillRect(x - r * 0.46, y - r * 0.2, r * 0.92, r * 0.74)
    ctx.fillStyle = '#fbf3da'
    for (const k of [-0.3, 0.06]) ctx.fillRect(x + r * k, y - r * 0.06, r * 0.24, r * 0.26)
  } else {
    for (const k of [-1.1, -0.66, -0.22, 0.22, 0.66, 1.1]) { line(0.055, [k - 0.7, -0.9], [k + 0.7, 0.9]); line(0.055, [k + 0.7, -0.9], [k - 0.7, 0.9]) }
    ctx.beginPath()
    for (const [i, [a, b]] of ([[-0.62, 0.34], [-0.1, -0.5], [0.66, -0.12], [0.3, 0.06], [0.22, 0.38], [-0.08, 0.22], [-0.24, 0.5]] as const).entries()) if (i === 0) ctx.moveTo(x + a * r, y + b * r); else ctx.lineTo(x + a * r, y + b * r)
    ctx.closePath()
    ctx.fill()
  }
  ctx.restore()
  return { x: x - r, y: y - r, w: 2 * r, h: 2 * r }
}
/** 520: which of its kind an animal is, on a disc of that number's own colour: two in one coat are told apart by it on the map and on the doors below. */
const NTH = ['#12313c', '#b3261e', '#1f6f54', '#6a3d8f'] as const
export function nthMark(ctx: Ctx, [x, y]: Point, nth: number, r = 6.8): Box {
  for (const [share, ink] of [[1, INK.cream], [0.88, NTH[(nth - 1) % NTH.length]!]] as const) {
    ctx.beginPath()
    ctx.arc(x, y, r * share, 0, Math.PI * 2)
    ctx.fillStyle = ink
    ctx.fill()
  }
  ctx.save()
  ctx.font = `900 ${r * 1.6}px ${TYPE.name}, "Arial Black", "DejaVu Sans", Verdana, sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = INK.cream
  ctx.fillText(String(nth), x, y + r * 0.56)
  ctx.restore()
  return { x: x - r, y: y - r, w: 2 * r, h: 2 * r }
}
/** The keepers' hatch: a round steel lid with its hand wheel, five spokes and a hub (built/lantern.ts says why not three). */
export function hatch(ctx: Ctx, [x, y]: Point, r = 6.4): Box {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fillStyle = INK.navy
  ctx.fill()
  ctx.beginPath()
  ctx.arc(x, y, r * 0.78, 0, Math.PI * 2)
  ctx.fillStyle = '#c9d6d8'
  ctx.fill()
  ctx.strokeStyle = INK.navy
  ctx.lineWidth = r * 0.12
  ctx.beginPath()
  ctx.arc(x, y, r * 0.52, 0, Math.PI * 2)
  for (let i = 0; i < 5; i++) {
    const a = Math.PI / 2 + (i * Math.PI * 2) / 5
    ctx.moveTo(x, y)
    ctx.lineTo(x + Math.cos(a) * r * 0.52, y - Math.sin(a) * r * 0.52)
  }
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(x, y, r * 0.17, 0, Math.PI * 2)
  ctx.fillStyle = INK.navy
  ctx.fill()
  return { x: x - r, y: y - r, w: 2 * r, h: 2 * r }
}

/**
 * A way up out of a cut, larger than life, for it is what is looked for from below: four treads, each wider than the last toward its head,
 * white on navy. `at`: its foot; `up`: the way it goes.
 */
export function stairs(ctx: Ctx, at: Point, up: Point): Box {
  const [long, treads] = [13, 4]
  ctx.save()
  ctx.translate(at[0], at[1])
  // Its own up (0, -1) is the way it goes.
  ctx.rotate(Math.atan2(up[0], -up[1]))
  const half = (k: number): number => 3.1 + k * 1
  ctx.beginPath()
  ctx.moveTo(-half(0) - 1.5, 1.6)
  ctx.lineTo(half(0) + 1.5, 1.6)
  ctx.lineTo(half(treads) + 1.5, -long - 1.4)
  ctx.lineTo(-half(treads) - 1.5, -long - 1.4)
  ctx.closePath()
  ctx.fillStyle = INK.navy
  ctx.fill()
  ctx.fillStyle = INK.cream
  for (let k = 0; k < treads; k++) ctx.fillRect(-half(k), -((k + 1) * long) / treads + 0.6, 2 * half(k), long / treads - 1.2)
  ctx.restore()
  const [cx, cy] = [at[0] + (up[0] * long) / 2, at[1] + (up[1] * long) / 2]
  const reach = Math.max(Math.abs(up[0]), Math.abs(up[1])) > 0.9 ? [Math.abs(up[0]) * 8 + Math.abs(up[1]) * 8.6, Math.abs(up[1]) * 8 + Math.abs(up[0]) * 8.6] as const : [10, 10] as const
  return { x: cx - reach[0], y: cy - reach[1], w: 2 * reach[0], h: 2 * reach[1] }
}

/** Pixels of the sheet to one of its units at SHEET.pixels, so a picture is printed pixel for pixel. */
const FINE = 4

/**
 * One of the kit's models printed `width` units wide with its foot at `foot` (or its middle at it, `middle`), a navy line
 * round its whole shape as the brochure draws everything. Returns the box it covers.
 */
export function stand(c: Pick<SheetContext, 'ctx' | 'pictures'>, of: Omit<PictureOf, 'scale'>, foot: Point, width: number, { middle = false, line = 1.1, flip = false }: { readonly middle?: boolean; readonly line?: number; readonly flip?: boolean } = {}): Box {
  // The scale at which the picture is `width` units wide, rounded so that parks share what is drawn once.
  const scale = Math.round(((width * FINE) / c.pictures.measure(of).wide) * 50) / 50
  const picture = c.pictures.take({ ...of, scale })
  const shape = c.pictures.shape({ ...of, scale }, INK.navy)
  const [w, h] = [picture.canvas.width / FINE, picture.canvas.height / FINE]
  const x = middle ? foot[0] - w / 2 : foot[0] - (flip ? w - picture.foot.x / FINE : picture.foot.x / FINE)
  const y = middle ? foot[1] - h / 2 : foot[1] - picture.foot.y / FINE
  c.ctx.save()
  if (flip) {
    c.ctx.translate(2 * x + w, 0)
    c.ctx.scale(-1, 1)
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2
    c.ctx.drawImage(shape.canvas, x + Math.cos(a) * line, y + Math.sin(a) * line, w, h)
  }
  c.ctx.drawImage(picture.canvas, x, y, w, h)
  c.ctx.restore()
  return { x: x - line, y: y - line, w: w + 2 * line, h: h + 2 * line }
}

/** How tall a model prints for each unit of its width. */
export function shapeOf(c: Pick<SheetContext, 'pictures'>, of: Omit<PictureOf, 'scale'>): number {
  const { wide, tall } = c.pictures.measure(of)
  return tall / wide
}

/** First aid: a cream cross on the kit's red. */
export function cross(ctx: Ctx, [x, y]: Point, s: number): void {
  ctx.fillStyle = INK.navy
  ctx.beginPath()
  ctx.roundRect(x - s - 0.9, y - s - 0.9, 2 * s + 1.8, 2 * s + 1.8, s * 0.42)
  ctx.fill()
  ctx.fillStyle = INK.red
  ctx.beginPath()
  ctx.roundRect(x - s, y - s, 2 * s, 2 * s, s * 0.3)
  ctx.fill()
  ctx.fillStyle = INK.cream
  ctx.fillRect(x - s * 0.24, y - s * 0.7, s * 0.48, s * 1.4)
  ctx.fillRect(x - s * 0.7, y - s * 0.24, s * 1.4, s * 0.48)
}
