import type { TownHouse } from '../../../../core/data/townEnd.ts'
import { tile, type Cut, type V } from '../ink.ts'

const tar = '#101618', wood = '#252b2a', iron = '#1d2325', rust = '#423026', lip = '#4b504c'

// Thin folded zinc, a dark soffit and a turned edge. Seams run with the water.
function sheet(m: Cut, a: V, b: V, c: V, d: V, count: number, seed: number) {
  const under = ([x, y, z]: V): V => [x, y - 0.14, z]
  m.quad(iron, a, b, c, d)
  m.quad('#0c1011', under(d), under(c), under(b), under(a))
  m.quad(wood, a, b, under(b), under(a))
  m.quad(tar, b, c, under(c), under(b))
  m.quad(tar, d, a, under(a), under(d))
  const along = (u: V, v: V, k: number, height: number): V =>
    [u[0] + (v[0] - u[0]) * k, u[1] + (v[1] - u[1]) * k + height, u[2] + (v[2] - u[2]) * k]
  for (let i = 0; i < count; i++) {
    const l = i / count, r = (i + 1) / count
    const paint = (i + seed) % 7 === 0 ? '#352928' : (i + seed) % 3 ? '#222b2e' : '#2b3132'
    m.quad(paint, along(a, b, l, 0.012), along(a, b, r, 0.012), along(d, c, r, 0.012), along(d, c, l, 0.012))
    const fold = l + (count <= 4 ? 0.044 : 0.095) / count
    m.quad(count <= 4 ? '#393c37' : i % 4 ? '#808780' : '#4e4241', along(a, b, l, 0.014), along(a, b, fold, 0.084), along(d, c, fold, 0.084), along(d, c, l, 0.014))
  }
}

function stack(m: Cut, x: number, z: number, top: number, pair: boolean) {
  m.surface = tile.outcrop
  m.box('#302c28', x, top - 1.26, z, 0.82, 2.52, 0.7)
  m.surface = tile.enamel
  m.box(tar, x, top - 0.085, z, 1, 0.19, 0.83)
  for (const dx of pair ? [-0.21, 0.21] : [0]) m.box(wood, x + dx, top + 0.21, z, 0.28, 0.45, 0.31)
}

function gables(m: Cut, width: number, depth: number, e: number, ridge: number, peak: number, seed: number) {
  const dz = depth + 0.32
  for (const s of [-1, 1]) {
    m.tri('#292e2c', [-width, e, s * depth], [width, e, s * depth], [peak, ridge, s * depth])
    const x = s * (width + 0.28), y = e + 0.14 - 0.28 * (ridge - e) / (width - s * peak)
    sheet(m, [x, y, -dz], [x, y, dz], [peak, ridge + 0.14, dz], [peak, ridge + 0.14, -dz], 10, seed)
    m.beam('#45463e', [x, y - 0.055, dz], [peak, ridge + 0.09, dz], 0.17, 0.09)
  }
  m.box(tar, peak, ridge + 0.14, 0, 0.25, 0.14, 2 * dz + 0.1)
}

export function roof(m: Cut, h: TownHouse, seed: number) {
  const { half: { x, z }, eaves: e, ridge: r } = h
  const s = seed % 2 ? 1 : -1
  switch (h.make) {
    case 'gable': {
      gables(m, x, z, e, r, 0, seed)
      stack(m, s * 1.13, s < 0 ? -1.9 : 2.38, r + 0.58, s > 0)
      // Some attics are boarded end-on. The last has a small pair of storm doors.
      if (s > 0) {
        for (let i = -6; i <= 6; i++) {
          const high = (r - e) * (1 - (Math.abs(i) + 0.5) / 7)
          m.panel(i % 3 ? '#222524' : '#343531', i * x / 7, e + high / 2, z + 0.017, x / 7 - 0.045, high)
        }
        m.panel(tar, 0, 5.91, z + 0.03, 1.32, 1.44)
        for (const u of [-0.28, 0.28]) m.panel('#333430', u, 5.91, z + 0.04, 0.51, 1.2)
        m.panel(lip, 0, 5.17, z + 0.06, 1.62, 0.11)
      } else {
        m.panel('#101516', 0, 5.93, z + 0.02, 0.91, 1.03)
        for (let i = 0; i < 4; i++) m.panel('#383931', 0, 5.6 + i * 0.19, z + 0.044, 0.75, 0.094)
      }
      break
    }
    case 'steps':
      gables(m, x, z, e, r, 0.85 * s, seed)
      m.beam(iron, [-s * 1.68, e, -1], [-s * 1.5, r + 2.32, -1], 0.1)
      for (const y of [r + 1.44, r + 2.08]) m.beam(wood, [-s * 1.5 - 0.95, y, -1], [-s * 1.5 + 0.95, y + 0.08, -1], 0.075)
      break
    case 'long': {
      m.at([0, 0, 0], Math.PI / 2, () => gables(m, z, x, e, r, 0, seed))
      // A shed dormer above the sleeping loft and the black stove flue at the other end.
      const dx = s * 2.65
      m.box(wood, dx, 3.59, 1.65, 2.54, 1.65, 1.32)
      m.panel('#090e11', dx, 3.96, 2.32, 1.87, 0.71)
      m.panel('#484741', dx, 3.96, 2.34, 0.13, 0.74)
      sheet(m, [dx - 1.44, 4.5, 2.55], [dx + 1.44, 4.5, 2.55], [dx + 1.44, 4.86, 0], [dx - 1.44, 4.86, 0], 4, seed)
      m.box(iron, -s * 3.89, r + 0.23, 0.69, 0.36, 2.7, 0.36)
      m.box(tar, -s * 3.89, r + 1.46, 0.69, 0.59, 0.18, 0.59)
      break
    }
    case 'balcony': {
      const a = x + 0.45, b = z + 0.44
      for (const hand of [-1, 1]) {
        sheet(m, [-a, e, hand * b], [a, e, hand * b], [1.94, r, 0], [-1.94, r, 0], 8, seed)
        m.tri('#202729', [a * hand, e, -b], [a * hand, e, b], [1.94 * hand, r, 0])
        m.beam(iron, [a * hand, e, -b], [a * hand, e, b], 0.16)
      }
      stack(m, s * 1.42, -0.92, r + 0.9, true)
      break
    }
    case 'shop': {
      sheet(m, [-x - 0.27, e, -z - 0.28], [x + 0.27, e, -z - 0.28], [x + 0.27, r, z + 0.25], [-x - 0.27, r, z + 0.25], 7, seed)
      for (const hand of [-1, 1]) m.tri(wood, [hand * x, e, -z], [hand * x, e, z], [hand * x, r, z])
      m.panel(wood, 0, (e + r) / 2, z, 2 * x, r - e)
      m.box(tar, 0, r + 0.015, z + 0.25, 2 * x + 0.7, 0.22, 0.22)
      const dx = s * 1.86
      m.lathe((i, j) => j === 1 ? i % 2 ? '#342b25' : wood : tar,
        [[4.76, 1.04, 1.04, dx, -0.8], [5.45, 1.04, 1.04, dx, -0.8], [6.78, 1.04, 1.04, dx, -0.8], [6.95, 1.12, 1.12, dx, -0.8]], 8)
      break
    }
  }
}

// Two oars propped blade-up, one with paint left on it.
export function oars(m: Cut) {
  for (const s of [-1, 1]) {
    const x = -1.15 + 0.17 * s, end = x + 0.13 * s, y = 2.38 + 0.18 * s
    m.beam('#564736', [x, -0.09, 0.42], [end, y, 0.15], 0.075)
    m.quad(s < 0 ? '#613a2b' : '#757565', [end - 0.04, y - 0.23, 0.2], [end + 0.04, y - 0.23, 0.2],
      [end + 0.121, y + 0.57, 0.09], [end - 0.117, y + 0.57, 0.09])
  }
}

function hood(m: Cut, x: number, top: number, half: number, out: number) {
  sheet(m, [x - half, top, out], [x + half, top, out], [x + half, top + 0.4, 0], [x - half, top + 0.4, 0], 4, 1)
  for (const u of [x - half + 0.15, x + half - 0.15]) {
    m.beam(wood, [u, top - (out > 1.2 ? 0.24 : 0.52), 0], [u, top - 0.07, out - 0.14], 0.12)
  }
}

// Slatted fish boxes below the broad shutter, just clear of the sill.
function fishBox(m: Cut) {
  m.box('#171c1b', 0, 0.2, 0, 1.05, 0.51, 0.7)
  for (const x of [-0.45, 0.45]) m.box('#423b30', x, 0.2, 0.34, 0.11, 0.59, 0.12)
  for (let i = 0; i < 3; i++) m.panel(i === 2 ? '#645743' : '#493c30', 0, 0.09 + 0.158 * i, 0.41, 1.06, 0.117)
}

export function fittings(m: Cut, h: TownHouse, seed: number) {
  const { half: { x }, door: d, eaves: e } = h
  const side = seed % 2 ? 1 : -1
  if (h.make === 'gable' || h.make === 'long') {
    hood(m, d.x, 2.46, 0.91, 1.03)
    // A gutter falling towards the iron elbow.
    const end: V = [side * (x + 0.2), e - 0.21, h.make === 'long' ? 0.29 : 0.12]
    const start: V = h.make === 'long' ? [-end[0], e - 0.13, 0.29] : [end[0], e - 0.13, -2 * h.half.z]
    m.beam('#373b39', start, end, 0.16)
    const u = side * (x - 0.17)
    m.beam(rust, [u, 0.32, 0.12], [u + 0.06, e - 0.45, 0.12], 0.15)
    m.beam(iron, [u + 0.06, e - 0.45, 0.12], end, 0.15)
    m.beam(iron, [u, 0.32, 0.12], [u, 0.13, 0.42], 0.16)
  } else if (h.make === 'shop') {
    hood(m, -1.2, 2.62, 2.1, 1.46)
    m.at([-1.84, 0, 0.53], 0.16, () => fishBox(m))
    m.at([-0.64, 0, 0.68], -0.08, () => fishBox(m))
    m.panel(iron, -1.2, 1.43, 0.046, 0.18, 1.66)
    m.panel(tar, -1.2, 2.94, 0.017, 4.36, 0.45)
    for (let i = 0; i < 9; i++) {
      const x = -2.54 + i * 0.33
      m.panel(i % 3 ? '#262825' : '#30332e', x, 1.45, 0.041, 0.29, 1.52)
    }
    for (const y of [0.96, 1.91]) m.panel('#433c31', -1.2, y, 0.048, 3.3, 0.115)
    m.box(iron, x - 0.3, 2.34, 0.12, 0.21, 4.88, 0.19)
    m.beam(rust, [x - 0.3, 4.72, 0.12], [x - 0.56, 5.46, 0.12], 0.21)
  } else if (h.make === 'balcony') {
    // Under the sills, one low rail all the way round the drying gallery.
    const b = x - 0.25
    m.box(wood, 0, 2.37, 0.74, 2 * b + 0.24, 0.17, 1.48)
    m.panel(tar, 0, 2.31, 1.49, 2 * b + 0.24, 0.1)
    for (const u of [-b, 0.32, b]) {
      m.box(iron, u, 2.47, 1.32, 0.18, 5.82, 0.18)
      m.panel('#4a4034', u + 0.055, 2.55, 1.415, 0.055, 5.66)
      if (u > -b) m.beam(wood, [u, 1.68, 1.32], [u - 0.83, 2.32, 1.32], 0.15)
      m.beam(wood, [u, 4.84, 1.32], [u, 5.59, 0.2], 0.13)
    }
    m.box('#3d3c36', 0, 3.14, 1.35, 2 * b + 0.19, 0.112, 0.14)
    for (let i = 1; i < 19; i++) m.panel(wood, b * (i / 9.5 - 1), 2.78, 1.35, 0.1, 0.72)
    for (const u of [-b, b]) m.box(wood, u, 3.14, 0.69, 0.13, 0.105, 1.32)
    m.box(tar, 0, 5.41, 0.73, 2 * b + 0.36, 0.16, 1.56)
    // Heavy wet cloth doubled back over the rail.
    const left = seed % 2 ? 1.02 : -2.72
    for (let i = 0; i < 6; i++) {
      const x0 = left + i * 0.23, hem = 2.54 + 0.07 * Math.cos(i)
      m.quad(i % 2 ? '#514e44' : '#423f34', [x0, hem, 1.49], [x0 + 0.23, 2.54 + 0.07 * Math.cos(i + 1), 1.49],
        [x0 + 0.23, 3.21, 1.44], [x0, 3.21, 1.44])
    }
  } else {
    // Six risers across the face, the last one the landing.
    m.surface = tile.outcrop
    const rise = (d.y - d.h) / 6
    for (let i = 0; i < 6; i++) {
      const y = (i + 1) * rise, l = -1.74 + i * 0.39, r = i === 5 ? 2.05 : l + 0.39
      const bottom = i ? i * rise : -0.5
      m.panel(i % 2 ? '#33332e' : '#292d2b', (l + r) / 2, (y - 0.5) / 2, 1.39, r - l, y + 0.5)
      m.quad('#4c504e', [l, y, 1.39], [r, y, 1.39], [r, y, 0], [l, y, 0])
      m.quad(iron, [l, bottom, 0], [l, bottom, 1.39], [l, y, 1.39], [l, y, 0])
    }
    m.quad(wood, [2.05, -0.5, 0], [2.05, -0.5, 1.39], [2.05, 6 * rise, 1.39], [2.05, 6 * rise, 0])
    m.surface = tile.enamel
    m.beam(tar, [-1.67, 1, 1.39], [0.43, 2.24, 1.39], 0.11)
    for (const [u, t] of [[-1.66, 1], [0.43, 2.24], [1.96, 2.24]] as const) m.box(iron, u, t / 2, 1.39, 0.14, t, 0.14)
    m.box(iron, 1.96, 2.24, 0.72, 0.12, 0.12, 1.42)
  }
}
