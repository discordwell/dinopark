import { Group } from 'three'
import {
  Cut,
  brick,
  cream,
  glass,
  gold,
  ink,
  instance,
  mint,
  orange,
  paper,
  sea,
  PI,
  tau,
  tile,
  type Press,
  type V,
} from '../ink.ts'
import { flat } from '../terrain.ts'
import { ramp } from './transfer.ts'

const sides = [-1, 1]

// Keep the checkpoint piers and amber course. Shorten the return wings
// into two hinge pockets so the leaves can swing clear on the town side.
export function gates(press: Press) {
  const root = new Group(),
    m = new Cut(press)
  for (const s of sides) {
    m.box(paper, s * 8.625, 3.2, 0, 6.75, 6.4, 3)
    m.box(sea, s * 8.625, 6.6, 0, 6.75, 0.6, 3.3)
    m.box(ink, s * 6.35, 3.6, 0, 2.2, 7.2, 3.8)
    m.box(gold, s * 6.35, 7.6, 0, 2.32, 0.8, 4)
  }
  m.box(ink, 0, 6.88, 0, 10.55, 1.1, 1.96)
  m.box(gold, 0, 7.48, 0, 10.6, 0.17, 2.14)
  root.add(m.finish())
  const leaves = sides.map((s) => {
    const l = new Cut(press)
    l.box(sea, -s * 2.625, 3.16, 0, 5.25, 6.28, 0.52)
    for (const d of sides) {
      l.beam(mint, [-s * 0.36, 3 + d * 2.63, 0.34], [-s * 4.92, 3 - d * 2.63, 0.34], 0.25)
      l.box(ink, -s * 2.625, 3.24, d * 0.45, 5.25, 1.4, 0.16)
      for (let i = 0; i < 3; i++)
        l.at([-s * (0.97 + i * 1.61), 3.24, d * 0.58], 0, () => l.box(gold, 0, 0, 0, 0.91, 1.27, 0.14), 1, -0.33)
    }
    const leaf = l.finish()
    leaf.position.x = s * 5.25
    root.add(leaf)
    return leaf
  })
  const p = new Cut(press)
  p.box(gold, 0, 6.89, 1.16, 3, 0.76, 0.22)
  const signal = p.finish(false)
  root.add(signal)
  const a = instance(root, { open: 1, shut: 1, close: 1.2, reopen: 1.2 }, (clip, t) => {
    const closed = clip === 'shut' ? 1 : clip === 'open' ? 0 : ramp(clip === 'close' ? t : 1.2 - t, 0, 1.2)
    leaves.forEach((l, i) => {
      l.rotation.y = (-sides[i]! * (1 - closed) * PI) / 2
    })
    signal.scale.x = 0.28 + 0.72 * closed
  })
  a.setPose('open', 0)
  return a
}

export function bentGate(m: Cut) {
  // Hang one jamb out of square and bend the other all the way down.
  for (const s of sides) {
    m.box(ink, s * 4, 3.25, 0, 1.23, 6.5, 1.31)
    m.box(gold, s * 4, 6.2, 0, 1.14, 0.91, 1.13)
    const top: V = s === 1 ? [2, 0.7, 7] : [-7, 4, 5]
    m.beam(brick, [s * 4, 5, 0], top, 1.72)
    m.beam(orange, [s * 4, 5.56, 0], [top[0], top[1] + 0.52, top[2]], 0.84)
    m.beam(ink, [s * 4, 1, 0], [top[0], 0.45, top[2]], 0.62)
    m.beam(ink, top, [top[0], 0.42, top[2]], 0.7)
  }
  for (let i = 0; i < 7; i++) {
    const s = i % 2 ? 1 : -1
    m.at([s * 2.38 - i * i * 0.11, 0.31, i * 5.32 - 6], -0.06 * i, () => {
      m.disc('#72462c', 0, 0, 0, 1.83, 1.65, 6)
      for (const d of [-1, 0, 1])
        m.tri('#72462c', [0, 0.01, 0.5], [d * 2.96, 0.01, 4.03 - Math.abs(d) * 0.51], [d * 1.38 + 1.17, 0.01, 0.42])
    })
  }
  return instance(m.finish(false))
}

export function pad(m: Cut, far: boolean) {
  m.post(paper, 0, 0.45, 0, 26, 0.9, 26, 12)
  m.post(sea, 0, 1, 0, 24, 0.42, 24, 12)
  m.disc(gold, 0, 1.25, 0, 19, 19, 20)
  m.disc(ink, 0, 1.31, 0, 17, 17, 20)
  for (const s of sides) flat(m, paper, s * 7, 1.38, 0, 5, 21)
  flat(m, paper, 0, 1.38, 0, 12, 5)
  if (!far)
    for (let i = 0; i < 8; i++)
      m.at([0, 0, 0], (i * PI) / 4, () => {
        m.post(ink, 0, 1.6, 23, 1, 1.42)
        m.post(gold, 0, 2.55, 23, 1.06, 0.75)
      })
  return instance(m.finish(false))
}

export function flightCage(m: Cut, far: boolean) {
  const count = far ? 8 : 12
  const point = (i: number, j: number): V => {
    const a = (tau * i) / count
    const r = [1, 1, 0.72, 0.17][j]!
    return [38 * r * Math.sin(a), [0, 22, 33, 40][j]!, 29 * r * Math.cos(a)]
  }
  if (m.night) m.surface = tile.armour
  else {
    m.disc('#81be53', 0, 0.18, 0, 38, 29, count)
    m.disc(glass, -9, 0.28, 3, 16, 12, 9)
    for (const s of sides) {
      m.post(brick, s * 15, 7, -9, 1.4, 14)
      m.box(cream, s * 15, 14, -9, 13, 1.75, 5)
      // Resting wings on the high perches.
      for (const d of sides) m.tri(ink, [s * 15, 18, -6], [s * 15 + d * 10, 22, -12], [s * 15, 16, -11])
    }
  }
  for (let i = 0; i < count; i++) {
    const torn = m.night && (i === 0 || i === count - 1)
    m.beam(sea, point(i, 0), point(i + 1, 0), 2.8)
    m.beam(ink, point(i, 0), point(i, 1), 1.76)
    for (let j = 1; j <= 3; j++) {
      if (torn && j > 1) continue
      m.beam(j === 1 ? gold : paper, point(i, j), point(i + 1, j), j === 1 ? 1.95 : 1.05)
      if (j === 3) continue
      m.beam(paper, point(i, j), point(i, j + 1), 1.11)
      if (!far) for (const d of [0, 1]) m.beam(sea, point(i + d, j), point(i + 1 - d, j + 1), 0.45)
    }
    if (!far) for (const d of [0, 1]) m.beam(sea, point(i + d, 0), point(i + 1 - d, 1), 0.46)
    if (torn) {
      // The collapsed bays retain a diamond mesh down to the rip.
      const knot = (k: number, j: number): V => {
        const f = k / 6
        return [
          (x * (1 - f) + point(i + 1, 1)[0] * f) * (1 - j * 0.046),
          22 - j * 2.14,
          z * (1 - f) + point(i + 1, 1)[2] * f - j * 0.88,
        ]
      }
      const [x, , z] = point(i, 1)
      for (let k = 0; k < 6; k++) {
        for (let j = 0; j < 3 + (k % 2); j++) {
          m.beam(paper, knot(k, j), knot(k + 1, j + 1), 0.16)
          m.beam(cream, knot(k + 1, j), knot(k, j + 1), 0.16)
        }
        const f = k / 6
        const end: V = [x * (1 - f) + point(i + 1, 1)[0] * f, 22, z * (1 - f) + point(i + 1, 1)[2] * f]
        const split: V = [end[0] * 0.78, 8 + 4 * Math.sin(i + 2 * k), end[2] - 5]
        m.beam(paper, knot(k, 3), split, 0.21)
        m.beam(cream, knot(k + 1, 3), split, 0.22)
        m.beam(paper, split, [split[0] - 1, split[1] - 2 - (k % 3), split[2] + 1], 0.23)
      }
    }
  }
  if (!m.night) {
    m.post(gold, 0, 40, 0, 7, 2, 4)
    m.box(sea, 0, 6, 29, 14, 12, 6)
    m.box(paper, 0, 12, 29, 17, 2, 8)
    m.box(ink, 0, 4, 32, 8, 8, 1)
    m.shadowShape((p) => p.disc(ink, 0, 15, 0, 34, 26, 12))
  }
  const root = m.finish()
  if (m.night) root.scale.setScalar(0.47)
  return instance(root)
}

export function hatchery(m: Cut, far: boolean) {
  m.box(paper, 0, 6, 0, 56, 12, 32)
  for (const s of sides) {
    m.box(orange, 0, 8, s * 16, 52, 6, 1)
    m.box(brick, 0, 12, s * 9, 60, 2.4, 18)
    m.beam(gold, [s * 8, 4, 18], [s * 8, 14, 18], 1.22)
    if (!far) for (let j = -3; j <= 3; j++) m.box(paper, j * 7, 8, s * 16.56, 0.91, 6, 0.65)
  }
  m.box(sea, 0, 5, 17, 14, 10, 2)
  m.box(gold, 0, 11, 18, 19, 2, 8)
  for (let i = -1; i <= 1; i++) {
    m.post(sea, i * 15, 14, 0, 8, 3, 7)
    m.lathe(
      paper,
      [
        [15, 5, 5, i * 15, 0],
        [19, 6.7, 6.7, i * 15, 0],
        [25, 4, 4, i * 15, 0],
        [27, 1.3, 1.3, i * 15, 0],
      ],
      far ? 5 : 9,
    )
    if (!far)
      for (let j = 0; j < 4; j++) m.at([i * 15, 0, 0], (j * PI) / 2, () => m.box(cream, 0, 19, 6.27, 3, 2, 1.23))
  }
  m.shadowShape((p) => p.box(ink, 0, 7, 0, 56, 14, 32))
  return instance(m.finish())
}
