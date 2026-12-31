import { ink, paper, type Cut, type V } from '../ink.ts'
import { feetApart } from '../../../../core/data/coaster.ts'
import { COASTER_ART, type CoasterHand, type TrackSpot } from './seam.ts'

const gauge = COASTER_ART.gaugeM
const sides = [-1, 1]

function across({ at, right, up }: TrackSpot, x: number, y: number): V {
  return [
    at[0] + right[0] * x + up[0] * y,
    at[1] + right[1] * x + up[1] * y,
    at[2] + right[2] * x + up[2] * y,
  ]
}

function between(a: V, b: V, t: number): V {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
}

// All the long edges share a section at every joint, even through a change in bank.
function run(m: Cut, a: TrackSpot, b: TrackSpot, color: string, x: number, y: number, u: number, v: number) {
  m.quad(color, across(a, x, y), across(b, x, y), across(b, u, v), across(a, u, v))
}

// A polished running surface and a shadow below it, both from the same pot of paint.
function tint(base: string, color: string, amount: number): string {
  const from = parseInt(base.slice(1), 16), to = parseInt(color.slice(1), 16)
  const channel = (bits: number) => {
    const a = (from >> bits) & 255, b = (to >> bits) & 255
    return Math.round(a + (b - a) * amount).toString(16).padStart(2, '0')
  }
  return '#' + channel(16) + channel(8) + channel(0)
}

type Finish = { rails: string; shine: string; shade: string }
function timber(m: Cut, a: TrackSpot, b: TrackSpot, { rails, shine, shade }: Finish) {
  for (const s of sides) {
    const edge = (color: string, x: number, y: number, u: number, v: number) => run(m, a, b, color, s * x, y, s * u, v)
    const l = gauge - 0.31, r = gauge + 0.31
    edge(shade, l, -0.72, l, 0)
    edge(shine, l, 0, r, 0)
    edge(shade, r, 0, r, -0.72)
    edge(rails, r, -0.72, l, -0.72)
    edge(rails, r, -0.21, 2.55, -0.21)
    edge(shade, 2.55, -0.21, 2.55, -0.54)
    edge('#bc7943', 2.55, -0.54, r, -0.54)
  }
  // Two sleepers, with daylight down the middle between them.
  for (const t of [0.03, 0.53]) {
    const end = (s: number, y: number, f: number) => between(across(a, s * 2.48, y), across(b, s * 2.48, y), t + f)
    m.quad('#ffcf83', end(-1, -0.55, 0), end(1, -0.55, 0), end(1, -0.55, 0.23), end(-1, -0.55, 0.23))
    for (const f of [0, 0.23]) m.quad('#bd7741', end(-1, -0.55, f), end(1, -0.55, f), end(1, -0.86, f), end(-1, -0.86, f))
  }
}

function steel(m: Cut, a: TrackSpot, b: TrackSpot, { rails, shine, shade }: Finish) {
  for (const s of sides) {
    // Hexagonal tubes, with the flat facet at wheel height.
    const tube = (angle: number) => s * gauge + 0.43 * Math.sin(angle)
    const height = (angle: number) => 0.46 * (Math.cos(angle) - Math.sqrt(3) / 2)
    for (let i = 0; i < 6; i++) {
      const u = (i - 0.5) * Math.PI / 3, v = (i + 0.5) * Math.PI / 3
      const color = i === 0 ? shine : i === 1 || i === 5 ? rails : shade
      run(m, a, b, color, tube(u), height(u), tube(v), height(v))
    }
    run(m, a, b, rails, 0, -1.84, s * 0.63, -0.8)
    const p = (x: number, y: number, t: number) => between(across(a, s * x, y), across(b, s * x, y), t)
    m.quad(rails, p(0.28, -0.84, 0.37), p(gauge, -0.45, 0.37), p(gauge, -0.45, 0.63), p(0.28, -0.84, 0.63))
    for (const t of [0.37, 0.63]) m.tri(rails, p(0.28, -0.84, t), p(gauge, -0.45, t), p(0, -1.67, t))
  }
  run(m, a, b, shade, -0.63, -0.8, 0.63, -0.8)
}

export const track: CoasterHand['track'] = (m, style, spots, { rails }) => {
  const segment = style === 'steel' ? steel : timber
  const finish = { rails, shine: tint(rails, '#ffffff', style === 'steel' ? 0.36 : 0.23), shade: tint(rails, ink, 0.23) }
  for (let i = 1; i < spots.length; i++) segment(m, spots[i - 1]!, spots[i]!, finish)
}

export const band: CoasterHand['band'] = (m, spots, color, half) => {
  for (let i = 1; i < spots.length; i++) run(m, spots[i - 1]!, spots[i]!, color, -half, 0.06, half, 0.06)
}

export const chain: CoasterHand['chain'] = (m, spots) => {
  for (let i = 1; i < spots.length; i++) {
    const a = spots[i - 1]!, b = spots[i]!
    run(m, a, b, ink, -0.49, 0.11, 0.49, 0.11)
    const cleat = (x: number, t: number) => between(across(a, x, 0.15), across(b, x, 0.15), t)
    m.quad(paper, cleat(-0.35, 0.37), cleat(0.35, 0.37), cleat(0.35, 0.57), cleat(-0.35, 0.57))
  }
}

export const brake: CoasterHand['brake'] = (m, spots) => {
  const inner = gauge - 0.42
  for (let i = 1; i < spots.length; i++) for (const s of sides) {
    const a = spots[i - 1]!, b = spots[i]!, edge = (color: string, x: number, y: number, u: number, v: number) => run(m, a, b, color, s * x, y, s * u, v)
    edge('#ed4034', inner - 0.62, 0.42, inner, 0.42)
    edge('#ae3537', inner - 0.62, 0.02, inner - 0.62, 0.42)
    edge('#ae3537', inner, 0.42, inner, 0.02)
    // A pale stripe across every other shoe, as a brake has that is to be seen.
    if (i % 2) { const p = (x: number, t: number) => between(across(a, s * x, 0.46), across(b, s * x, 0.46), t); m.quad(paper, p(inner - 0.62, 0.3), p(inner, 0.3), p(inner, 0.62), p(inner - 0.62, 0.62)) }
  }
}

// Long struts end inside another timber or a socket. Leave their buried ends open.
function strut(m: Cut, color: string, a: V, b: V, along: V, width: number, count: number) {
  const unitCross = (u: V, v: V): V => {
    const x = u[1] * v[2] - u[2] * v[1], y = u[2] * v[0] - u[0] * v[2], z = u[0] * v[1] - u[1] * v[0]
    const length = Math.hypot(x, y, z) || 1
    return [x / length, y / length, z / length]
  }
  const axis: V = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const right = unitCross(axis, along), out = unitCross(right, axis)
  function corner(p: V, i: number): V {
    const angle = Math.PI * (2 * i + 1) / count, r = width * Math.cos(angle), s = width * Math.sin(angle)
    return [p[0] + right[0] * r + out[0] * s, p[1] + right[1] * r + out[1] * s, p[2] + right[2] * r + out[2] * s]
  }
  for (let i = 0; i < count; i++) m.quad(color, corner(a, i), corner(a, i + 1), corner(b, i + 1), corner(b, i))
}

/** A girder of panels some six metres long: deep where it rests on its bents and slender between them, and never lower than half as high as the rails lie, nor into the way of another train. */
export const girder: CoasterHand['girder'] = (m, style, spots, ground, { posts, rails }, free) => {
  const last = spots.length - 1, joints = Array.from({ length: Math.max(1, Math.round(last / 2)) + 1 }, (_, i, all = Math.max(1, Math.round(last / 2))) => Math.round((i * last) / all))
  const deep = Math.max(2, Math.min(6.4, last * 0.28)), wide = style === 'steel' ? 0.42 : 0.56
  const chord = (i: number, s: number): readonly [top: V, foot: V] => {
    const spot = spots[i]!, t = (2 * i) / last - 1, top = across(spot, s * 1.85, -1.05), down = Math.min(free[i]!, Math.max(0.5, Math.min(1.5 + deep * t * t, (spot.at[1] - ground) * 0.5)))
    return [top, [top[0], top[1] - down, top[2]]]
  }
  for (const s of sides) for (let k = 1; k < joints.length; k++) {
    const [a, b] = chord(joints[k - 1]!, s), [c, d] = chord(joints[k]!, s)
    m.beam(rails, b, d, wide)
    m.beam(posts, c, d, wide * 0.8)
    if (k % 2) m.beam(posts, b, c, wide * 0.7)
    else m.beam(posts, a, d, wide * 0.7)
  }
  for (const k of joints) m.beam(posts, chord(k, -1)[1], chord(k, 1)[1], wide * 0.8)
}

export const bent: CoasterHand['bent'] = (m, style, spot, ground, { posts, rails }) => {
  const { ahead, at } = spot, h = at[1] - ground
  // On the ground itself, or just over a ridge, it lies on that: a post's foot would stand up through it.
  if (h < 1.6) return
  const yaw = Math.atan2(ahead[0], ahead[2])
  const foot = (x: number): V => [at[0] - Math.cos(yaw) * x, ground, at[2] + Math.sin(yaw) * x]
  if (style === 'steel') {
    const crown = across(spot, 0, -1.53)
    const spread = feetApart(style, h)
    const socket = (p: V) => m.at(p, yaw, () => m.box(ink, 0, 0.37, 0, 2.52, 0.82, 2.52))
    m.beam(rails, across(spot, -1.2, -1.44), across(spot, 1.2, -1.44), 1.02, 1.42)
    if (spread > 0) {
      const fork = between(foot(0), crown, Math.min(0.7, 13 / h))
      for (const s of sides) {
        socket(foot(s * spread))
        strut(m, posts, foot(s * spread), fork, ahead, 0.83, 6)
      }
      strut(m, posts, fork, crown, ahead, 1.08, 8)
      m.post(rails, ...fork, 1.34, 1.38, 1.34, 8)
    } else {
      socket(foot(0))
      strut(m, posts, foot(0), crown, ahead, 1.09, 8)
    }
    return
  }

  const spread = feetApart(style, h)
  m.beam(posts, across(spot, -2.86, -1.06), across(spot, 2.86, -1.06), 0.8, 0.84)
  const leg = (s: number, t: number) => between(foot(s * spread), across(spot, s * 2.07, -1.06), t)
  const levels = Math.max(1, Math.min(4, Math.round(h / 9)))
  for (const s of sides) {
    m.at(leg(s, 0), yaw, () => m.box(ink, 0, 0.31, 0, 1.58, 0.7, 1.58))
    strut(m, posts, leg(s, 0), leg(s, 1), ahead, 0.61, 4)
  }
  for (let i = 0; i < levels; i++) {
    const t = i / levels
    if (i) strut(m, paper, leg(-1, t), leg(1, t), ahead, 0.38, 3)
    for (const s of sides) strut(m, paper, leg(s, t), leg(-s, (i + 1) / levels), ahead, 0.32, 3)
  }
}
