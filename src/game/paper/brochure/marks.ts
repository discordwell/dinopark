/** What is drawn small in the look's own inks: the number of an animal among its kind, a hatch, and the kit's pictures standing, for the plates over the doors below (animal.ts) and the sheet. */
import type { Box } from '../sheet.ts'
import type { PictureOf, Pictures } from '../pictures.ts'
import { INK, TYPE, type Ctx } from './ink.ts'

type Point = readonly [number, number]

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

/** Pixels of the sheet to one of its units at SHEET.pixels, so a picture is printed pixel for pixel. */
const FINE = 4

/**
 * One of the kit's models printed `width` units wide with its foot at `foot` (or its middle at it, `middle`), a navy line
 * round its whole shape as the brochure draws everything. Returns the box it covers.
 */
export function stand(c: { readonly ctx: Ctx; readonly pictures: Pictures }, of: Omit<PictureOf, 'scale'>, foot: Point, width: number, { middle = false, line = 1.1, flip = false }: { readonly middle?: boolean; readonly line?: number; readonly flip?: boolean } = {}): Box {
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
export function shapeOf(c: { readonly pictures: Pictures }, of: Omit<PictureOf, 'scale'>): number {
  const { wide, tall } = c.pictures.measure(of)
  return tall / wide
}

