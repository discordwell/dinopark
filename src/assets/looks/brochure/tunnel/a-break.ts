import { random, tau, tile, type Cut, type V } from '../ink.ts'
import type { Side, TunnelHand, TunnelSpot } from './seam.ts'
import { mix, point, section, sheet } from './a-vault.ts'

type P = [number, number]
type Rand = () => number
const white = '#d5f4fa', ice = '#7695a1', slate = '#415d69', dark = '#213641'

// He stands a step from the pane, and has to see what is on the other side of it.
const FINE = 0.55

// Polished faces catch the sky in little interrupted lines. The pane is
// six metres across in the drawing, however far apart these ribs stand.
function star(m: Cut, a: TunnelSpot, b: TunnelSpot, s: Side, rng: Rand, spread: boolean) {
  const wall = sheet(a, b, s, 0, -0.045)
  const at = (x: number, y: number) => wall(x / 6, y / 5.29)
  const stroke = (p: P, q: P, width: number, color: string, taper = 0.63) => {
    const dx = q[0] - p[0], dy = q[1] - p[1], f = width * FINE * 0.5 / (Math.hypot(dx, dy) || 1)
    const side = ([x, y]: P, k: number) => at(x + dy * f * k, y - dx * f * k)
    if (taper) m.quad(color, side(p, 1), side(p, -1), side(q, -taper), side(q, taper))
    else m.tri(color, side(p, 1), side(p, -1), at(...q))
  }

  const cx = 2.42 + rng() * 1.16, cy = 2.23 + rng() * 1.03
  const offset = rng() * 0.5
  const rays = Array.from({ length: 10 }, (_, i) => {
    const angle = offset + (i + rng() * 0.48) * tau / 10
    const dx = Math.cos(angle), dy = Math.sin(angle)
    const r = Math.min((dx > 0 ? 6 - cx : -cx) / dx, (dy > 0 ? 5.29 - cy : -cy) / dy)
    const polar = (t: number, k: number): P => [cx + dx * t + dy * k, cy + dy * t - dx * k]
    const reach = 0.84 + rng() * 1.08
    return {
      root: polar(0.13 + rng() * 0.21, rng() * 0.12 - 0.06),
      knee: polar(reach * 0.56, (rng() - 0.5) * 0.4),
      tip: polar(reach, (rng() - 0.5) * 0.27),
      elbow: polar(reach + (r - reach) * 0.5, (rng() - 0.5) * 0.5),
      end: polar(r, 0),
    }
  })
  m.surface = tile.lens
  // The first web uses 86 triangles. When it spreads its tapered ends
  // fill in, and the second web brings the wall to 187 triangles.
  for (const [i, ray] of rays.entries()) {
    const { root, knee, tip } = ray, next = rays[(i + 1) % rays.length]!
    m.tri([slate, white, ice, dark][i % 4]!, at(cx, cy), at(...root), at(...next.root))
    stroke([cx, cy], root, 0.15, white, 0)
    stroke(root, knee, 0.111, i % 3 ? white : ice)
    stroke(knee, tip, 0.084, i % 2 ? ice : white, spread ? 0.85 : 0)
    stroke(root, next.root, 0.055, i % 3 ? ice : white)
    if (i % 3 !== 0) stroke(knee, next.knee, 0.063, ice)
    else stroke(knee, [(tip[0] + next.knee[0]) / 2, (tip[1] + next.knee[1]) / 2], 0.084, white, 0)
  }
  if (!spread) return
  for (const [i, ray] of rays.entries()) {
    const { elbow, tip, end } = ray, next = rays[(i + 1) % rays.length]!
    stroke(tip, elbow, 0.096, i % 3 ? ice : white, 0.87)
    stroke(elbow, end, 0.088, i % 3 ? white : ice, 0.61)
    const joint: P = [(tip[0] + next.tip[0]) / 2 + rng() * 0.37, (tip[1] + next.tip[1]) / 2 - rng() * 0.28]
    stroke(tip, joint, 0.07, ice, 0.87)
    if (i % 3) stroke(joint, next.tip, 0.069, i % 2 ? slate : white)
    else stroke(joint, next.knee, 0.081, ice, 0)
    if (i % 2) stroke(joint, next.elbow, 0.08, ice, 0)
    else stroke(elbow, next.elbow, 0.069, slate)
    if (end[1] < 5.28) continue
    // Only the rays reaching the eaves continue over the vault. The
    // angular spacing fits at most four here, each taking eight triangles.
    let u = end[0] / 6, width = 0.01
    for (let j = 1; j < section.length - 1; j++) {
      const roof = sheet(a, b, s, j, -0.045)
      const drift = j === 2 ? (i % 2 ? 0.34 : -0.34) : rng() * 0.62 - 0.31
      const v = Math.max(0.05, Math.min(0.95, u + drift)), nextWidth = j === 3 ? 0.011 : 0.024
      m.wash(j === 1 ? ice : slate, j === 3 ? dark : slate, roof(Math.max(0, u - width), 0), roof(Math.min(1, u + width), 0), roof(v + nextWidth, 1), roof(v - nextWidth, 1))
      if (j === 2) {
        m.tri(ice, roof(u - width, 0), roof(u + width, 0), roof(1 - v, 0.61))
        m.tri(slate, roof(v - nextWidth, 1), roof(v + nextWidth, 1), roof(1 - v, 0.61))
      }
      u = v
      width = nextWidth
    }
  }
}

function shards(m: Cut, a: TunnelSpot, b: TunnelSpot, s: Side, rng: Rand) {
  // Dark reflecting faces with silver on just one bevel. A few bite off
  // short, catching light in the opposite direction along the other edge.
  const chip = (p: V, q: V, r: V, fallen = false) => {
    const edge = mix(p, q, 0.09 + rng() * 0.14)
    m.surface = tile.lens
    m.tri(rng() < 0.68 ? ice : white, p, edge, r)
    const tint = rng()
    m.tri(fallen && tint < 0.23 ? '#728e96' : tint < 0.51 ? slate : dark, edge, q, r)
  }
  for (let j = 0; j < 4; j++) {
    const on = sheet(a, b, s, j)
    for (const u of [0, 1]) {
      const n = j === 0 ? 7 : 2
      for (let i = 0; i < n; i++) {
        const t = i / n, len = (0.1 + rng() * 0.97) * (rng() < 0.28 ? 0.33 : 1)
        const v = Math.min(1, Math.max(0, t + (rng() * 2.2 - 0.7) / n))
        const foot = on(u, t + (0.58 + rng() * 0.42) / n), tip = on(u + (1 - u * 2) * len * 0.32, v)
        chip(on(u, t), foot, tip)
        if (j === 0 && i % 2 === 0) m.tri(slate, tip, foot, on(u + (1 - u * 2) * len * 0.19, t + 0.91 / n))
      }
    }
    if (j === 0 || j === 3) {
      const y = j ? 1 : 0
      for (let i = 0; i < 12; i++) {
        const t = i / 12, v = y + (j ? -0.58 : 0.32) * (0.06 + rng() ** 1.7)
        const foot = on(t + (0.6 + rng() * 0.4) / 12, y), tip = on(Math.min(1, t + rng() * 0.16), v)
        chip(on(t, y), foot, tip)
        if (!j && i % 3 === 0) m.tri(slate, tip, foot, on(t + 0.1, v * 0.75))
      }
    }
  }
  for (let i = 0; i < 54; i++) {
    const u = rng(), x = 4.95 - rng() ** 1.23 * 4.6
    const w = 0.16 + rng() ** 2 * 0.55, l = w * (0.94 + rng() * 1.59)
    const theta = rng() * tau, dx = Math.cos(theta), dz = Math.sin(theta)
    const y = 0.25 + rng() * 0.035
    const place = (du: number, dv: number, h = 0) => {
      const across = s * Math.min(5.56, x + du * dx - dv * dz), along = du * dz + dv * dx
      return mix(point(a, across, y + h, along), point(b, across, y + h, along), u)
    }
    chip(place(0, -w * 0.5), place(-w * 0.35, w * 0.5), place(l, 0, rng() * w * 0.36), true)
  }
}

export const cracks: TunnelHand['cracks'] = (m, a, b, s, broken, seed) => {
  if (!broken) return
  const rng = random(Math.imul(seed + 1, 0x9e3779b9)), surface = m.surface
  if (broken === 3) shards(m, a, b, s, rng)
  else star(m, a, b, s, rng, broken === 2)
  m.surface = surface
}
