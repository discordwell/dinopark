/** The gondolas on the brochure sheet (brochure.ts): the cable from post to post with its cabins on it, its towers, and its stations under their striped roofs, in the line's own colours. */
import type { PaperRide } from '../../../contract/paper.ts'
import { lineInk } from '../../../assets/looks/brochure/gondola/index.ts'
import type { Box, SheetContext } from '../sheet.ts'
import { INK } from './ink.ts'

/** Half the way between the cable out and the cable home, and from one cabin to the next. */
const APART = 2.4, EVERY = 34
/** Half a station's roof. */
const ROOF = 8.4

export function drawCable({ ctx, at }: SheetContext, ride: PaperRide): void {
  const posts = ride.posts.map((p) => at(p.at)), cabins = lineInk[ride.ink.cabins], towers = lineInk[ride.ink.towers]
  const spans = [...posts.slice(1).map((q, i) => [posts[i]!, q] as const), ...(ride.ring ? [[posts.at(-1)!, posts[0]!] as const] : [])]
  ctx.save()
  ctx.lineCap = 'round'
  for (const [ink, width] of [[INK.cream, 2.6], [INK.navy, 0.9]] as const) for (const [a, b] of spans) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), [nx, ny] = [(-(b[1] - a[1]) / l) * APART, ((b[0] - a[0]) / l) * APART]
    ctx.strokeStyle = ink
    ctx.lineWidth = width
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(a[0] + nx * s, a[1] + ny * s); ctx.lineTo(b[0] + nx * s, b[1] + ny * s); ctx.stroke() }
  }
  ride.posts.forEach((p, i) => {
    if (p.station) return
    const [x, y] = posts[i]!
    ctx.beginPath(); ctx.moveTo(x - 4, y + 5); ctx.lineTo(x, y - 6.5); ctx.lineTo(x + 4, y + 5)
    ctx.strokeStyle = INK.navy; ctx.lineWidth = 3; ctx.stroke()
    ctx.strokeStyle = towers; ctx.lineWidth = 1.5; ctx.stroke()
  })
  for (const [a, b] of spans) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), [ux, uy] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
    for (let m = EVERY / 2, k = 0; m < l - 6; m += EVERY / 2, k++) {
      if (m < ROOF + 5 || m > l - ROOF - 5) continue
      const s = k % 2 ? 1 : -1, x = a[0] + ux * m - uy * APART * s, y = a[1] + uy * m + ux * APART * s
      ctx.beginPath(); ctx.roundRect(x - 2.6, y + 0.4, 5.2, 4.4, 1.3)
      ctx.fillStyle = cabins; ctx.fill()
      ctx.strokeStyle = INK.navy; ctx.lineWidth = 0.8; ctx.stroke()
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 0.6); ctx.stroke()
    }
  }
  ctx.restore()
}

/** A station: a round roof in eight gores, a lamp's knob on top. */
export function drawStation({ ctx, at }: SheetContext, ride: PaperRide, i: number): Box {
  const [x, y] = at(ride.posts[i]!.at), inks = [lineInk[ride.ink.cabins], INK.cream]
  ctx.save()
  ctx.beginPath(); ctx.rect(x - ROOF * 0.72, y, ROOF * 1.44, ROOF * 0.9)
  ctx.fillStyle = lineInk[ride.ink.towers]; ctx.fill()
  ctx.strokeStyle = INK.navy; ctx.lineWidth = 1; ctx.stroke()
  for (let g = 0; g < 8; g++) {
    ctx.beginPath(); ctx.moveTo(x, y - 3.4)
    ctx.ellipse(x, y - 1, ROOF, ROOF * 0.62, 0, (g * Math.PI) / 4, ((g + 1) * Math.PI) / 4)
    ctx.closePath()
    ctx.fillStyle = inks[g % 2]!; ctx.fill()
  }
  ctx.beginPath(); ctx.ellipse(x, y - 1, ROOF, ROOF * 0.62, 0, 0, Math.PI * 2)
  ctx.strokeStyle = INK.navy; ctx.lineWidth = 1.2; ctx.stroke()
  ctx.beginPath(); ctx.arc(x, y - 3.6, 1.5, 0, Math.PI * 2)
  ctx.fillStyle = lineInk[ride.ink.lamps]; ctx.fill(); ctx.lineWidth = 0.8; ctx.stroke()
  ctx.restore()
  return { x: x - ROOF - 0.6, y: y - ROOF * 0.62 - 1.6, w: ROOF * 2 + 1.2, h: ROOF * 1.52 + 2.2 }
}
