import { random, tile, type Cut, type V } from '../ink.ts'
import type { TownHand } from './seam.ts'

const tar = '#101416', iron = '#20262a', timber = '#322e29'

export const wall: TownHand['wall'] = (m, a, b, high, thick, seed) => {
  const old = m.surface
  m.surface = tile.outcrop
  const r = random(13171 * seed + 457)
  const dx = b[0] - a[0], dz = b[2] - a[2], run = Math.hypot(dx, dz), half = thick / 2
  // Keep the pitch of the lane even between stones. The coping is wet on its broken edge.
  const p = (x: number, y: number, z: number): V =>
    [a[0] + dx * x + dz * z / run, a[1] + (b[1] - a[1]) * x + y, a[2] + dz * x - dx * z / run]
  const h = high - 0.19
  for (const k of [0, 1]) m.quad(timber, p(k, -0.37, -half), p(k, -0.37, half), p(k, h, half), p(k, h, -half))
  for (const sign of [-1, 1]) {
    const z = sign * (half - 0.019)
    m.quad('#1b2022', p(-0.015, -0.4, z), p(1.015, -0.4, z), p(1.015, h, z), p(-0.015, h, z))
    // Long through-stones at the foot, then small packing stones wedged in above.
    const bend = (r() - 0.5) * 0.17
    const bed = (row: number, x: number) =>
      row === 0 ? -0.07 : row === 1 ? 0.39 * h + x * bend : row === 2 ? 0.71 * h - x * bend / 2 : h
    for (let row = 0; row < 3; row++) {
      let l = 0
      const count = row + 4
      for (let i = 1; i <= count; i++) {
        const end = i === count ? 1 : (i - 0.33 + r() * 0.66) / count
        const u = sign * (half + r() * 0.032)
        const colour = ['#302e2a', '#414344', '#303332', '#474742', '#323835'][Math.floor(r() * 5)]!
        const a = p(l + 0.026 * r(), bed(row, l) + r() * 0.041, u)
        const b = p(end - 0.012 * r(), bed(row, end) + 0.01, u)
        const c = p(end - 0.028 * r(), bed(row + 1, end) - r() * 0.043, u)
        const d = p(l + 0.01, bed(row + 1, l) - 0.021, u)
        if (row < 2 && i > 1) {
          const chip = p(l + (end - l) * 0.35, bed(row + 1, l) - 0.02, u)
          const left = p(l + 0.01, bed(row + 1, l) - 0.088, u)
          m.quad(colour, a, b, c, left)
          m.tri('#565c55', left, c, chip)
        } else m.quad(colour, a, b, c, d)
        l = end
      }
    }
  }
  let l = 0
  for (let i = 1; i <= 4; i++) {
    const end = i === 4 ? 1 : (i - 0.24 + 0.5 * r()) / 4
    const y = high + 0.123 * (r() - 0.5), z = half + 0.028
    const top = (x: number, s: number) => p(x, y + s * 0.018, z * s * 0.8)
    for (const sign of [-1, 1]) {
      const u = sign * z
      m.quad(i % 2 ? '#323434' : '#444642', p(l, h - 0.03, u), p(end, h - 0.03, u), p(end - 0.006, y - 0.067, u), p(l + 0.006, y - 0.09, u))
      m.quad('#818989', p(l + 0.006, y - 0.09, u), p(end - 0.006, y - 0.067, u), top(end - 0.008, sign), top(l + 0.008, sign))
    }
    m.wash(i % 3 ? '#a1acaa' : '#747d7d', '#acb8b4', top(l + 0.008, 1), top(end - 0.008, 1), top(end - 0.008, -1), top(l + 0.008, -1))
    if (i === 1 || i === 4) {
      const k = i === 1 ? 0 : 1
      m.quad('#333637', p(k, h, -z), p(k, h, z), top(k, 1), top(k, -1))
    }
    l = end
  }
  m.quad(iron, p(0, h, -half), p(1, h, -half), p(1, h, half), p(0, h, half))
  m.surface = old
}

// A clinker dinghy hauled clear and turned keel up. Both ends rise off the shingle.
function dinghy(m: Cut) {
  const sections = [
    [-2.3, 0.58, 0.09, 0.7], [-1.33, 0.88, 0.03, 0.88], [0, 0.94, 0, 0.92],
    [1.12, 0.72, 0.08, 0.84], [2.13, 0.29, 0.27, 0.67], [2.68, 0.033, 0.55, 0.61],
  ] as const
  for (const sign of [-1, 1]) {
    let last: V[] | undefined
    for (const [z, w, y, t] of sections) {
      const ring: V[] = [
        [sign * w, y - 0.23, z], [sign * w, y + 0.01, z], [sign * w * 0.93, y + (t - y) * 0.26, z],
        [sign * w * 0.8, y + (t - y) * 0.55, z], [sign * w * 0.53, y + (t - y) * 0.86, z], [sign * 0.043, t, z], [sign * 0.043, t + 0.12, z],
      ]
      if (last) {
        for (const [j, ink] of [tar, '#827762', '#50332a', '#3a221b', '#472c24', timber].entries()) {
          m.quad(ink, last[j]!, ring[j]!, ring[j + 1]!, last[j + 1]!)
        }
        m.quad('#5e5644', last[6]!, ring[6]!, [0, t + 0.12, z], [0, last[6]![1], last[6]![2]])
      } else {
        for (let i = 0; i < 5; i++) m.tri(timber, ring[i]!, ring[i + 1]!, [0, 0, -2.3])
        m.tri(timber, [0, 0, -2.3], ring[0]!, [0, y - 0.23, z])
        m.tri(timber, [0, 0, -2.3], ring[5]!, [0, t, z])
      }
      last = ring
    }
  }
  m.beam(iron, [0, -0.1, 1.44], [0, 0.66, 2.69], 0.13)
}

function cask(m: Cut) {
  m.lathe((i, j) => j === 1 || j === 3 ? tar : i % 3 ? '#493d2d' : '#392f25',
    [[-0.14, 0.34, 0.34], [0.16, 0.4, 0.4], [0.24, 0.42, 0.42], [0.65, 0.42, 0.42], [0.72, 0.4, 0.4], [0.9, 0.34, 0.34]], 8)
}

function quay(m: Cut) {
  m.surface = tile.outcrop
  m.box('#242828', 0, -0.32, 0, 7.64, 1.75, 0.66)
  m.surface = tile.enamel
  m.box('#4d5353', 0, 0.62, 0, 7.8, 0.14, 0.75)
  for (const x of [-3.52, -1, 2.4]) {
    m.box(tar, x, 0.26, 0.34, 0.28, 1.84, 0.34)
    m.box('#4e4640', x, 1.08, 0.34, 0.31, 0.15, 0.36)
  }
}

function mast(m: Cut, high: number, lean: number) {
  const head: V = [lean, high, 0]
  m.beam(iron, [0, -0.5, 0], head, 0.21)
  m.beam(tar, [-1.32, high * 0.69, 0], [1.3, high * 0.7, 0], 0.13)
  m.beam(timber, [0, high * 0.27, 0], [2.48, high * 0.6, 0], 0.18)
  for (const x of [-2.26, 2.48]) wire(m, head, [x, 0.22, 0], 0.33, 0.155)
}

function wire(m: Cut, a: V, b: V, drop: number, gauge = 0.11) {
  let u = a
  for (let i = 1; i <= 7; i++) {
    const t = i / 7
    const v: V = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 4 * drop * t * (1 - t), a[2] + (b[2] - a[2]) * t]
    // Two crossed strips give the wire weight even end-on.
    for (let axis = 0; axis < 2; axis++) {
      const edge = ([x, y, z]: V): V => axis === 0 ? [x, y + gauge, z] : [x + gauge, y, z]
      m.quad(tar, u, v, edge(v), edge(u))
    }
    u = v
  }
}

export const about: TownHand['about'] = (m, at) => {
  const old = m.surface
  m.surface = tile.enamel
  // Turn the boatyards with the gate. Local +X is to his right, +Z back uphill.
  const a = at(67, 0), b = at(66, 0)
  const yaw = Math.atan2(b[0] - a[0], b[2] - a[2])
  const set = (s: number, side: number, turn: number, draw: () => void, scale = 1) =>
    m.at(at(s, side), yaw + turn, draw, scale)
  set(71, -7.6, 1.32, () => dinghy(m))
  set(84, 10.8, -1.08, () => dinghy(m), 0.9)
  set(106, 7.28, 0.35, () => dinghy(m))
  for (const [s, u] of [[72, -5.08], [71.88, -6.09], [78.6, 9.95], [78.48, 10.91], [83.4, -8.9], [85.8, 8.32]] as const)
    set(s, u, 0, () => cask(m))
  // Beyond the last houses only the upper works show through.
  set(113.4, 5.84, -0.13, () => quay(m))
  set(118, 4.45, 0.18, () => mast(m, 9.32, -0.36))
  set(115, 7.1, -0.24, () => mast(m, 6.6, 0.62))
  set(113, -23.2, 0.38, () => mast(m, 9.6, 0.33))
  let last: V | undefined
  for (const [s, side, lean] of [[1, -9, 0.15], [25, -8.4, 0.42], [51, -4.5, -0.1], [63, 13.5, 0.27], [81, 11, -0.29]] as const) {
    const [x, y, z] = at(s, side)
    const head: V = [x + lean, y + 7.3, z + lean * 0.6]
    m.beam(timber, [x, y - 0.52, z], head, 0.23)
    const [u, v, w] = head
    m.box(iron, u, v - 0.27, w, 1.38, 0.15, 0.17)
    for (const sign of [-1, 1]) m.box('#565545', u + sign * 0.53, v - 0.09, w, 0.17, 0.26, 0.16)
    const hook: V = [u + 0.53, v, w]
    if (last) wire(m, last, hook, 1.34)
    last = hook
  }
  m.surface = old
}
