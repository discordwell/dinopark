import { arc, Cut, gold, green, growing, ink, lime, paper, random, tau, type V } from '../ink.ts'
import { flat } from '../terrain.ts'
import { fronds } from '../fronds.ts'

export const terrains = ['grass', 'forest', 'scrub', 'beach', 'high'] as const
export type Terrain = (typeof terrains)[number]
export type Reserve = readonly [x: number, z: number, width: number, depth: number]
export const zoneCentre = (x: number, y: number) => ({ x: x * 360 + 180, z: y * 240 + 120 })
const sand = '#ffe3a2'
const soil = {
  grass: ['#8fd458', '#7ecb53', '#a5de5d', '#b6e971', '#58ac42'],
  forest: ['#41ac68', '#3ea764', '#52bb66', '#6ac659', '#30845d'],
  scrub: ['#dfba69', '#d9aa5b', '#e9c773', '#ffdb7d', '#bd8f46'],
  beach: [sand, '#ffdd94', '#ffe9b1', '#fff3cc', '#edc57e'],
  high: ['#93cdad', '#81c5ab', '#a5d5b4', '#d0e4bd', '#6caf9b'],
} as const

export const palm = growing(function palm(m: Cut, small: boolean) {
  m.lathe(
    '#ac6536',
    [
      [0, 1.6, 1.5],
      [10, 1.24, 1.26, 4],
      [22, 0.95, 0.95, 5],
    ],
    5,
  )
  m.at([5, 22, 0], 0, () => fronds(m, 0, 0, 0, 17, small), 4.6)
  m.post(green, 5, 21, 0, 3.2, 2, 2, 5)
  if (!small) for (let i = 0; i < 3; i++) m.post(gold, 3 + i * 1.7, 20, 2.3, 1.1, 2, 1, 5)
})

// Joined crowns with a deep skirt, a side facing the sky and a lime cap.
const almond = growing(function almond(m: Cut, i: number, broad: boolean) {
  const canopy = ['#2da755', '#67bf3f', '#36b877', '#a5d733', '#3dc346'][i % 5]!
  const top = ['#77cf3b', '#aae049', '#76d974', '#d8ed54', '#86db43'][i % 5]!
  const w = broad ? 21 : 17
  m.box('#875432', 0, 7, 0, 3, 14, 3)
  if (broad) for (const s of [-1, 1]) m.beam('#875432', [0, 6, 0], [s * 10, 14, 0], 1.65)
  m.lathe(
    (_, j) => (j === 0 ? '#147550' : j === 1 ? canopy : top),
    [
      [11, w * 0.52, 9],
      [14, w, 15],
      [broad ? 19 : 25, w * 0.8, 12, -2],
      [broad ? 21 : 30, w * 0.36, 6, -5],
    ],
    6,
  )
})
function stone(m: Cut, warm: boolean, i: number) {
  const ledge = warm ? ['#b6754c', '#e49552', '#ffe09c'] : ['#637e94', '#91a6b7', '#ecf1dd']
  m.lathe(
    (s, j) => ledge[j === 0 ? 0 : j === 1 ? 1 : 2]!,
    [
      [0, 18, 16],
      [7, 17, 16],
      [18 + i, 13, 12, -4],
      [21 + i, 9, 9, -5],
    ],
    6,
  )
}
const leaf = growing(function leaf(m: Cut, c: string, h: number, w: number) {
  for (let j = 0; j < 7; j++) {
    const [s, t] = arc(j, 7)
    const y = j % 2 ? h : h * 0.48
    const mid: V = [s * w * 0.45, y * 0.78, t * w * 0.45]
    const tip: V = [s * w, y, t * w]
    for (const k of [-1, 1]) {
      const edge: V = [mid[0] + k * t * w * 0.22, y * 0.6, mid[2] - k * s * w * 0.22]
      m.tri(k > 0 ? c : green, [0, 0, 0], edge, tip)
    }
  }
})
export function patch(m: Cut, terrain: Terrain, i: number, far: boolean) {
  switch (terrain) {
    case 'grass':
      almond(m, i, true)
      break
    case 'forest':
      almond(m, i, false)
      break
    case 'beach':
      palm(m, far)
      break
    case 'high':
      stone(m, false, i % 8)
      m.at([10, 0, 7], 1, () => stone(m, false, 0), 0.47)
      break
    case 'scrub':
      m.at([0, 0, 0], 0, () => stone(m, true, 1), 0.39)
      m.at([5, 0, 4], 0, () => leaf(m, i % 2 ? '#97c039' : '#dd6d31', 11, 10))
      m.post('#d6a332', 4, 8, 4, 1.4, 5, 1.2, 4)
      break
  }
}

// A continuous 24 m survey. Same displaced corners on both sides of a
// boundary. Leave the outside edge true for the sand and reef mesh.
export function turf(m: Cut, terrain: Terrain, index: number, far: boolean, clear: readonly Reserve[]) {
  const [base, low, high, light, dark] = soil[terrain]
  const { x: ox, z: oz } = zoneCentre(index % 8, Math.floor(index / 8))
  const point = (i: number, j: number): V => {
    const x = i * 24 - 180,
      z = j * 24 - 120,
      u = ox + x,
      v = oz + z
    return [
      x + (u === 0 || u === 2880 ? 0 : 5 * Math.sin(v * 0.06 + u * 0.04)),
      0,
      z + (v === 0 || v === 1440 ? 0 : 5 * Math.sin(u * 0.047 - v * 0.04)),
    ]
  }
  for (let j = 0; j < 10; j++)
    for (let i = 0; i < 15; i++) {
      m.quad(base, point(i, j + 1), point(i + 1, j + 1), point(i + 1, j), point(i, j))
    }
  const groundVertices = m.vertexCount
  const r = random((index + 223) * 3717)
  const casts: [number, number, number, number][] = []
  const open = (x: number, z: number, d: number) =>
    !clear.some(([a, b, w, h]) => Math.abs(x - a) < w / 2 + d && Math.abs(z - b) < h / 2 + d)
  // Patches of coloured blades, dry gullies, and scallops of windblown sand.
  for (let i = 0; i < 108; i++) {
    const x = (r() - 0.5) * 316,
      z = (r() - 0.5) * 204,
      k = 4 + 14 * r(),
      t = r()
    if (!open(x, z, 1)) continue
    const c = t < 0.25 ? dark : t < 0.45 ? light : high
    if (i % 3 === 0) m.disc(t < 0.5 ? low : high, x, 0.005, z, k, k * 0.57, 7, 0.18)
    if (terrain === 'beach') {
      if (i % 3) m.tri(c, [x - k, 0.012, z], [x + k, 0.012, z - 1], [x + k * 0.5, 0.012, z + 2])
    } else {
      for (let j = -1; j < 2; j++)
        m.tri(c, [x + j * 2, 0.015, z], [x + 2 + j * 2, 0.015, z + 1], [x + 4 * j + 0.7, 0.2 + k * 0.22, z - 1.8])
      if (terrain === 'grass' && i % 5 === 0) m.disc(i % 2 ? paper : gold, x, 3, z, 1.55, 1.55, 5)
    }
  }
  // Stratify the mature trees, then grow clumps from the same roots.
  const count = { forest: 54, grass: 5, scrub: 15, beach: 5, high: 7 }[terrain]
  for (let i = 0; i < count; i++) {
    const x = terrain === 'forest' ? ((i % 9) + r() * 0.82) * 37 - 164 : (r() - 0.5) * 294
    const z = terrain === 'forest' ? (Math.floor(i / 9) + r() * 0.8) * 34 - 99 : (r() - 0.5) * 166
    const size = (0.72 + r() * 0.58) * (terrain === 'high' ? 1.39 : 1)
    for (let j = 0; j < (terrain === 'forest' ? 1 : i % 2 ? 2 : 3); j++) {
      const u = x + [0, 20, -19][j]!,
        v = z + [0, 9, -8][j]!
      const s = size * (j === 0 ? 1 : 0.58)
      const a = r() * tau
      if (!open(u, v, 14 * s) || Math.abs(u) + 22 * s > 178 || Math.abs(v) + 22 * s > 118) continue
      m.at([u, 0, v], a, () => patch(m, terrain, i + j + index * 3 + Math.floor(a * 2), far), s)
      if (terrain === 'forest' && i % 3 === 0) {
        m.lathe(
          '#4db338',
          [
            [2, 7, 9, u + 8, v + 7],
            [10, 12, 10, u + 8, v + 7],
            [14, 7, 6, u + 6, v + 6],
          ],
          5,
        )
      }
      if (terrain === 'high' && j === 0) {
        m.disc('#83b09c', u, 0.02, v, 26 * s, 20 * s, 9, 0.14)
        for (const d of [-1, 1]) {
          const a = u + d * 18 * s,
            b = v + 8 * d
          m.post('#116f63', a, 9, b, 7, 18, 0.5, 6)
          m.post('#3fa966', a, 16, b, 5, 14, 0.3, 6)
        }
      }
      casts.push([u, v, (terrain === 'scrub' ? 4 : 15) * s, (terrain === 'scrub' ? 7 : 14) * s])
    }
  }
  if (!far)
    for (let i = 0; i < 120; i++) {
      const x = (r() - 0.5) * 344,
        z = (r() - 0.5) * 222
      if (!open(x, z, 5)) continue
      if (terrain === 'beach' || terrain === 'high') {
        m.at([x, 0, z], i, () => stone(m, terrain === 'beach', 0), 0.05 + 0.12 * r())
      } else {
        m.at([x, 0, z], i, () => leaf(m, terrain === 'scrub' ? '#dfde54' : lime, 3, 4))
        if (i % 3 === 0) m.post(i % 2 ? '#ff7643' : gold, x, 3, z, 1, 2, 1.7, 5)
      }
    }
  m.shadowShape((p) => {
    for (const [x, z, y, w] of casts) p.disc(ink, x, y, z, w, w * 0.84, 6)
  })
  // Ink by world position at all four corners to keep the sun patches
  // continuous across the 150 cells and across zones of the same land.
  const mesh = m.finish()
  const pos = mesh.geometry.getAttribute('position'),
    colors = mesh.geometry.getAttribute('paint')
  for (let i = 0; i < groundVertices; i++) {
    const x = ox + pos.getX(i),
      z = oz + pos.getZ(i)
    const f =
      Math.cos(x * 0.027 + z * 0.034) + 0.82 * Math.sin(x * 0.051 - z * 0.015) + 0.3 * Math.sin((x + z) * 0.135)
    const n = parseInt((f > 0.76 ? high : f < -0.8 ? low : base).slice(1), 16)
    colors.setXYZ(i, (n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255)
  }
  return mesh
}

// All four walks run clockwise. Fan out at the corners across a quarter
// turn. The landward edge runs exactly under the outside survey line.
export function coastline(m: Cut) {
  const sandbar = '#ffdc90',
    water = '#20b9cc'
  // Recess the ocean field. At whole island scale the depth error on
  // clipped, kilometre-wide triangles can exceed the deck of a jetty.
  flat(m, water, 0, -8, 0, 7200, 7200)
  const r = random(826)
  for (let i = 0; i < 1900; i++) {
    const x = (r() - 0.5) * 5800,
      z = (r() - 0.5) * 5500
    if (Math.abs(x) < 1470 && Math.abs(z) < 750) continue
    m.at([x, -4, z], Math.PI / 4, () => {
      m.disc(i % 4 ? '#37c4d3' : '#88e9e6', 0, 0, 0, 6 + r() * 23, 3, 6)
      if (i % 5 === 0) m.disc('#a4efea', -12, 0, 6, 9, 1.6, 5)
    })
  }
  const rim: V[][] = []
  for (let side = 0; side < 4; side++) {
    const n = side % 2 ? 90 : 180,
      angle = (side * Math.PI) / 2
    for (let i = 0; i < n + 14; i++) {
      const a = angle + (Math.max(0, i - n) * Math.PI) / 28
      const k = Math.min(i / n, 1)
      const x = side === 0 ? 2880 * k - 1440 : side === 1 ? 1440 : side === 2 ? 1440 - 2880 * k : -1440
      const z = side === 1 ? 1440 * k - 720 : side === 2 ? 720 : side === 3 ? 720 - 1440 * k : -720
      const t = (tau * rim.length) / 596
      const point = Math.max(0, Math.cos(12 * t + 0.7))
      const w = Math.min(
        Math.abs(x - z) > 2070 ? 46 : 120,
        43 + 16 * Math.sin(17 * t) + 10 * Math.cos(29 * t) + 4 * Math.sin(83 * t) + 35 * point ** 4,
      )
      const d = w + 102 + 42 * Math.cos(11 * t) + 14 * Math.sin(43 * t)
      rim.push(
        [-1, w * 0.22, w * 0.81, w, w + 6, w + 15, d, d + 36, d + 43, d + 115].map((b) => [
          x + b * Math.sin(a),
          0.024,
          z - b * Math.cos(a),
        ]),
      )
    }
  }
  const colors = ['#efd086', sand, sandbar, paper, '#a2f4de', '#4de5cd', '#27d8d0', '#47e3db', '#26cbd0', water]
  for (let i = 0; i < rim.length; i++) {
    const a = rim[i]!,
      b = rim[(i + 1) % rim.length]!
    for (let j = 0; j < colors.length - 1; j++) {
      const foam = j === 7 && Math.sin(i * 0.39) > 0.6
      const c = foam ? '#b0f8e9' : colors[j]!
      m.wash(c, [0, 2, 3, 7].includes(j) ? c : colors[j + 1]!, a[j]!, b[j]!, b[j + 1]!, a[j + 1]!)
    }
    const [u, , v] = a[2]!
    const clearPier = !(u > 1440 && Math.abs(v) < 240)
    if (clearPier && i % 47 < 3 && i < 578) {
      const [x, , z] = a[1]!
      m.at([x, 0.025, z], i, () => palm(m, true), 0.65 + 0.63 * r())
      m.disc('#dcaa58', x, 0.05, z, 9, 7, 8)
    }
    if (clearPier && i % 19 < 3 && i % 2 === 0) {
      const [x, , z] = a[4]!
      m.at([x, 0.025, z], i, () => stone(m, true, 2), 0.25 + r() * 0.55)
    }
  }
  // Unsurveyed sandbars break the reflection outside the rim.
  for (const [x, z, size] of [
    [-845, -1180, 0.8],
    [-735, -1186, 0.38],
    [620, -1120, 0.56],
    [906, 1180, 0.78],
    [-533, 1110, 0.66],
  ] as const) {
    m.at(
      [x, -1, z],
      0.15,
      () => {
        m.disc('#33cfd0', 0, 0, 0, 156, 92, 25, 0.19)
        m.disc('#6be5d7', 0, 0.25, 0, 103, 66, 25, 0.23)
        m.disc(paper, 0, 0.48, 0, 75, 43, 22, 0.13)
        m.disc(sand, 0, 0.68, 0, 69, 37, 22, 0.14)
        for (const j of [-1, 0, 1]) {
          m.at([j * 23, 0.7, 0], j + 2, () => palm(m, true), j ? 1.15 : 1.84)
          m.disc('#d6a866', j * 23, 0.95, 0, 13, 9, 8)
        }
      },
      size,
    )
  }
}
