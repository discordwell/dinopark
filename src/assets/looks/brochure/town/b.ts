// The town by the lane's own hand: timber houses under tin, a stone foot, louvred shutters; poles with a wire down from the gate.
import type { TownHouse, TownPane } from '../../../../core/data/townEnd.ts'
import { Cut, random, tile, type V } from '../ink.ts'
import type { TownHand } from './seam.ts'

const STONE = ['#4b4a45', '#403f3b', '#55534b', '#3a3a38'] as const
const BOARD = ['#5b5a50', '#4d5552', '#5d5145', '#54605f'] as const
const TIN = ['#4a4038', '#3c4748', '#533a30', '#41443f'] as const
const TRIM = '#7a7768', DARK = '#0a0d0f', LEAF = '#39463f', POST = '#38332c'

/** A shut window: its frame, two louvred leaves, a sill. */
function shut(m: Cut, w: TownPane, z: number): void {
  m.box(TRIM, w.x, w.y + w.h + 0.07, z + 0.05, 2 * w.w + 0.3, 0.1, 0.14)
  m.box(TRIM, w.x, w.y - w.h - 0.05, z + 0.08, 2 * w.w + 0.34, 0.08, 0.2)
  for (const s of [-1, 1]) {
    m.box(LEAF, w.x + (s * w.w) / 2, w.y, z + 0.03, w.w - 0.03, 2 * w.h, 0.05)
    for (let y = -w.h + 0.16; y < w.h - 0.05; y += 0.24) m.box('#2a352f', w.x + (s * w.w) / 2, w.y + y, z + 0.062, w.w - 0.16, 0.05, 0.02)
  }
}

/** A wall in the front's plane with a hole for the door. */
function front(m: Cut, board: string, x: number, from: number, to: number, z: number, d: TownPane): void {
  const [l, r, foot, top] = [d.x - d.w, d.x + d.w, d.y - d.h, d.y + d.h]
  const pane = (x0: number, x1: number, y0: number, y1: number): void => { if (x1 - x0 > 0.01 && y1 - y0 > 0.01) m.quad(board, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]) }
  pane(-x, l, from, to)
  pane(r, x, from, to)
  pane(l, r, top, to)
  pane(l, r, from, foot)
  for (const s of [l - 0.06, r + 0.06]) m.box(TRIM, s, (foot + top) / 2, z + 0.03, 0.12, top - foot, 0.12)
  m.box(TRIM, d.x, top + 0.08, z + 0.05, 2 * d.w + 0.36, 0.14, 0.18)
}

function roof(m: Cut, tin: string, x: number, z: number, eaves: number, ridge: number, along: 'x' | 'z'): void {
  const over = 0.45, rib = 0.85, down = eaves - 0.12
  const quad = (a: V, b: V, c: V, d: V, ink = tin): void => m.quad(ink, a, b, c, d)
  if (along === 'x') {
    const X = x + over, Z = z + over
    quad([-X, down, Z], [X, down, Z], [X, ridge, 0], [-X, ridge, 0])
    quad([X, down, -Z], [-X, down, -Z], [-X, ridge, 0], [X, ridge, 0])
    for (let u = -X; u <= X + 0.01; u += rib) for (const s of [1, -1]) m.beam('#5d5850', [u, down + 0.03, s * Z], [u, ridge + 0.03, 0], 0.06, 0.05)
    m.box(tin, 0, ridge + 0.04, 0, 2 * X, 0.1, 0.34)
  } else {
    const X = x + over, Z = z + over
    quad([X, down, Z], [X, down, -Z], [0, ridge, -Z], [0, ridge, Z])
    quad([-X, down, -Z], [-X, down, Z], [0, ridge, Z], [0, ridge, -Z])
    for (let u = -Z; u <= Z + 0.01; u += rib) for (const s of [1, -1]) m.beam('#5d5850', [s * X, down + 0.03, u], [0, ridge + 0.03, u], 0.06, 0.05)
    m.box(tin, 0, ridge + 0.04, 0, 0.34, 0.1, 2 * Z)
    for (const s of [1, -1]) for (const k of [1, -1]) m.beam(TRIM, [k * X, down, s * Z], [0, ridge, s * Z], 0.18, 0.06)
  }
}

export const handB: TownHand = {
  house(m, h, sunk, seed) {
    const r = random(seed * 7919 + 31), board = BOARD[Math.floor(r() * 4)]!, tin = TIN[Math.floor(r() * 4)]!, { x, z } = h.half, { eaves, ridge, door } = h, floor = door.y - door.h
    m.surface = tile.outcrop
    m.box(STONE[0], 0, (floor + 0.12 - sunk) / 2, 0, 2 * x + 0.16, floor + 0.12 + sunk, 2 * z + 0.16)
    m.surface = tile.cladding
    front(m, board, x, 0, eaves, z, door)
    m.quad(board, [x, 0, z], [x, 0, -z], [x, eaves, -z], [x, eaves, z])
    m.quad(board, [-x, 0, -z], [-x, 0, z], [-x, eaves, z], [-x, eaves, -z])
    m.quad(board, [x, 0, -z], [-x, 0, -z], [-x, eaves, -z], [x, eaves, -z])
    m.surface = tile.enamel
    for (const a of [-1, 1]) for (const b of [-1, 1]) m.box(TRIM, a * x, eaves / 2, b * z, 0.18, eaves, 0.18)
    const gabled = h.make === 'gable' || h.make === 'steps'
    if (h.make === 'shop') {
      // A flat front that stands up over its roof, a rolled awning, a long shutter.
      m.box(board, 0, eaves + 0.3, z - 0.08, 2 * x + 0.1, 0.9, 0.2)
      m.box(TRIM, 0, eaves + 0.8, z - 0.06, 2 * x + 0.3, 0.12, 0.34)
      m.quad(tin, [-x, eaves - 0.1, -z - 0.3], [-x, eaves + 0.1, z - 0.2], [x, eaves + 0.1, z - 0.2], [x, eaves - 0.1, -z - 0.3])
      m.at([-0.4, 2.72, z + 0.2], 0, () => m.post(LEAF, 0, 0, 0, 0.14, 3.9, 0.14, 7), 1, Math.PI / 2)
    } else {
      if (gabled) for (const s of [1, -1]) m.tri(board, s > 0 ? [-x, eaves, z] : [x, eaves, -z], s > 0 ? [x, eaves, z] : [-x, eaves, -z], [0, ridge, s * z])
      else for (const s of [1, -1]) m.tri(board, [s * x, eaves, s * z], [s * x, eaves, -s * z], [s * x, ridge, 0])
      roof(m, tin, x, z, eaves, ridge, gabled ? 'z' : 'x')
    }
    for (const w of h.windows) shut(m, w, z)
    if (h.make === 'long') {
      // A porch along all of it.
      m.quad(tin, [-x - 0.3, 2.35, z + 1.9], [x + 0.3, 2.35, z + 1.9], [x + 0.3, 2.85, z], [-x - 0.3, 2.85, z])
      for (let u = -x; u <= x + 0.01; u += (2 * x) / 4) m.box(POST, u, 1.15, z + 1.75, 0.13, 2.3, 0.13)
    }
    if (h.make === 'balcony') {
      m.box(POST, 0, 2.95, z + 0.65, 2 * x + 0.1, 0.14, 1.3)
      for (const u of [-x + 0.1, 0, x - 0.1]) m.box(POST, u, 1.5, z + 1.2, 0.15, 3, 0.15)
      m.box(TRIM, 0, 3.95, z + 1.24, 2 * x, 0.08, 0.08)
      for (let u = -x; u <= x + 0.01; u += 0.42) m.box(TRIM, u, 3.5, z + 1.24, 0.05, 0.9, 0.05)
    }
    if (floor > 0.5) for (let k = 0, n = Math.round(floor / 0.21); k < n; k++) m.box(STONE[k % 4]!, door.x, floor - 0.21 * (k + 0.5), z + 0.28 * (k + 1), 1.3, 0.21, 0.3)
    // A chimney, or a butt under the eaves.
    if (r() < 0.5) m.box(STONE[1], (r() < 0.5 ? -1 : 1) * x * 0.55, ridge + 0.1, -z * 0.4, 0.6, 1.3, 0.6)
    else m.post('#333d3d', -x - 0.4, 0.6, z - 0.5, 0.42, 1.2, 0.42, 9)
  },
  door(m, { door: d }) {
    m.box('#3f4a43', d.w, d.h, 0, 2 * d.w, 2 * d.h, 0.06)
    for (const y of [0.5, 1.45]) m.box('#2f3833', d.w, y, 0.035, 2 * d.w - 0.2, 0.5, 0.02)
    m.box(TRIM, 2 * d.w - 0.1, d.h * 0.95, 0.06, 0.05, 0.1, 0.06)
  },
  passage(m, { door: d }) {
    const [w, h, D] = [d.w, 2 * d.h, -1.6]
    m.surface = tile.lit
    m.quad('#c98d4c', [-w, 0, D], [w, 0, D], [w, h, D], [-w, h, D])
    m.quad('#8a5a2e', [-w, 0, 0], [-w, 0, D], [-w, h, D], [-w, h, 0])
    m.quad('#8a5a2e', [w, 0, D], [w, 0, 0], [w, h, 0], [w, h, D])
    m.quad('#5e3b1f', [-w, 0, 0], [w, 0, 0], [w, 0, D], [-w, 0, D])
    m.quad('#4f331c', [-w, h, D], [w, h, D], [w, h, 0], [-w, h, 0])
    m.surface = tile.enamel
    m.box(DARK, w * 0.45, 1.5, D + 0.12, 0.34, 0.75, 0.1)
  },
  wall(m, a, b, high, thick, seed) {
    const r = random(seed * 104729 + 7), l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = 3, u: V = [(b[0] - a[0]) / l, 0, (b[2] - a[2]) / l]
    m.surface = tile.outcrop
    for (let row = 0; row < n; row++) for (let t = row % 2 ? -0.05 : -0.3, k = 0; t < l - 0.05; k++) {
      const long = 0.5 + 0.45 * r(), mid = Math.min(l, t + long / 2), y = a[1] + ((b[1] - a[1]) * mid) / l, tall = (high / n) * (0.92 + 0.16 * r())
      m.at([a[0] + u[0] * mid, y + (row + 0.5) * (high / n) - 0.03, a[2] + u[2] * mid], Math.atan2(-u[2], u[0]), () => m.box(STONE[Math.floor(r() * 4)]!, 0, 0, 0, long - 0.04, tall, thick * (1.1 - 0.12 * row) * (0.9 + 0.2 * r())))
      t += long
    }
  },
  about(m, at) {
    // Poles down from the gate with the town's one wire.
    const poles = [[9, 8.5], [27, 9.6], [45, 12], [58, 8.4]] as const
    let last: V | null = null
    for (const [s, side] of poles) {
      const p = at(s, side)
      m.post(POST, p[0], p[1] + 3.4, p[2], 0.13, 6.8, 0.09, 6)
      const top: V = [p[0], p[1] + 6.4, p[2]]
      if (last !== null) for (let k = 0; k < 6; k++) {
        const f = (t: number): V => [last![0] + (top[0] - last![0]) * t, last![1] + (top[1] - last![1]) * t - 3.6 * t * (1 - t), last![2] + (top[2] - last![2]) * t]
        m.beam(DARK, f(k / 6), f((k + 1) / 6), 0.03)
      }
      last = top
    }
  },
}
