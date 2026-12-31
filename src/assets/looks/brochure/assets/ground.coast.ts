import { arc, Cut, define, flat, instance, PI, random, tau, tile, type V } from '../kit.ts'
import { broadleaf, shrub, spray } from '../foliage.ts'
import { landmark } from '../landmarks.ts'
import { landmarkPieces, rockContacts, survey } from '../land.ts'

const { sin, cos, abs, max, min } = Math
const deep = '#139ec5',
  tide = '#61e4d4',
  foam = '#fffde1',
  beach = '#ffe096'

type Ray = { x: number; z: number; dx: number; dz: number }
const along = (p: Ray, r: number, y: number): V => [p.x + r * p.dx, y, p.z + r * p.dz]

// Build a single opaque cut. All the bands in one cross section share
// vertices. The lagoon continues underneath the land, below the plan.
function shore(m: Cut, rays: Ray[], section: (p: Ray, i: number) => [number, number, string][], mainland = false) {
  const rings = rays.map((r, i) => section(r, i).map(([d, y, c]) => ({ v: along(r, d, y), c })))
  for (let i = 0; i < rings.length; i++) {
    const a = rings[i]!,
      b = rings[(i + 1) % rings.length]!
    for (let j = 1; j < a.length; j++) {
      m.surface = j >= a.length - 3 ? tile.lagoon : mainland && j <= 2 ? tile.shore : tile.enamel
      m.wash(
        (mainland && j >= 3 && j <= 5) || (!mainland && j === 2) ? a[j]!.c : a[j - 1]!.c,
        a[j]!.c,
        a[j - 1]!.v,
        b[j - 1]!.v,
        b[j]!.v,
        a[j]!.v,
      )
    }
  }
  m.surface = tile.enamel
}

// The lowest collar is submerged. The foam sits below the sand so only
// the shoulders in actual water gather breakers, even on a narrow spit.
function stone(m: Cut, x: number, z: number, r: number, y: number, wet = false) {
  const h = (0.63 + 0.22 * sin(x * 2)) * r
  const wide = cos(x * 3) < 0.1
  const a = (wide ? 1.12 : 0.89) * r,
    b = (wide ? 0.61 : 0.78) * r
  const surface = y - 0.21
  if (wet && !m.night) {
    m.disc(foam, x, surface - 0.024, z, a * 1.28, b * 1.28, 10, 0.15)
    m.disc('#158ca1', x, surface - 0.018, z, a * 1.12, b * 1.14, 8, 0.11)
    if (r > 4.3) {
      const s = x + 0.93 * a,
        t = z + 0.52 * b
      m.disc(foam, s, surface - 0.013, t, r * 0.51, r * 0.34, 7, 0.15)
      m.lathe(
        (_, j) => (j ? '#f7b760' : '#904138'),
        [
          [surface - 0.14, r * 0.33, r * 0.29, s, t],
          [surface + 0.16 * h, r * 0.31, r * 0.28, s, t],
          [surface + 0.43 * h, r * 0.17, r * 0.18, s, t],
        ],
        5,
      )
    }
  }
  const bottom = wet ? surface - 0.12 : y - 0.13
  m.lathe(
    (i, j) =>
      j === 0
        ? wet
          ? '#674352'
          : '#964e37'
        : j === 1
          ? i % 3
            ? '#c76839'
            : '#ec9952'
          : i % 3
            ? '#ffc869'
            : '#ffdf8a',
    [
      [bottom, a, b, x, z],
      [surface + 0.22 * h, a * 0.99, b * 0.97, x, z],
      [surface + 0.72 * h, a * 0.83, b * 0.76, x + 0.17 * r, z],
      [surface + h, a * 0.56, b * 0.52, x - 0.051 * r, z - 0.04 * r],
    ],
    6,
  )
}

function canopy(m: Cut, x: number, z: number, r: number, y: number, colour: number) {
  if (colour === 4 || r < 2.4) {
    shrub(m, x, y, z, Math.max(0.65, r), 0.88, colour === 4 ? '#ff7251' : '#ffd744')
    return
  }
  const species = colour === 3 ? 2 : colour === 1 ? 1 : 0
  m.surface = tile.shade
  if (!m.night) m.disc('#398d58', x + 0.34 * r, y + 0.029, z - 0.49 * r, r, 0.77 * r, 6, 0.08)
  m.surface = tile.enamel
  m.at([x, y, z], x * 0.8, () => broadleaf(m, species, true), [r / 3.39, r / 3.84, r / 3.39])
}

const palm = (m: Cut, x: number, z: number, h: number, y: number): void => m.grows(() => palmTree(m, x, z, h, y), [x, y, z])
function palmTree(m: Cut, x: number, z: number, h: number, y: number) {
  const lean = 1.7 * sin(x)
  m.surface = tile.shade
  if (!m.night) m.disc('#549458', x + lean + 1.6, y + 0.04, z - 3.2, 3, 2.6, 6, 0.14)
  m.surface = tile.enamel
  m.lathe(
    '#965837',
    [
      [y, 0.4, 0.39, x, z],
      [y + h, 0.21, 0.21, x + lean, z + 0.59],
    ],
    4,
    false,
  )
  for (let i = 0; i < 8; i++) {
    const [a, b] = arc(i + 0.24 * sin(z), 8)
    const tip: V = [x + lean + 4.6 * a, y + h - (i % 2 ? 2.42 : 0.78), z + 0.59 + 4.6 * b]
    const root: V = [x + lean, y + h, z + 0.59]
    const mid: V = [x + lean + 2.55 * a, y + h + 1.36, z + 0.59 + 2.55 * b]
    for (const s of [-1, 1])
      m.quad(s > 0 ? (i % 2 ? '#68be35' : '#a5d83b') : '#1da157', root, mid, tip, [
        mid[0] + 0.86 * b * s,
        mid[1] - 0.88,
        mid[2] - 0.86 * a * s,
      ])
  }
}

// On a coastal contact the eroded strata surface again between the
// last survey cell and the breakers. Local +Z runs out to sea.
function spur(m: Cut, x: number, z: number, yaw: number) {
  m.at([x, 0, z], yaw, () => {
    const beds: V[][] = []
    for (const [d, u, w, h] of [
      [0, 0, 4, 0.84],
      [5, -1, 6, 2.5],
      [12, -1, 9, 3.7],
      [17, 1, 8, 2.76],
      [25, 2.5, 7, 4.52],
      [31, 2, 7, 4.6],
      [39, 0, 8, 2.6],
      [44, -1, 6, 3.28],
      [51, -2, 5, 1.91],
      [58, 0, 2, 0.77],
    ] as const) {
      const row: V[] = []
      for (const side of [-1, 1]) {
        const b = u + w * side
        const v = d + side * 1.1 * sin(d)
        const y = h * (0.95 + 0.06 * side * cos(d))
        const face: V[] = [
          [b, 0.72, v],
          [b - 0.12 * w * side, y * 0.85, v],
          [b - 0.21 * w * side, y, v],
          [b - 0.42 * w * side, h, v],
        ]
        row.push(...(side < 0 ? face : face.reverse()))
      }
      beds.push(row)
    }
    for (let j = 1; j < beds.length; j++) {
      const a = beds[j - 1]!,
        b = beds[j]!
      for (let k = 0; k < 7; k++) {
        const layer = Math.min(k, 6 - k)
        m.surface = layer > 1 ? tile.slope : tile.enamel
        const bottom = layer === 0 ? '#a15d48' : '#ffdf90'
        const top = layer === 0 ? '#efaa65' : '#ffdf90'
        m.quad(layer === 0 && j % 2 ? bottom : top, a[k]!, b[k]!, b[k + 1]!, a[k + 1]!)
      }
    }
    m.surface = tile.enamel
    spray(m, 2, 4.1, 28, 2.5, 0.88)
    spray(m, -2, 2.44, 38, 3.1, 0.88)
    stone(m, 0, 57, 5.7, 1)
    stone(m, 1, 64, 4.1, 1)
    stone(m, -3, 77, 6.2, 1, true)
    stone(m, 1, 86, 4.3, 1, true)
  })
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
  const contacts = rockContacts(variant)
  const places = landmarkPieces(variant)
  const small = w + d < 380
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

  // Short shell bars on the long, windward beaches. The broad backs
  // follow the survey in proportion, while the crest stays 30 m wide.
  function shell(p: Ray) {
    const bank = (distance: number) => max(0, 1 - (distance / 15) ** 2) ** 2
    if (p.dz < -0.999)
      return small
        ? 7 * bank(p.x + 0.04 * w)
        : 8 * bank(p.x + 0.65 * w) + 7 * bank(p.x + 0.38 * w) + 8 * bank(p.x - 0.42 * w)
    if (p.dx > 0.999)
      return small
        ? 6 * bank(p.z - 0.32 * d)
        : 7 * bank(p.z + 0.34 * d) + 6 * bank(p.z - 0.42 * d) + 7 * bank(p.z - 0.79 * d)
    if (p.dz > 0.999) return small ? 9 * bank(p.x - 0.04 * w) : 8 * bank(p.x - 0.88 * w)
    return 0
  }

  // A promontory at the entrance anchors the bus loop. Leave the first
  // two road columns and a margin beside the hedge clear of trunks.
  shore(
    m,
    rays,
    (p, i) => {
      const a = (tau * i) / rays.length
      const rise = gate === null || p.dz < 0.7 ? 0 : max(0, min(1, (54 - abs(p.x - gate)) / 33))
      const across = gate === null || p.dz < 0.7 ? Infinity : p.x - gate
      const spit = max(0, 1 - abs(across - 42) / 15)
      const neck = rise * rise * (3 - 2 * rise)
      const rock = contacts.reduce((k, c) => max(k, 1 - Math.hypot(c.x - p.x, c.z - p.z) / 52), 0)
      const swell = small
        ? 0.87 * sin(4 * a) + 0.62 * cos(7 * a) + 0.28 * sin(16 * a + 0.62 * cos(13 * a))
        : sin(6 * a + 0.72 * cos(7 * a)) + 0.64 * sin(11 * a + 2) + 0.37 * sin(19 * a) + 0.19 * cos(39 * a)
      const bay = gate === null || p.dz < 0.7 ? 0 : max(0, 1 - abs(p.x - gate - 53) / 44)
      // Avoid a straight ledge even at the narrowest coves. The gate side
      // has to reach past the parking bays and the first bend in the drive.
      const trees = max(
        6 + 2 * sin(37 * a),
        34 + 28 * swell + (small ? 1 : 3) * sin(47 * a + 0.6 * cos(23 * a)) - 33 * bay,
        neck * (66 + 7 * cos(a * 23)) + 21 * spit,
        // Keep the last two groups of arrival trees on solid ground.
        86 - 1.6 * max(0, abs(across + 15) - 3),
        69 - 2.24 * max(0, abs(across - 14) - 3),
        rock * 85,
      )
      const beachWidth = small
        ? 13 + 6 * sin(8 * a + 3) + 4 * sin(17 * a) + 4.7 * cos(28 * a + 0.44 * sin(17 * a)) + 2.4 * sin(43 * a)
        : 13 + 8 * sin(13 * a + 3) + 5 * sin(23 * a) + 4.6 * sin(58 * a + 0.81 * sin(19 * a)) + 2.15 * sin(88 * a)
      const sand =
        trees +
        max(3.6, (beachWidth + shell(p)) * (1 - rock)) +
        (small ? 0 : 2.3 + 2.3 * cos(63 * a + 1.7 * sin(29 * a)))
      const lip = sand + 2.2 + 1.25 * sin(39 * a)
      const blue = lip + 23 + 11 * sin(9 * a) + 6 * cos(31 * a)
      const point = (distance: number) => {
        const [x, , z] = along(p, distance, 0)
        return {
          x,
          z,
          clear:
            (gate === null || z < d || abs(x - gate) > 26) &&
            places.every((l) => Math.hypot(l.x - x, l.z - z) > 31),
        }
      }
      const mass = cos(17 * a) + 0.58 * sin(37 * a) - 2 * rock
      const blossom = sin(11 * a) > 0.15 ? 4 : 3
      if (trees > 11 && mass > -0.36 && (i % 2 || mass > 1) && rock < 0.54) {
        for (let j = 0; j < (mass > 0.54 ? 2 : 1); j++) {
          // Leave room for the shadow of a full crown in the narrow inlet.
          const margin = abs(across - 45) < 12 ? 21 : 17
          const q = point(7 + r() * max(0, trees - margin))
          if (q.clear) {
            const size = 2.7 + 4.6 * r(),
              colour = r() < 0.16 ? blossom : (i + j) % 3
            if (abs(across - 42) > 8 || q.z < d + 23) canopy(m, q.x, q.z, min(size, trees * 0.31), 1, colour)
          }
        }
      }
      if (rock > 0.28) {
        const trail = 4 + trees * 0.36 * (1 + sin(i * 1.67))
        const q = point(trail)
        if (q.clear) {
          const size = 1.8 + r() * 4.5 + rock * 4.1
          if (i % 3 === 1) canopy(m, q.x, q.z, size * 0.64, 1, i % 2)
          else {
            stone(m, q.x, q.z, size, 1)
            spray(m, q.x + size * 0.38, 1, q.z + size * 0.59, size * 0.43, 0.9)
          }
        }
      }
      if ((mass < -0.65 || beachWidth < 6) && i % 2 && rock < 0.28) {
        const q = point(sand + 0.73 + r() * 3.2)
        if (q.clear) stone(m, q.x, q.z, 2.5 + 5.7 * r(), 1, true)
      }
      if (r() < 0.12 && rock < 0.45) {
        const q = point(max(4, trees - 6) + 2 * r())
        if (q.clear) palm(m, q.x, q.z, 6.8 + r() * 4, 1)
      }
      const land = m.night ? '#98bf66' : '#000000'
      return [
        [0, 1, land],
        [trees, 0.95, m.night ? land : '#390000'],
        [trees + 1.6, 0.82, '#eeb565'],
        [sand - 1.6, 0.79, beach],
        [sand, 0.79, '#f5be6a'],
        [lip, 0.79, foam],
        [lip + 1.13, 0.75, tide],
        [blue, 0.64, '#26ccc6'],
        [blue + 30 + 16 * cos(12 * a), 0.43, deep],
      ]
    },
    true,
  )
  for (const { x, z } of contacts) {
    if (gate !== null && z === d && abs(x - gate) < 36) continue
    if (places.some((l) => Math.hypot(l.x - x, l.z - z) < 51)) continue
    const yaw = abs(x) === w ? (Math.sign(x) * PI) / 2 : z < 0 ? PI : 0
    spur(m, x, z, yaw)
  }
  if (gate !== null) {
    // A tongue of stone and palms separates two small swimming beaches.
    if (gate + 48 <= w) {
      stone(m, gate + 42, d + 39, 6.1, 1, true)
      stone(m, gate + 39, d + 34, 3.6, 1, true)
      palm(m, gate + 42, d + 29, 9, 1)
      canopy(m, gate + 41, d + 31, 2.8, 1, 4)
    }
    // A sheltered pair just past the turning circle.
    if (gate - 55 >= -w) {
      canopy(m, gate - 47, d + 12, 6.4, 1, 0)
      canopy(m, gate - 41, d + 13, 4.5, 1, 1)
    }
    if (gate + 62 <= w) canopy(m, gate + 57, d + 9, 4.6, 1, 3)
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
        canopy(m, gate + x * s, d + z, size, 1, colour)
        if (z < 24) shrub(m, gate + (x + 1.3) * s, 1, d + z + 3.1, 2.83, 0.93, '#ff914a')
      }
      for (let j = 0; j < 8; j++) {
        const x = gate + s * (24 + j * 4),
          z = d + 5 + 2 * sin(j)
        canopy(m, x, z, 2.5 + 1.9 * cos(j * 2.2), 1, [0, 4, 1, 0, 3][j % 5]!)
      }
      palm(m, gate + 26 * s, d + 20, 10, 1)
      for (let k = 0; k < 28; k++) {
        const x = gate + s * (18 + 4 * r() + 2 * sin(k * 0.13)),
          z = d + 12 + k * 0.38 + 2 * r()
        m.disc('#4f9b46', x, 1.032, z, 0.81, 0.63, 5)
        m.disc(k % 3 ? '#fff48d' : '#ff843f', x, 1.11 + 0.33 * r(), z, 0.47, 0.44, 5)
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
    const rays = Array.from({ length: 13 }, (_, k) => {
      const a = (k * tau) / 13
      const f = 0.96 + 0.21 * sin(3 * a + j) + 0.11 * cos(5 * a - x)
      return { x, z, dx: f * sin(a), dz: 0.79 * f * cos(a) }
    })
    shore(m, rays, (_, i) => [
      [0, 0.56, beach],
      [size, 0.54, beach],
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
        if (s < 0 || j === 3) canopy(m, a - u * 0.23, b, min(u * 0.52, 6.3), h - 0.43, j % 3)
        else palm(m, a - u * 0.24, b, 8, h)
      }
    if (!peak && size > 20) {
      for (let k = 0; k < 6; k++)
        canopy(m, x + 0.37 * size * sin(k), z + 0.29 * size * cos(k), size * (0.24 + 0.08 * cos(k)), 0.56, k % 4)
    }
    for (let k = 0; k < (peak ? 3 : 2); k++) {
      const ray = rays[(k * 5) % 13]!
      const [u, , v] = along(ray, size * (0.53 + r() * 0.38), 0)
      if (k % 4 === 0) stone(m, u, v, size * (0.12 + r() * 0.14), 0.58)
      else if (k % 4 === 1) palm(m, u, v, 8 + r() * 4, 0.56)
      else canopy(m, u, v, 3 + 4 * r(), 0.56, k === 2 ? 3 : k % 3)
    }
  }
  for (const p of places) landmark(m, p)
  return instance(m.finish(false))
})
