import { PI, tile, type Cut, type V } from '../ink.ts'
import { K } from '../keeper.ts'
import { RAILS, TROLLEY_BODY as T, type RailsHand } from './seam.ts'
import { axle, bend, rails, stop } from './a-track.ts'
import { sacks } from './a-sacks.ts'

// The whole truck can turn end for end, its number on either (587; it was No. 17 in every hall). Only the push frame
// (including the keeper's strap) and the lit glass have to move.
const end = T.long / 2, side = T.wide / 2, deck = T.deck
const pea = '#7b9864', ash = '#cea469', rubbed = '#eed398', yellow = '#e4aa38'

function bar(m: Cut) {
  const x = T.bar.x - T.hinge.x, y = T.bar.y - T.hinge.y, h = T.bar.half
  for (const s of [-1, 1]) {
    // The arms come up straight off the pins before sweeping back to the grip.
    const pin = s * (side - 0.035), grip = s * h
    m.beam(K.green, [-0.055, 0.032, pin], [-0.09, 0.224, pin], 0.104, 0.054)
    m.beam(pea, [-0.06, 0.174, pin], [x, y, grip], 0.083, 0.062)
    m.beam(yellow, [x + 0.092, y - 0.073, grip], [x - 0.026, y + 0.021, grip], 0.117, 0.087)
    m.at([x, y, grip], 0, () => {
      m.lathe(i => i === 0 || i === 4 ? K.iron : i === 2 ? '#ffc859' : yellow,
        [[-0.052, 0.069, 0.069], [0.052, 0.069, 0.069]], 5)
      m.disc(K.soot, 0, s * 0.054, 0, 0.039, 0.039, 4)
    }, 1, 0, PI / 2)
  }
  // Ash dark under the lacquer in the middle, rubbed nearly white on the
  // shoulders. The ends of the spindle disappear inside the ferrules.
  m.at([x, y, 0], 0, () => {
    m.lathe((i, j) => {
      if (i === 0 || i === 5) return K.rust
      if (j === 1) return i === 2 || i === 3 ? ash : '#90572c'
      return i === 1 ? rubbed : '#fff6d8'
    }, [
      [-h + 0.037, 0.049, 0.049], [-0.079, 0.043, 0.043],
      [0.082, 0.046, 0.046], [h - 0.037, 0.049, 0.049],
    ], 6, false)
    for (const s of [-1, 1]) {
      m.tri(ash, [-0.043, s * 0.29, -0.022], [-0.041, s * 0.142, 0.006], [-0.044, s * 0.309, 0.023])
    }
  }, 1, 0, PI / 2)
  strap(m, x, y, h)
}

// A leather wrist loop, doubled round the right ferrule.
function strap(m: Cut, x: number, y: number, h: number) {
  const z = h + 0.026, leather = '#d6743d'
  const loop: V[] = [
    [x, y, z], [x - 0.054, y - 0.16, z + 0.026], [x - 0.012, y - 0.27, z + 0.02],
    [x + 0.05, y - 0.22, z - 0.026], [x + 0.035, y, z - 0.015],
  ]
  for (let i = 1; i < loop.length; i++) {
    const [u, v, w] = loop[i - 1]!, [p, q, r] = loop[i]!
    m.quad(i > 2 ? K.rust : leather, [u, v, w - 0.027], [u, v, w + 0.027], [p, q, r + 0.027], [p, q, r - 0.027])
  }
  m.quad(K.bone, [x - 0.023, y - 0.061, z - 0.017], [x - 0.023, y - 0.061, z + 0.037],
    [x - 0.034, y - 0.094, z + 0.042], [x - 0.034, y - 0.094, z - 0.012])
}

function flame(m: Cut) {
  const previous = m.surface
  m.surface = tile.lens
  m.lathe((i, j) => {
    if (j !== 1) return '#ed832e'
    return i % 4 === 1 || i % 4 === 2 ? '#fff5ce' : '#ffc456'
  }, [
    [-0.112, 0.071, 0.071], [-0.054, 0.089, 0.089], [0.047, 0.086, 0.086], [0.107, 0.066, 0.066],
  ], 8, false)
  m.surface = previous
}

function lantern(m: Cut) {
  // The unlit bottle stays in the lantern when the flame goes to the other end.
  m.at([T.lantern.x, T.lantern.y, T.lantern.z], 0, () => {
    m.lathe((i, j) => {
      if (j === 2) return i === 2 ? K.steel : '#385049'
      return j === 0 ? yellow : K.iron
    }, [
      [-0.145, 0.103, 0.103], [-0.103, 0.116, 0.116], [-0.103, 0.065, 0.065], [0.102, 0.061, 0.061],
    ], 6, false)
    m.lathe((_, j) => j === 0 ? K.soot : j === 1 ? pea : K.iron, [
      [0.094, 0.125, 0.125], [0.12, 0.125, 0.125], [0.15, 0.056, 0.056], [0.182, 0.056, 0.056],
    ], 6)
    for (const s of [-1, 1]) {
      // Bent iron guards, turned in at the edges.
      const z = s * 0.109, inner = s * 0.081
      m.quad(K.iron, [-0.054, -0.117, inner], [-0.054, -0.117, z], [-0.054, 0.119, z], [-0.054, 0.119, inner])
      m.quad(K.soot, [0.054, -0.117, z], [-0.054, -0.117, z], [-0.054, 0.119, z], [0.054, 0.119, z])
      m.quad(K.iron, [0.054, -0.117, inner], [0.054, -0.117, z], [0.054, 0.119, z], [0.054, 0.119, inner])
      // The bail folds away from the push bar.
      m.quad(K.steel, [0, 0.1, s * 0.106], [0, 0.108, s * 0.139], [0.108, 0.249, s * 0.083], [0.089, 0.219, s * 0.055])
      m.quad(K.iron, [-0.023, 0.1, s * 0.106], [0, 0.1, s * 0.106], [0.089, 0.219, s * 0.055], [0.066, 0.219, s * 0.055])
    }
    m.quad(K.steel, [0.089, 0.219, -0.055], [0.108, 0.249, -0.083], [0.108, 0.249, 0.083], [0.089, 0.219, 0.055])
    m.quad(K.iron, [0.066, 0.219, -0.055], [0.089, 0.219, -0.055], [0.089, 0.219, 0.055], [0.066, 0.219, 0.055])
  })
}

/** A figure's strokes, each brushed once from its thick end to where the paint runs dry; in a square of one, its foot on 0. */
const STROKES: readonly (readonly (readonly [x: number, y: number, x: number, y: number])[])[] = [
  [[0.5, 1, 0.08, 0.72], [0.1, 0.8, 0.1, 0.2], [0.08, 0.26, 0.5, 0], [0.45, 0, 0.92, 0.28], [0.9, 0.2, 0.9, 0.8], [0.92, 0.72, 0.5, 1]],
  [[0.2, 0.74, 0.56, 1], [0.54, 1, 0.5, 0]],
  [[0.1, 0.76, 0.46, 1], [0.42, 1, 0.88, 0.74], [0.88, 0.8, 0.12, 0.04], [0.08, 0.05, 0.94, 0.02]],
  [[0.1, 0.96, 0.86, 0.96], [0.84, 0.96, 0.44, 0.58], [0.4, 0.58, 0.9, 0.34], [0.9, 0.4, 0.46, 0], [0.5, 0, 0.08, 0.18]],
  [[0.6, 1, 0.08, 0.34], [0.06, 0.34, 0.96, 0.32], [0.7, 0.62, 0.68, 0]],
  [[0.88, 0.97, 0.16, 0.97], [0.18, 0.97, 0.14, 0.56], [0.12, 0.56, 0.88, 0.44], [0.9, 0.5, 0.5, 0], [0.54, 0, 0.08, 0.12]],
  [[0.78, 1, 0.14, 0.4], [0.14, 0.46, 0.2, 0.08], [0.18, 0.08, 0.84, 0.06], [0.86, 0.04, 0.84, 0.46], [0.86, 0.46, 0.16, 0.44]],
  [[0.06, 0.96, 0.96, 0.92], [0.92, 0.92, 0.36, 0]],
  [[0.5, 1, 0.14, 0.74], [0.14, 0.76, 0.86, 0.24], [0.86, 0.28, 0.48, 0], [0.52, 0, 0.12, 0.26], [0.14, 0.24, 0.86, 0.76], [0.86, 0.72, 0.5, 1]],
  [[0.84, 0.56, 0.16, 0.58], [0.14, 0.56, 0.2, 0.96], [0.18, 0.96, 0.84, 0.94], [0.86, 0.96, 0.8, 0]],
]
// Its number, on each end, a brush's width.
function number(m: Cut, n: number) {
  const previous = m.surface, paint = '#fff1ce', figures = String(n).split('').map(Number), wide = 0.112, high = 0.188, gap = 0.028, left = -(figures.length * wide + (figures.length - 1) * gap) / 2
  m.surface = tile.kerb
  figures.forEach((f, i) => {
    for (const [ax, ay, bx, by] of STROKES[f]!) {
      const a = [left + i * (wide + gap) + ax * wide, ay * high - high / 2] as const, b = [left + i * (wide + gap) + bx * wide, by * high - high / 2] as const, long = Math.hypot(b[0] - a[0], b[1] - a[1]), [u, v] = [-(b[1] - a[1]) / long, (b[0] - a[0]) / long]
      const [thick, dry] = [0.019, 0.014], at = (p: readonly [number, number], r: number): V => [p[0] + u * r, p[1] + v * r, 0]
      m.quad(paint, at(a, -thick), at(b, -dry), at(b, dry), at(a, thick))
    }
  })
  m.surface = previous
}

function head(m: Cut, n: number) {
  const x = end - 0.063
  m.box(K.green, x, 0.55, 0, 0.113, 0.282, T.wide - 0.04)
  m.box(yellow, end - 0.077, 0.701, 0, 0.154, 0.046, T.wide)
  m.at([x + 0.058, 0.568, -0.184], PI / 2, () => number(m, n))
  // The sloped face tips the number up at the rider.
  const left = -0.39, right = 0.012, length = Math.SQRT2 * 0.151
  m.quad(K.green, [end, 0.724, left], [end, 0.724, right], [end, 0.875, right], [end, 0.875, left])
  for (const z of [left, right]) m.tri(K.iron, [0.699, 0.724, z], [end, 0.724, z], [end, 0.875, z])
  m.at([end - 0.0755, 0.7995, (left + right) / 2], -PI / 2, () => {
    m.panel(K.moss, 0, 0, 0, right - left, length)
    m.panel(yellow, 0, 0.093, 0.002, right - left, 0.027)
    m.quad(K.steel, [-0.201, 0.053, 0.004], [-0.109, 0.063, 0.004], [-0.068, 0.106, 0.004], [-0.201, 0.106, 0.004])
    m.at([0, -0.01, 0.003], 0, () => number(m, n), 0.907)
  }, 1, 0, -PI / 4)
  for (const s of [-1, 1]) {
    m.box(K.iron, x, 0.514, s * (side - 0.04), 0.124, 0.33, 0.079)
    m.tri(K.steel, [end, 0.604, s * 0.39], [end, s > 0 ? 0.536 : 0.58, s * 0.434], [end, 0.634, s * 0.452])
  }
  // Where the steel shows through on the sill and the sides of the end board.
  m.quad(K.steel, [0.729, 0.725, 0.33], [0.788, 0.725, 0.353], [0.802, 0.725, 0.46], [0.729, 0.725, 0.46])
  m.quad(K.rust, [0.846, 0.44, 0.06], [0.846, 0.42, 0.3], [0.846, 0.498, 0.386], [0.846, 0.469, 0.238])
  m.tri(K.ochre, [0.847, 0.49, 0.261], [0.847, 0.556, 0.386], [0.847, 0.459, 0.386])
  m.quad(pea, [0.729, 0.595, 0.27], [0.729, 0.679, 0.049], [0.729, 0.679, 0.385], [0.729, 0.572, 0.385])
  lantern(m)
}

function board(m: Cut) {
  const { y } = T.board, x = -T.board.x
  for (const s of [-1, 1]) {
    const z = s * 0.267
    m.beam(K.iron, [end - 0.1, deck - 0.019, z], [x, y - 0.048, z], 0.057, 0.066)
  }
  m.box(K.rust, x - 0.02, y - 0.026, 0, 0.30, 0.052, 0.696)
  for (const s of [-1, 1]) {
    const z = s * 0.15
    m.quad(ash, [x - 0.114, y + 0.001, z - 0.104], [x - 0.132, y + 0.001, z + 0.128],
      [x + 0.132, y + 0.001, z + 0.084], [x + 0.121, y + 0.001, z - 0.129])
    m.tri(rubbed, [x - 0.13, y + 0.002, z + 0.029], [x + 0.127, y + 0.002, z + 0.068], [x + 0.096, y + 0.002, z - 0.074])
  }
  m.box(yellow, x + 0.15, y - 0.027, 0, 0.04, 0.054, 0.71)
  m.quad(K.steel, [x + 0.171, y, -0.29], [x + 0.171, y - 0.04, -0.13], [x + 0.171, y - 0.047, 0.08], [x + 0.171, y, 0.206])
}

function body(m: Cut, n: number) {
  m.box(K.soot, 0, deck - 0.015, 0, T.long - 0.014, 0.022, 0.78)
  for (const x of T.axles) m.box(K.iron, x, RAILS.top + T.wheel + 0.076, 0, 0.15, 0.185, 0.562)
  for (let i = -2; i <= 2; i++) {
    const z = i * 0.156, a = z - 0.072, b = z + 0.072, l = end - 0.06
    m.quad(i === 0 ? ash : i % 2 ? '#ac804f' : '#845c36', [-l, deck, a], [-l, deck, b], [l, deck, b], [l, deck, a])
  }
  for (const yaw of [0, PI]) m.at([0, 0, 0], yaw, () => {
    m.box(K.green, 0, deck - 0.056, side - 0.039, T.long - 0.25, 0.112, 0.078)
    m.tri(K.steel, [-0.677, deck + 0.001, side], [-0.515, deck + 0.001, side - 0.06], [-0.204, deck + 0.001, side])
    m.tri(rubbed, [-0.625, deck + 0.001, -0.071], [0.458, deck + 0.001, -0.026], [-0.366, deck + 0.001, -0.012])
    m.at([T.hinge.x, T.hinge.y, side - 0.036], 0, () => {
      m.post(K.iron, 0, 0, 0, 0.106, 0.068, 0.106, 6)
      m.disc(yellow, 0, 0.036, 0, 0.055, 0.055, 6)
    }, 1, 0, PI / 2)
    head(m, n)
    board(m)
  })
}

export const handA: RailsHand = { rails, bend, stop, body, bar, axle, flame, sacks }
