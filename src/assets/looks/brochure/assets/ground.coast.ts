import { Cut, define, flat, instance, PI, random, ring, tau, tile, type V } from '../kit.ts'
import { survey } from '../land.ts'

const { sin, cos, abs, max, min } = Math
const deep = '#139ec5',
  tide = '#61e4d4',
  foam = '#fffde1',
  beach = '#ffe096'
const palmShade = '#408e58'
type Ray = { x: number; z: number; dx: number; dz: number }
const along = (p: Ray, r: number, y: number): V => [p.x + r * p.dx, y, p.z + r * p.dz]

// Build a single opaque cut. All the bands in one cross section share
// vertices. The lagoon continues underneath the land, below the plan.
function shore(m: Cut, rays: Ray[], section: (p: Ray, i: number) => [number, number, string][]) {
  const rings = rays.map((r, i) => section(r, i).map(([d, y, c]) => ({ v: along(r, d, y), c })))
  for (let i = 0; i < rings.length; i++) {
    const a = rings[i]!,
      b = rings[(i + 1) % rings.length]!
    for (let j = 1; j < a.length; j++) {
      m.surface = j >= a.length - 3 ? tile.lagoon : tile.enamel
      m.wash(a[j - 1]!.c, a[j]!.c, a[j - 1]!.v, b[j - 1]!.v, b[j]!.v, a[j]!.v)
    }
  }
  m.surface = tile.enamel
}

// Basalt topped with sunlit sandstone, and two tiers of flowering forest.
// Pool shade at the base, without duplicating the islands in the stencil.
function stone(m: Cut, x: number, z: number, r: number, y: number) {
  const h = (0.52 + 0.27 * sin(2 * x)) * r
  m.lathe(
    (i, j) => (j === 2 ? '#ffcc90' : j ? (i % 3 ? '#c77e59' : '#eaa364') : '#875558'),
    [
      [y - 0.21, r, 0.86 * r, x, z],
      [y + 0.31 * h, 0.96 * r, 0.8 * r, x, z],
      [y + 0.83 * h, 0.67 * r, 0.61 * r, x - r * 0.18, z],
      [y + 0.89 * h, 0.42 * r, 0.34 * r, x - r * 0.28, z],
    ],
    6,
  )
  if (r > 6) stone(m, x + 0.77 * r, z + 0.22 * r, 0.36 * r, y)
}
const crowns = [
  ['#106d57', '#199655', '#63bf42'],
  ['#167654', '#67b735', '#b2db3e'],
  ['#095c59', '#078e70', '#3bbe72'],
  ['#aa3d44', '#ff6650', '#ffab39'],
  ['#a52f57', '#ed4762', '#ff9875'],
]
function canopy(m: Cut, x: number, z: number, r: number, y: number, colour: number) {
  const c = crowns[colour]!
  // Two pentagons and a broken crown instead of modelling every twig.
  // The darker basal skirt also covers the shaded underside.
  m.disc('#267c58', x + 0.21 * r, y + 0.04, z - 0.38 * r, r, 0.94 * r, 5, 0.11)
  const brim = ring(5, (s, c) => [x + s * r, y + 0.7 * r, z + 0.92 * r * c])
  const top = ring(5, (s, c) => [x + (0.76 * s - 0.11) * r, y + 1.32 * r, z + 0.7 * r * c])
  for (let i = 0; i < 5; i++) {
    const j = (i + 1) % 5
    m.tri(c[0]!, [x, y, z], brim[i]!, brim[j]!)
    m.quad(c[1]!, brim[i]!, brim[j]!, top[j]!, top[i]!)
    m.tri(c[2]!, top[i]!, top[j]!, [x - 0.18 * r, y + 1.51 * r, z + 0.12 * r])
  }
  if (r > 4)
    for (let i = 0; i < 3; i++) {
      const angle = (i * tau) / 3 + z,
        s = sin(angle),
        t = cos(angle)
      const a = x + 0.79 * r * s,
        b = z + 0.79 * r * t
      const h = y + r * (1 + 0.2 * sin(angle * 5))
      const off = (side: number): V => [a + 0.44 * r * t * side, h, b - 0.44 * r * s * side]
      const tip: V = [a + 0.36 * r * s, h - 0.16 * r, b + 0.36 * r * t]
      m.tri(c[2]!, off(-1), tip, [a - 0.24 * r * s, h + 0.32 * r, b - 0.24 * r * t])
      m.tri(c[2]!, off(1), tip, [a - 0.24 * r * s, h + 0.32 * r, b - 0.24 * r * t])
      m.tri(c[1]!, off(-1), tip, [a, h - 0.56 * r, b])
      m.tri(c[1]!, off(1), tip, [a, h - 0.56 * r, b])
    }
  if (colour > 2)
    for (let i = 0; i < 6; i++) {
      const a = x + 0.53 * r * sin(i + z),
        b = z + 0.53 * r * cos(i + z)
      const h = y + r * (1.41 + 0.049 * sin(i))
      m.quad(
        i % 2 ? '#ffe365' : '#ffd69f',
        [a - 0.16 * r, h, b],
        [a, h, b + 0.16 * r],
        [a + 0.16 * r, h, b],
        [a, h, b - 0.16 * r],
      )
    }
}

function palm(m: Cut, x: number, z: number, h: number, y: number) {
  const lean = 1.7 * sin(x)
  m.disc(palmShade, x + lean + 1.6, y + 0.04, z - 3.2, 3, 2.6, 7, 0.23)
  m.lathe(
    '#965837',
    [
      [y, 0.45, 0.4, x, z],
      [y + h, 0.25, 0.22, x + lean, z + 0.59],
    ],
    5,
    false,
  )
  for (let i = 0; i < 9; i++) {
    m.at(
      [x + lean, y + h, z + 0.59],
      i * 2.4 + z,
      () => {
        const v: V = [0, 0, 0],
          l: V = [-0.99, 0.75, 2.18],
          u: V = [0, 1.52, 2.63]
        const b: V = [0.85, 0.66, 2.49],
          tip: V = [0.33, -1.27, 4.48]
        m.tri('#b7db32', v, l, u)
        m.tri('#70be30', v, u, b)
        m.tri('#309946', l, tip, u)
        m.tri('#097652', u, tip, b)
      },
      i < 6 ? 1 : 0.77,
      0,
      i < 6 ? 0.08 : -0.55,
    )
  }
}

// The cross sections match ground.drive's 16 m chords. Carry the road
// over the reef on a pale causeway with paired abutments.
function causeway(m: Cut, gate: number, depth: number) {
  for (let run = 0; run < 4; run++) {
    const edge = (z: number, x: number, h: number): V => {
      const t = tau * min(1, max(0, (z + 96) / 192))
      return [gate + 9 * (1 - cos(t)) + x, h, depth + 168 + run * 240 + z - (18 * PI * sin(t) * x) / 192]
    }
    for (let z = -120; z < 120; z += 16) {
      const span = (a: number, b: number, h: number, k: number, c: string) =>
        m.quad(c, edge(z, a, h), edge(z, b, k), edge(z + 16, b, k), edge(z + 16, a, h))
      span(-7.4, 7.4, 0.96, 0.96, '#fce1ab')
      for (const s of [-1, 1]) {
        span(7.4 * s, 8.6 * s, 0.96, 0.16, '#a5654e')
        span(8.6 * s, 11 * s, 0.16, 0.15, '#087f9d')
        if ((!run && z < -72) || (z + 120) % 32 !== 0) continue
        const [x, , u] = edge(z, 7.9 * s, 0)
        m.box('#f8c876', x, 1.02, u, 1.5, 2, 1.72)
        m.box('#fff4cb', x, 2.11, u, 1.83, 0.31, 1.99)
      }
    }
  }
}

export default define('ground.coast', (press, variant) => {
  const m = new Cut(press),
    { w, d, x: gate } = survey(variant)
  const r = random(32454)
  m.surface = tile.lagoon
  // Never shade the sea under the meadow. Overlap the survey a metre
  // for the oblique view and keep the sea at least a metre below grade.
  for (const sign of [-1, 1]) {
    flat(m, deep, 0, 0, (sign * (2047 + d)) / 2, 4096, 2049 - d)
    flat(m, deep, (sign * (2047 + w)) / 2, 0, 0, 2049 - w, 2 * d - 2)
  }
  m.surface = tile.enamel
  const rays: Ray[] = []
  // Run round all four sides. At each corner open a fan instead of
  // stretching one section diagonally across the two beaches.
  for (let j = 0; j < 4; j++) {
    const a = (j * PI) / 2
    const dx = sin(a),
      dz = -cos(a),
      l = j % 2 ? d : w
    const x = dx * w + l * cos(a),
      z = dz * d + l * sin(a)
    const n = Math.ceil(l / 3)
    for (let i = 0; i < n; i++) {
      const t = (i / n - 1) * 2 * l
      rays.push({ x: x + t * cos(a), z: z + t * sin(a), dx, dz })
    }
    for (let i = 0; i < 16; i++) {
      const b = a + (i * PI) / 32
      rays.push({ x, z, dx: sin(b), dz: -cos(b) })
    }
  }

  // A promontory at the entrance anchors the bus loop. Leave the first
  // two road columns and a margin beside the hedge clear of trunks.
  shore(m, rays, (p, i) => {
    const a = (tau * i) / rays.length
    const neck = gate === null || p.dz < 0.7 ? 0 : max(0, min(1, (54 - abs(p.x - gate)) / 33))
    const swell = sin(7 * a) + 0.69 * sin(13 * a + 2) + 0.43 * sin(25 * a) + 0.19 * cos(46 * a)
    const bay = gate === null || p.dz < 0.7 ? 0 : max(0, 1 - abs(p.x - gate - 39) / 42)
    const trees = max(20, 38 + 13 * swell + 1.9 * sin(78 * a) - 33 * bay, 20 + neck * 58)
    const sand = trees + 12 + 4 * sin(17 * a + 3) + 2 * sin(66 * a)
    const lip = sand + 2.2 + 1.25 * sin(39 * a)
    const blue = lip + 23 + 11 * sin(9 * a) + 6 * cos(31 * a)
    const point = (distance: number) => {
      const [x, , z] = along(p, distance, 0)
      return { x, z, clear: gate === null || z < d || abs(x - gate) > 26 }
    }
    const mass = cos(19 * a) + 0.58 * sin(38 * a)
    const blossom = sin(11 * a) > 0.15 ? 4 : 3
    if (mass > -0.74) {
      for (let j = 0; j < (mass > 0.2 ? 3 : 1); j++) {
        const q = point(14 + r() * (trees - 13))
        if (q.clear) canopy(m, q.x, q.z, 2.7 + 4.6 * r(), 0.83, r() < 0.16 ? blossom : (i + j) % 3)
      }
    }
    if (mass < -0.65 && i % 2) {
      const q = point(sand - r() * 10)
      if (q.clear) stone(m, q.x, q.z, 3 + 8 * r(), 0.8)
    }
    if (r() < 0.2) {
      const q = point(trees + 3 * r())
      if (q.clear) palm(m, q.x, q.z, 6.8 + r() * 4, 0.82)
    }
    return [
      [0, 0.82, '#4aa85d'],
      [trees - 3, 0.82, '#89cc4c'],
      [trees, 0.82, '#b8da53'],
      [trees + 1.6, 0.82, '#eeb565'],
      [sand - 1.6, 0.79, beach],
      [sand, 0.79, '#ffd481'],
      [sand + 0.73, 0.79, foam],
      [lip, 0.79, foam],
      [lip + 1.13, 0.75, tide],
      [blue, 0.64, '#26ccc6'],
      [blue + 30 + 16 * cos(12 * a), 0.43, deep],
    ]
  })
  if (gate !== null) {
    causeway(m, gate, d)
    // Near the loop, dwarf flame trees over a loose bed of sun daisies.
    for (const s of [-1, 1]) {
      for (const [x, z, size, colour] of [
        [24, 13, 3, 2],
        [29, 14, 4, 0],
        [24, 17, 2.6, 3],
        [30, 20, 3, 1],
        [20, 35, 2.6, 1],
        [22, 39, 2.5, 2],
        [20, 42, 1.8, 3],
        [12, 53, 1.8, 1],
      ] as const) {
        canopy(m, gate + x * s, d + z, size, 0.83, colour)
      }
      palm(m, gate + 26 * s, d + 20, 10, 0.82)
      for (let k = 0; k < 48; k++) {
        const x = gate + s * (18 + 4 * r() + 2 * sin(k * 0.13)),
          z = d + 12 + k * 0.22 + 2 * r()
        m.disc('#4f9b46', x, 0.87, z, 0.81, 0.63, 5)
        m.disc(k % 3 ? '#fff48d' : '#ff843f', x, 0.99 + 0.33 * r(), z, 0.47, 0.44, 5)
      }
    }
  }
  // Rocky keys beyond the surf. Leave a navigable channel between
  // neighbouring shelves and a clear course for the south drive.
  for (const [j, alongSide, out, size] of [
    [0, -0.72, 159, 29],
    [0, -0.49, 192, 12],
    [0, 0.51, 228, 42],
    [0, 0.84, 142, 15],
    [1, -0.55, 158, 22],
    [1, 0.21, 192, 39],
    [1, 0.76, 243, 19],
    [1, 0.9, 330, 30],
    [2, -0.66, 154, 27],
    [2, 0.37, 198, 42],
    [2, 0.65, 168, 14],
    [2, 0.92, 324, 26],
    [3, 0.47, 161, 32],
    [3, 0.16, 225, 16],
    [3, -0.68, 208, 44],
    [3, -0.85, 332, 16],
  ] as const) {
    const x = j % 2 ? (j === 1 ? 1 : -1) * (w + out) : w * alongSide
    const z = j % 2 ? d * alongSide : (j ? 1 : -1) * (d + out)
    if (j === 2 && gate !== null && abs(x - gate) < size * 1.6 + 34) continue
    const rays = Array.from({ length: 29 }, (_, k) => {
      const a = (k * tau) / 29
      const f = 0.96 + 0.21 * sin(3 * a + j) + 0.11 * cos(5 * a - x)
      return { x, z, dx: f * sin(a), dz: 0.79 * f * cos(a) }
    })
    shore(m, rays, (_, i) => [
      [0, 0.56, '#95ce50'],
      [size * 0.71, 0.56, '#ffcb79'],
      [size, 0.54, beach],
      [size + 1, 0.54, foam],
      [size + 3 + r(), 0.54, foam],
      [size + 6, 0.43, tide],
      [size + 15 + 3 * sin(i), 0.33, '#26ccc6'],
      [size + 33, 0.19, deep],
    ])
    // Split spires on the large keys, a few palms on the low sandbars.
    const peak = size > 23 && !(j === 2 && alongSide < 0)
    const peaks = size > 40 ? [-1, 1] : [0]
    if (peak)
      for (const s of peaks) {
        const h = size * (s === 1 ? 0.25 : 0.365 + 0.117 * cos(size))
        const a = x + s * size * 0.21,
          b = z - size * 0.09,
          u = size * (s ? 0.41 : 0.55)
        m.lathe(
          (i, j) => ['#955654', i % 2 ? '#df9562' : '#ecac6a', '#ffca7b', '#7abd39'][j]!,
          [
            [0.45, u, 0.91 * u, a, b],
            [0.23 * h, u * 0.98, u * 0.86, a, b],
            [0.81 * h, u * 0.71, u * 0.68, a - u * 0.16, b],
            [0.87 * h, u * 0.73, u * 0.65, a - u * 0.16, b],
            [h, u * 0.58, u * 0.54, a - u * 0.21, b],
          ],
          7,
        )
        if (s < 0 || j === 3) canopy(m, a - u * 0.23, b, u * 0.52, h - 0.43, j % 3)
        else palm(m, a - u * 0.24, b, 8, h)
      }
    if (!peak && size > 20) {
      for (let k = 0; k < 6; k++)
        canopy(m, x + 0.37 * size * sin(k), z + 0.29 * size * cos(k), size * (0.24 + 0.08 * cos(k)), 0.56, k % 4)
    }
    for (let k = 0; k < (peak ? 14 : 6); k++) {
      const ray = rays[(k * 13) % 29]!
      const [u, , v] = along(ray, size * (0.53 + r() * 0.38), 0)
      if (k % 4 === 0) stone(m, u, v, size * (0.12 + r() * 0.14), 0.58)
      else if (k % 4 === 1) palm(m, u, v, 8 + r() * 4, 0.56)
      else canopy(m, u, v, 3 + 4 * r(), 0.56, k === 2 ? 3 : k % 3)
    }
  }
  return instance(m.finish(false))
})
