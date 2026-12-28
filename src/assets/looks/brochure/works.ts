import { type Cut, type V, ink, gold, paper, cream, PI, tile, blue } from './ink.ts'
import { lettering } from './lettering.ts'

// Repeated on the feed gate, the yard shutter and the public barriers.
// Blue steel and warm zinc pick up the brown of the track.
export const steel = '#40535b',
  zinc = '#a6bab7',
  ochre = '#ed8c22',
  tyre = '#263543'

export function stripes(m: Cut, x: number, y: number, z: number, width: number, h: number, n: number) {
  const before = m.surface
  m.surface = tile.enamel
  m.panel(tyre, x, y, z, width, h)
  if (m.night) m.surface = tile.leaflet
  const d = width / n
  for (let i = 0; i < n; i++) {
    const left = x - width / 2 + i * d
    const p = (u: number, v: number): V => [left + u * d, y + v * h, z + 0.012]
    m.quad(gold, p(0, -0.5), p(0.54, -0.5), p(1, 0.5), p(0.46, 0.5))
  }
  m.surface = before
}

export function staffOnly(m: Cut, x: number, y: number, z: number, w: number) {
  const before = m.surface
  const h = w * 0.156
  m.surface = tile.enamel
  m.panel(ink, x, y, z, w, h)
  if (m.night) m.surface = tile.kerb
  lettering(m, 'STAFF', x - 0.21 * w, y, z + 0.018, w * 0.47, h * 0.68)
  lettering(m, 'ONLY', x + 0.254 * w, y, z + 0.018, w * 0.376, h * 0.68)
  for (const s of [-1, 1]) m.panel(gold, x, y + s * h * 0.48, z + 0.012, w, h * 0.054)
  m.surface = before
}

// The loops sit on the end plate of the drum. A loose length hangs
// off the near flange and ends at the brass coupling.
export function reel(m: Cut) {
  const before = m.surface
  m.surface = tile.enamel
  m.box(steel, 0, 0, -0.28, 1.76, 0.29, 0.73)
  m.at(
    [0, 0, 0],
    0,
    () => {
      m.post(ink, 0, 0, 0, 1.04, 0.55, 1.04, 12)
      for (const [i, r] of [1, 0.88, 0.76, 0.64, 0.52, 0.4].entries())
        m.disc(i % 2 ? '#157a99' : blue, 0, 0.29 + 0.012 * i, 0, r, r, 12)
      m.post(gold, 0, 0.39, 0, 0.28, 0.17, 0.28, 8)
      m.disc(ink, 0, 0.49, 0, 0.16, 0.16, 8)
    },
    1,
    0,
    PI / 2,
  )
  const path: V[] = [
    [0.51, 0.81, 0.28],
    [0.97, 0.64, 0.3],
    [1.21, 0.09, 0.25],
    [1.22, -0.96, 0.29],
    [0.85, -1.44, 0.35],
    [0.36, -1.43, 0.39],
    [0.08, -1.08, 0.45],
  ]
  for (let i = 1; i < path.length; i++) m.beam(blue, path[i - 1]!, path[i]!, 0.138)
  m.beam(gold, path.at(-1)!, [0.14, -0.79, 0.51], 0.218)
  m.surface = before
}

// Two rails with zinc uprights and yellow caps. Leave the middle of
// the crossing clear on foot, even when the hinged pole is down.
export function worksRail(m: Cut, width: number) {
  const n = Math.ceil(width / 4)
  for (let i = 0; i <= n; i++) {
    const x = (i / n - 0.5) * (width - 0.22)
    m.box(steel, x, 1.05, 0, 0.22, 2.1, 0.22)
    m.panel(gold, x, 1.95, 0.12, 0.22, 0.3)
  }
  for (const y of [0.46, 1.51, 1.86]) {
    m.panel(y === 1.86 ? cream : zinc, 0, y, 0.12, width, 0.16)
    if (y === 1.86) m.box(steel, 0, 2, 0, width, 0.13, 0.21)
  }
}

/** `low`: without its roof, where a ride of his passes over it. */
export function backGate(m: Cut, low = false) {
  for (const s of [-1, 1]) {
    m.box(steel, s * 3.58, 3.74, 0, 0.84, 7.48, 1.1)
    m.box(zinc, s * 3.58, 0.78, 0, 0.95, 1.56, 1.28)
    m.box(gold, s * 3.58, 2, 0, 0.94, 0.8, 1.25)
    m.box(ochre, s * 3.58, 6.62, 0, 1.1, 1.7, 1.33)
  }
  m.box(steel, 0, 6.55, 0, 8.37, 1.84, 1.6)
  for (const s of [-1, 1])
    m.at([0, 0, 0], s > 0 ? 0 : PI, () => {
      stripes(m, 0, 6.54, 0.81, 8.3, 1.36, 5)
    })
  if (low) return
  m.box(steel, 0, 7.9, 0, 8.37, 1.5, 1.6)
  m.box(ink, 0, 8.74, 0, 12.2, 0.37, 5.8)
  m.at([0, 8.94, 0], 0, () => stripes(m, 0, 0, 0, 11.98, 5.54, 4), 1, 0, -PI / 2)
}

export function shutter(m: Cut) {
  m.box(steel, 0, 2.87, 0, 6.4, 5.56, 0.32)
  if (m.night) m.surface = tile.fence
  for (let i = 0; i < 9; i++) m.panel(i % 2 ? '#758b92' : '#8da1a3', 0, 0.53 + 0.56 * i, 0.18, 6.3, 0.51)
  m.surface = tile.enamel
  for (const x of [-2.98, 2.98]) m.box(tyre, x, 2.91, 0.2, 0.39, 5.51, 0.29)
  for (const y of [0.43, 4.91]) stripes(m, 0, y, 0.39, 6.12, 0.44, 8)
  staffOnly(m, 0, 2.25, 0.23, 5.5)
  // On the pen side the latches and ribs are visible above the grass.
  m.at([0, 0, -0.18], PI, () => {
    for (const x of [-2.65, -1.34, 0, 1.34, 2.65]) m.panel(zinc, x, 2.86, 0.01, 0.16, 5.22)
    for (const y of [1.1, 4.42]) stripes(m, 0, y, 0.03, 6.16, 0.56, 6)
  })
  m.shadowShape((a) => a.panel(ink, 0, 2.86, 0, 6.4, 5.56))
}
