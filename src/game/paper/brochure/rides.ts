/**
 * The gondolas on the brochure sheet (brochure.ts): the cable from post to post with its cabins on it, its towers, and its stations under their striped roofs, in the line's own colours;
 * and the coasters (R326): the rails on their sleepers as they run, and the station's striped awning.
 */
import type { PaperGlass, PaperRide, PaperTrack } from '../../../contract/paper.ts'
import { lineInk } from '../../../assets/looks/brochure/gondola/index.ts'
import { boxesOf } from '../labels.ts'
import type { Box, SheetContext } from '../sheet.ts'
import { INK } from './ink.ts'
import { wayMark } from './marks.ts'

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

/** R402: the station his line goes down to the area's hall from, with the plate its boards show over its roof. */
export function wayStation(c: SheetContext, ride: PaperRide, i: number): Box {
  const box = drawStation(c, ride, i), [x] = c.at(ride.posts[i]!.at)
  return boxesOf([box, wayMark(c.ctx, [x, box.y - 7], 'cable')])
}

/** A glass tunnel of his: a pale hall from fence to fence, its ribs across it, under whichever ride goes through. */
export function drawGlass({ ctx, at }: SheetContext, glass: PaperGlass): Box[] {
  const p = glass.at.map(at), W = 5.4, across = (i: number): readonly [number, number] => { const a = p[Math.max(0, i - 1)]!, b = p[Math.min(p.length - 1, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(-(b[1] - a[1]) / l) * W, ((b[0] - a[0]) / l) * W] }
  ctx.save()
  ctx.lineJoin = 'round'
  ctx.beginPath()
  p.forEach(([x, y], i) => { const [u, v] = across(i); (i ? ctx.lineTo : ctx.moveTo).call(ctx, x + u, y + v) })
  for (let i = p.length - 1; i >= 0; i--) { const [u, v] = across(i); ctx.lineTo(p[i]![0] - u, p[i]![1] - v) }
  ctx.closePath()
  ctx.fillStyle = INK.waterLight; ctx.fill()
  ctx.strokeStyle = INK.navy; ctx.lineWidth = 1.3; ctx.stroke()
  ctx.beginPath()
  p.forEach(([x, y], i) => { if (i % 3) return; const [u, v] = across(i); ctx.moveTo(x + u, y + v); ctx.lineTo(x - u, y - v) })
  ctx.strokeStyle = lineInk[glass.ink.frame]; ctx.lineWidth = 1.2; ctx.stroke()
  ctx.restore()
  return p.map(([x, y]) => ({ x: x - W, y: y - W, w: W * 2, h: W * 2 }))
}

/** Half the way between the two rails, from one sleeper to the next, and how far a sleeper sticks out past a rail. */
const GAUGE = 1.7, SLEEPERS = 5.2, OUT = 1.5

/** The rails of a coaster; and where they run, a box about each few of their places. */
export function drawTrack({ ctx, at }: SheetContext, track: PaperTrack): Box[] {
  const p = track.at.map(at), n = p.length, rail = lineInk[track.ink.rails], wood = lineInk[track.ink.posts]
  const way = (i: number): readonly [number, number] => { const a = p[(i + n - 1) % n]!, b = p[(i + 1) % n]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }
  const line = (off: number): void => {
    ctx.beginPath()
    p.forEach(([x, y], i) => { const [ux, uy] = way(i); (i ? ctx.lineTo : ctx.moveTo).call(ctx, x - uy * off, y + ux * off) })
    ctx.closePath()
  }
  ctx.save()
  ctx.lineJoin = ctx.lineCap = 'round'
  line(0)
  ctx.strokeStyle = INK.cream; ctx.lineWidth = (GAUGE + OUT) * 2 + 1.4; ctx.stroke()
  // The sleepers, evenly along it.
  ctx.lineCap = 'butt'
  let left = 0
  p.forEach((a, i) => {
    const b = p[(i + 1) % n]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]), [ux, uy] = l > 0 ? [(b[0] - a[0]) / l, (b[1] - a[1]) / l] : [0, 0]
    let m = left
    for (; m < l; m += SLEEPERS) {
      const [x, y] = [a[0] + ux * m, a[1] + uy * m], w = GAUGE + OUT
      for (const [ink, width] of [[INK.navy, 2.4], [wood, 1.3]] as const) { ctx.beginPath(); ctx.moveTo(x - uy * w, y + ux * w); ctx.lineTo(x + uy * w, y - ux * w); ctx.strokeStyle = ink; ctx.lineWidth = width; ctx.stroke() }
    }
    left = m - l
  })
  for (const s of [-1, 1]) for (const [ink, width] of [[INK.navy, 2], [rail, 1.1]] as const) { line(GAUGE * s); ctx.strokeStyle = ink; ctx.lineWidth = width; ctx.stroke() }
  ctx.restore()
  return p.map(([x, y]) => ({ x: x - GAUGE - OUT, y: y - GAUGE - OUT, w: (GAUGE + OUT) * 2, h: (GAUGE + OUT) * 2 }))
}

/** Its station: the awning's stripes across the rails. */
export function drawStop({ ctx, at }: SheetContext, track: PaperTrack): Box {
  const { at: mid, out } = track.station, L = 13, W = 7, cloth = lineInk[track.ink.train]
  const [x, y] = at(mid), [ax, ay] = at({ x: mid.x + out.x * 10, z: mid.z + out.z * 10 }), l = Math.hypot(ax - x, ay - y) || 1, [ux, uy] = [(ax - x) / l, (ay - y) / l]
  const to = (u: number, v: number): [number, number] => [x + ux * u - uy * v, y + uy * u + ux * v]
  const box = (u0: number, u1: number): void => { ctx.beginPath(); ctx.moveTo(...to(u0, -W)); ctx.lineTo(...to(u1, -W)); ctx.lineTo(...to(u1, W)); ctx.lineTo(...to(u0, W)); ctx.closePath() }
  ctx.save()
  for (let i = 0; i < 7; i++) { box(-L + (i * 2 * L) / 7, -L + ((i + 1) * 2 * L) / 7); ctx.fillStyle = i % 2 ? INK.cream : cloth; ctx.fill() }
  box(-L, L)
  ctx.strokeStyle = INK.navy; ctx.lineWidth = 1.3; ctx.stroke()
  ctx.beginPath(); ctx.moveTo(...to(-L, 0)); ctx.lineTo(...to(L, 0)); ctx.lineWidth = 0.7; ctx.stroke()
  ctx.restore()
  const corners = [to(-L, -W), to(L, -W), to(L, W), to(-L, W)], xs = corners.map((c) => c[0]), ys = corners.map((c) => c[1])
  return { x: Math.min(...xs) - 1, y: Math.min(...ys) - 1, w: Math.max(...xs) - Math.min(...xs) + 2, h: Math.max(...ys) - Math.min(...ys) + 2 }
}
