import { Cut, arc, define, flat, instance, paper, random, tile, type V } from '../kit.ts'
import { exhibition, type Resident } from '../exhibits.ts'
import { PEN_LOOKS } from '../pen-look.ts'
import { bone, carnivore, crag, feeder, habitats, rosette, snag, tree } from '../habitat.ts'

// x, z, radii, bend and slope, in hundredths of the enclosure. Water stays
// north of halfway. The three cuts change tributaries, islands and shorelines.
type Pool = [number, number, number, number, number, number]
type Point = [number, number]
type Plan = { water: Pool[]; stands: Point[]; stone: Point; food: Point }
// prettier-ignore
function site(species: Resident, layout: number): Plan {
  const a = layout === 0,
    b = layout === 1
  switch (species) {
    case 'gallimimus':
      return {
        water: [],
        stands: a
          ? [[20, 23], [69, 16]]
          : b
            ? [[30, 24], [46, 17]]
            : [[75, 29], [58, 21]],
        stone: a ? [56, 36] : b ? [78, 23] : [26, 31],
        food: a ? [82, 44] : b ? [18, 40] : [45, 38],
      }
    case 'stegosaurus':
      return {
        water: a
          ? [[26, 27, 17, 16, -2, 4]]
          : b
            ? [[58, 30, 25, 13, 4, -3]]
            : [[32, 28, 20, 10, -4, 4], [64, 36, 9, 6, 1, 0]],
        stands: a
          ? [[56, 19], [69, 25], [82, 20]]
          : b
            ? [[20, 22], [30, 32], [78, 15]]
            : [[48, 16], [75, 24], [85, 31]],
        stone: a ? [48, 41] : b ? [36, 15] : [19, 41],
        food: a ? [77, 42] : b ? [18, 45] : [80, 44],
      }
    case 'triceratops':
      return {
        water: a ? [[74, 22, 13, 10, 0, -3]] : b ? [] : [[25, 21, 12, 9, 1, 2]],
        stands: a
          ? [[21, 22], [44, 18]]
          : b
            ? [[34, 33], [76, 23]]
            : [[48, 20], [62, 16]],
        stone: a ? [53, 36] : b ? [16, 20] : [79, 29],
        food: a ? [17, 38] : b ? [64, 44] : [43, 42],
      }
    case 'diplodocus':
      return {
        water: a
          ? [[44, 27, 35, 11, 8, 3], [81, 15, 10, 8, -1, 1]]
          : b
            ? [[52, 25, 40, 17, 3, -1]]
            : [[27, 31, 18, 11, -5, 1], [69, 22, 24, 10, 2, 4]],
        stands: a
          ? [[22, 14], [54, 15], [79, 36]]
          : b
            ? [[14, 18], [39, 26], [76, 12]]
            : [[25, 15], [59, 40], [84, 39]],
        stone: a ? [64, 42] : b ? [46, 26] : [41, 20],
        food: a ? [28, 43] : b ? [20, 43] : [78, 45],
      }
    case 'dilophosaurus':
      return {
        water: a
          ? [[30, 20, 22, 11, 2, 3], [69, 33, 23, 11, -4, -1]]
          : b
            ? [[47, 25, 37, 10, 8, -3]]
            : [[23, 27, 11, 15, 2, 1], [48, 22, 12, 8, 1, -3], [69, 35, 12, 8, -1, 2]],
        stands: a
          ? [[24, 39], [54, 16], [82, 18]]
          : b
            ? [[16, 17], [40, 39], [82, 28]]
            : [[38, 36], [66, 15], [85, 21]],
        stone: a ? [41, 34] : b ? [62, 17] : [14, 16],
        food: a ? [70, 16] : b ? [20, 44] : [52, 43],
      }
    case 'velociraptor':
      return {
        water: a
          ? [[73, 25, 18, 15, 4, -3]]
          : b
            ? []
            : [[30, 24, 21, 7, 5, -2], [59, 35, 9, 6, 1, 0]],
        stands: a
          ? [[57, 17], [80, 39]]
          : b
            ? [[28, 23], [45, 31], [53, 17]]
            : [[28, 33], [71, 16]],
        stone: a ? [28, 26] : b ? [77, 24] : [51, 18],
        food: a ? [48, 42] : b ? [22, 42] : [82, 36],
      }
    case 'tyrannosaurus':
      return {
        water: a ? [[26, 29, 15, 9, -2, 5]] : b ? [[48, 22, 34, 8, 4, 4]] : [[74, 32, 17, 12, -3, -1]],
        stands: a
          ? [[18, 16], [77, 24]]
          : b
            ? [[16, 31], [81, 16], [62, 40]]
            : [[34, 14], [46, 32]],
        stone: a ? [58, 27] : b ? [34, 34] : [20, 28],
        food: a ? [28, 45] : b ? [76, 44] : [61, 42],
      }
    case 'compy':
      return {
        water: a
          ? [[18, 36, 9, 6, 0, -1], [36, 25, 9, 8, 1, 0], [53, 17, 6, 6, 0, 0]]
          : b
            ? [[56, 28, 10, 11, 1, 0], [73, 19, 6, 5, 1, 0]]
            : [[50, 29, 12, 9, 1, 0]],
        stands: a
          ? [[18, 17], [65, 26], [79, 32]]
          : b
            ? [[30, 19], [38, 34], [82, 36]]
            : [[16, 30], [33, 16], [76, 22]],
        stone: a ? [82, 16] : b ? [18, 29] : [67, 36],
        food: a ? [54, 41] : b ? [66, 43] : [29, 41],
      }
  }
}

/** Which of its cuts a pen's habitat is, and whether it is laid the other way round (the seed's own rule below). */
const mirrored = (id: number): -1 | 1 => (Math.floor(id / 3) % 2 === 0 ? -1 : 1)

/** Where an animal finds what its pen has, as shares of the pen's side from its west and north fences: its pool's south bank (null: none), its rack, and the shade of its trees. */
export function habitatPlaces(species: Resident, pen: number): { readonly water: { x: number; z: number } | null; readonly food: { x: number; z: number }; readonly shade: { x: number; z: number } } {
  const id = Math.abs(pen) % 252, plan = site(species, id % 3), side = mirrored(id)
  const at = (x: number, z: number) => ({ x: (side > 0 ? x : 100 - x) / 100, z: z / 100 })
  const pool = [...plan.water].sort((a, b) => b[1] + b[3] - a[1] - a[3])[0], tree = [...plan.stands].sort((a, b) => b[1] - a[1])[0]!
  return { water: pool ? at(pool[0], pool[1] + pool[3] * 1.1) : null, food: at(...plan.food), shade: at(...tree) }
}

export default define('ground.exhibit', (press, variant) => {
  const { species, side, layout, id, reserved, ground: soil, plants } = exhibition(variant)
  const m = new Cut(press),
    p = { ...habitats[species], ...PEN_LOOKS.ground[soil], ...PEN_LOOKS.plants[plants] },
    plan = site(species, layout)
  const r = random(Math.imul((variant % 65536) + 37, 0x85ebca6b))
  const span = 24 * side,
    unit = span / 100,
    size = Math.min(1, side / 3)
  const apex = species === 'tyrannosaurus',
    runner = species === 'gallimimus'
  const marsh = species === 'diplodocus' || species === 'dilophosaurus'
  const hunter = carnivore(species)
  const mesa = species === 'velociraptor' && layout === 1
  // Reverse the bank on alternate repeats. The north/south clearance is
  // unchanged. The complete seed, not just the layout, drives the details.
  const mirror = mirrored(id)
  const shadows: [V, number, number][] = [], parts: number[] = []
  const pos = (x: number, z: number, y = 0): V => [(x - 50) * unit, y, (z - 50) * unit]
  const blocked = (x: number, z: number) =>
    reserved(Math.floor(((mirror > 0 ? x : 100 - x) * side) / 100), Math.floor((z * side) / 100))
  const low = (x: number, z: number, y: number, draw: () => void, angle = 0, scale: number | V = 1) => {
    if (m.surface !== tile.paddock && blocked(x, z)) return
    // Where each thing in it begins and ends: a ride that goes through takes out what is in its way (game/builder/rideRoom.ts).
    parts.push(m.vertexCount)
    m.at(pos(x, z, y), angle, draw, scale)
    parts.push(m.vertexCount)
  }
  const cast = (x: number, z: number, y: number, w: number, d: number) => {
    if (!blocked(x, z)) shadows.push([pos(x, z, y), w, d])
  }

  function patch(x: number, z: number, w: number, d: number, y: number, color: string, angle = 0) {
    low(x, z, y, () => m.disc(color, 0, 0, 0, w * unit, d * unit, 15, 0.14), angle)
  }
  // Invert the meander used by water(). Use a generous dilation at the
  // bank. In particular, check the entire length of each fallen tree.
  function wet(x: number, z: number, pad = 0) {
    return plan.water.some(([cx, cz, w, d, bend, slope]) => {
      const s = (x - cx) / w
      const t = Math.max(-1, Math.min(1, s))
      const offset = z - cz - slope * t - bend * Math.sin(t * 3.1)
      const grade = (Math.abs(slope) + Math.abs(bend) * 3.1) / w
      return ((x - cx) / (1.075 * w + pad)) ** 2 + (offset / (1.075 * d + pad * (1 + grade))) ** 2 < 1
    })
  }

  // Short impressions, interrupted when the soil turns grassy. No path
  // strip. A broad heel and three separated toes point along the stride.
  function tracks(x: number, z: number, n: number, stride: number, yaw: number) {
    m.surface = tile.paddock
    const print = apex ? '#a8492e' : species === 'triceratops' ? '#94462a' : p.bed
    for (let i = 0; i < n; i++) {
      const sx = x + i * stride * Math.sin(yaw) + (i % 2 ? 1 : -1) * stride * 0.21
      const sz = z + i * stride * Math.cos(yaw)
      if (wet(sx, sz, 3) || Math.min(sx, sz, 100 - sx, 100 - sz) < 5) continue
      low(
        sx,
        sz,
        0.019,
        () => {
          m.disc(print, 0, 0, 0, 0.85, 1, 6)
          for (const s of [-1, 0, 1]) {
            m.tri(
              print,
              [s * 0.62 - 0.42, 0, 0.29],
              [s * 0.62 + 0.42, 0, 0.29],
              [s * 1.46, 0, s ? 1.63 : 2.28],
            )
          }
        },
        yaw + (i % 2 ? 0.13 : -0.13),
        size * stride * 0.25,
      )
    }
  }

  // Keep the stencil above the turf. A clump gets one silhouette and
  // two or three cuts of light, leaving quiet patches between the flowers.
  function cover(x: number, z: number, radius: number, angle: number, bright: boolean) {
    const wind = runner || mesa
    const green = bright ? p.light : p.shade
    const shade = bright ? p.floor : p.bed
    const y = 0.026 + 0.008 * r()
    m.surface = tile.brush
    low(
      x,
      z,
      y,
      () => {
        const w = unit * radius
        const d = w * (wind ? 0.62 : 0.84)
        const at = (u: number, v: number, h = 0.01): V => [u * w, h, v * d]
        if (wind) {
          // Dry grass blows one way. Long scalloped lips catch the sun
          // in the dune cuts. Add shorter straws between the runners.
          for (let j = 0; j < 3; j++) {
            const z = (j - 1) * 0.55
            const a = at(-0.99 + 0.32 * r(), z, 0.008 * j)
            const b = at(0.98 - 0.29 * r(), z + 0.09, 0.008 * j)
            const c = at(0.05, z + 0.42, 0.008 * j)
            const e = at(-0.2, z - 0.45, 0.008 * j)
            m.tri(green, a, b, c)
            m.tri(j === 0 ? shade : green, a, b, e)
          }
          for (let j = 0; j < 5; j++) {
            const v = r() * 1.4 - 0.7,
              u = r() - 0.72
            m.tri(
              j % 2 ? p.dust : shade,
              at(u, v, 0.023),
              at(u + 0.06, v + 0.09, 0.024),
              at(u + 0.51, v + 0.1, 0.025),
            )
          }
        } else if (marsh || species === 'stegosaurus') {
          // Fans of paired fern fronds. The small gaps between the
          // leaflets let the meadow show through even on a dense bank.
          const n = species === 'diplodocus' ? 3 : 4
          for (const side of [-1, 1]) {
            for (let i = 0; i < n; i++) {
              const a = -0.92 + (1.24 * i) / n + side * 0.06
              const k = 0.49 + 0.43 * Math.sin(((i + 0.2) * Math.PI) / n)
              const v = side * k
              const tip = at(a + 0.59, v, 0.015)
              const root = at(a, 0, 0.004)
              const edge = at(a + 0.49, v * 0.42, 0.009)
              const mid = at(a + 0.09, v * 0.71, 0.01)
              m.tri(i === 0 ? shade : green, root, edge, tip)
              m.tri(green, root, tip, mid)
            }
          }
          m.tri(green, at(-0.96, -0.09, 0.021), at(-0.96, 0.1, 0.021), at(0.9, 0.04, 0.021))
          m.tri(shade, at(-0.76, -0.025, 0.022), at(-0.76, 0.057, 0.022), at(0.52, 0.04, 0.022))
        } else {
          // Broad grazing clover, in joined sprays of three.
          for (let i = 0; i < 3; i++) {
            const [s, c] = arc(i, 3)
            const u = s * 0.47,
              v = c * 0.45
            const col = i === 2 ? shade : green
            m.disc(col, w * u, 0.006 * i, d * v, w * 0.51, d * 0.54, 5, 0.12)
            m.tri(
              bright ? p.floor : p.light,
              at(u * 0.48, v * 0.48, 0.022),
              at(u * 0.69 - 0.1 * c, v * 0.69 + 0.1 * s, 0.022),
              at(s * 0.89, c * 0.89, 0.022),
            )
          }
        }
      },
      angle,
    )
  }

  // The shape of the opening in the planting is as characteristic as
  // the back bank. Values are signed distance in survey hundredths.
  function breakInGrass(x: number, z: number) {
    const a = (layout - 1) * 8
    switch (species) {
      case 'gallimimus':
        return Math.abs(Math.hypot(x - 50, (z - 52) * 1.09) - 34) - 5
      case 'stegosaurus':
        return Math.hypot(x - 48 - a, (z - 71) * 1.36) - 15
      case 'triceratops':
        return Math.hypot(x - 48 - a, (z - 62) * 1.48) - 19
      case 'diplodocus':
        return Math.abs(x - 24 - z * 0.41 - a) - 8
      case 'dilophosaurus':
        return Math.abs(x - 54 - a + 12 * Math.sin(z * 0.105)) - 6
      case 'velociraptor':
        return Math.abs(z - 56 - 0.32 * x - a) - 6
      case 'tyrannosaurus':
        return Math.abs(x - 82 + z * 0.51 - a) - 10
      case 'compy':
        return Math.min(...nests.map(([a, b]) => Math.hypot(a - x, b - z))) - 6
    }
  }
  const nests: Point[] = [
    [19, 74],
    [31, 59],
    [55, 82],
    [77, 61],
    [84, 75],
  ]
  function ground() {
    m.surface = tile.paddock
    flat(m, p.floor, 0, 0, 0, span, span)
    const [fx, fz] = plan.food
    patch(fx, fz, 7, 4, 0.007, p.dust)
    const a = (layout - 1) * 8
    if (species === 'triceratops') {
      // Stepped clay lips and pools of reflective slurry.
      patch(48 + a, 62, 23, 15, 0.006, p.trail, 0.24)
      patch(48 + a, 62, 19, 12, 0.009, '#cf723e', 0.24)
      for (const [dx, dz, k] of [
        [-6, 3, 9],
        [7, -4, 8],
        [4, 5, 4],
      ] as const) {
        patch(48 + a + dx, 62 + dz, k, k * 0.62, 0.012, '#994536')
        patch(48 + a + dx, 62 + dz, k * 0.87, k * 0.53, 0.015, '#b95b32')
        patch(47 + a + dx, 63 + dz, k * 0.43, 0.48, 0.018, '#f8b556')
      }
      tracks(19 + a, 74, 6, 7, 1.96)
    } else if (species === 'compy') {
      for (const [x, z] of nests) {
        patch(x, z, 7, 5, 0.006, p.bed)
        patch(x, z, 5.1, 3.4, 0.011, '#bd732c')
        patch(x, z, 4, 2.5, 0.014, '#794236')
        m.surface = tile.enamel
        low(
          x,
          z,
          0.045,
          () => {
            for (let i = 0; i < 12; i++) {
              const [s, c] = arc(i, 12)
              m.tri(
                i % 3 ? p.dust : '#eb9c27',
                [s * 2.4, 0.03, c * 1.7],
                [s * 3.8 + c, 0.07, c * 2.3 - s],
                [s * 3 - c, 0.09, c * 2 + s],
              )
            }
            for (let i = 0; i < 3; i++) {
              const [s, c] = arc(i, 3)
              m.lathe(
                (j) => (j % 3 ? paper : '#ffcc81'),
                [
                  [0, 0.55, 0.48, s, c],
                  [0.15, 0.65, 0.59, s, c],
                  [0.23, 0.37, 0.3, s, c],
                ],
                6,
              )
            }
          },
          r() * 5,
          size,
        )
        m.surface = tile.paddock
      }
    } else if (runner) {
      for (let i = 0; i < 13; i++) {
        const [s, c] = arc(i + 0.1 * layout, 13)
        patch(
          50 + 34 * s,
          52 + 31 * c,
          8 + r() * 4,
          4 + r() * 3,
          0.008,
          i % 3 ? p.trail : p.dust,
          (i * Math.PI * 2) / 13,
        )
      }
      tracks(31, 84, 9, 4.7, 1.57)
    } else if (apex) {
      for (let i = 0; i < 6; i++)
        patch(58 + a - 3 * i, 51 + i * 7, 9 + (i % 2) * 4, 8, 0.01, i % 3 ? p.trail : p.dust, 0.34)
      tracks(62 + a, 48, 6, 8, -0.51)
    } else if (species === 'velociraptor') {
      // Lee faces downwind of the sandstone. Run the strata through the
      // whole dry cut, leave the wet oasis broad and open.
      for (let i = 0; i < (mesa ? 11 : 6); i++) {
        const x = 16 + (i % 4) * 22,
          z = 51 + Math.floor(i / 4) * 13 + 5 * r()
        patch(x, z, 12, 4, 0.007, p.bed, -0.42)
        patch(x + 1, z + 2, 13, 3.6, 0.01, p.trail, -0.42)
      }
      tracks(22, 53 + a, 10, 6, 1.22)
      tracks(30, 53 + a, 8, 6, 1.22)
    } else if (species === 'stegosaurus') {
      patch(48 + a, 71, 17, 10, 0.007, p.trail)
      patch(43 + a, 74, 10, 6, 0.01, p.dust)
      tracks(29 + a, 64, 7, 5, 1.21)
    } else if (marsh) {
      for (let i = 0; i < 5; i++) patch(44 + a + 4 * i, 50 + 8 * i, 8, 6, 0.005, p.trail, -0.51)
      tracks(54 + a, 53, 7, 5, 0.23)
    }

    // Stratify the planting by area, then grow neighbours together.
    // Small surveys have fewer, finer heads. Stop at survey scale five.
    const n = Math.min(15, 6 + 2 * side)
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const x = ((i + 0.18 + 0.64 * r()) * 100) / n,
          z = ((j + 0.18 + 0.64 * r()) * 100) / n
        const gap = breakInGrass(x, z)
        const radius =
          Math.min(x, 100 - x, z, 100 - z, (87 + 40 * r()) / n) *
          (gap < 0 ? 0.24 : marsh || species === 'stegosaurus' ? 0.85 : 0.72)
        if (wet(x, z, radius * 0.76) || Math.hypot(x - fx, z - fz) < 5) continue
        if (z < 47 && r() < 0.28) continue
        if (gap < 0 && (species === 'compy' || species === 'triceratops' || apex)) continue
        const angle = runner ? 0.32 : mesa ? -0.47 : Math.sin(x * 0.12 + z * 0.07) * 1.69
        cover(x, z, radius, angle + r() * 0.5, Math.cos(x * 0.16 - z * 0.08 + id) + Math.sin(z * 0.27) > 0)
      }
    m.surface = tile.enamel
  }
  function water([cx, cz, w, d, bend, slope]: Pool) {
    const count = w > 20 ? 32 : 24
    const point = (s: number, c: number, y: number) =>
      pos(cx + w * s, cz + d * c + slope * s + bend * Math.sin(s * 3.1), y)
    const shore = (i: number, k: number) => {
      const [s, c] = arc(i, count)
      const a =
        k * (1 + 0.036 * Math.cos((i * 6 * Math.PI) / count) + 0.034 * Math.sin((i * 12 * Math.PI) / count))
      return point(s * a, c * a, 0.022)
    }
    // Connect contours edge to edge, with no decals over the rim.
    const bands: [number, string][] = [
      [1, p.trail],
      [0.94, '#ffdd91'],
      [0.86, paper],
      [0.81, '#75e5d1'],
      [0.69, '#22c5c7'],
    ]
    for (let i = 0; i < count; i++) {
      for (let j = 0; j < bands.length; j++) {
        const [outer, color] = bands[j]!,
          inner = bands[j + 1]?.[0] ?? 0.48
        m.surface = m.night && j >= 3 ? tile.pond : tile.enamel
        m.quad(color, shore(i, outer), shore(i + 1, outer), shore(i + 1, inner), shore(i, inner))
      }
      // Follow the bend across the centre too, even on narrow channels.
      if (i < count / 4 || i >= (3 * count) / 4)
        m.quad(
          '#0babc2',
          shore(i, 0.48),
          shore(i + 1, 0.48),
          shore(count / 2 - i - 1, 0.48),
          shore(count / 2 - i, 0.48),
        )
    }
    m.surface = tile.enamel
    for (let i = 0; i < w * d * 0.06 + 3; i++) {
      const [x, y, z] = point((r() - 0.5) * 1.23, (r() - 0.5) * 0.68, 0.025)
      m.at([x, y, z], mirror * 0.78, () =>
        flat(m, i % 4 ? '#72e3e2' : paper, 0, 0, 0, 0.53 + 1.87 * r(), 0.09 + 0.13 * r()),
      )
    }
    if (marsh)
      for (const s of [-0.61, -0.48, 0.3, 0.45, 0.57]) {
        const [x, y, z] = point(s, 0.31 * Math.sin(s * 8), 0.029)
        m.disc('#388e65', x, y, z, 1.12 * size, 0.96 * size, 8)
        m.disc('#aace62', x + 0.23 * size, y + 0.003, z, 0.79 * size, 0.67 * size, 8)
        m.lathe(
          paper,
          [
            [y, 0.13 * size, 0.13 * size, x, z],
            [0.49 * size, 0.38 * size, 0.39 * size, x, z],
          ],
          5,
        )
      }
  }
  // Test a disc around raised pieces, including their crown at the fence.
  // The 56–88% roaming band always has low, walkable cover.
  function clear(x: number, z: number, radius: number) {
    const d = radius / unit
    if (x < d + 1 || z < d + 1 || x > 99 - d || z > 54 - d || blocked(x, z)) return false
    for (let i = 0; i < 8; i++) {
      const [s, c] = arc(i, 8)
      if (blocked(x + s * d, z + c * d)) return false
    }
    return true
  }
  function outcrop(x: number, z: number, h: number) {
    const scale = h * size
    if (!clear(x, z, 3.9 * scale) || wet(x, z, scale / unit)) return
    low(x, z, 0, () => crag(m, p, 4.5, 3.25, 1), r() * 3, [scale, scale, scale])
    cast(x, z, scale * 1.9, scale * 3.18, scale * 2.48)
  }
  function canopy(x: number, z: number, u: number) {
    const scale = size * u
    if (!clear(x, z, 5.91 * scale) || wet(x, z, scale / unit)) return
    low(x, z, 0, () => tree(m, p, Math.floor(r() * 50)), r() * 6, scale)
    cast(x, z, scale * 4.6, scale * 3.91, scale * 3.34)
  }
  function garden(x: number, z: number, u: number, bloom = true) {
    const scale = size * u
    if (!clear(x, z, 1.94 * scale) || wet(x, z)) return
    low(x, z, 0.028, () => rosette(m, p, bloom), r() * 6, [scale, scale * 0.91, scale])
    if (bloom) cast(x, z, 0.53 * scale, 1.65 * scale, 1.39 * scale)
  }
  function food(x: number, z: number) {
    const k = size * (apex ? 2 : species === 'compy' ? 1.12 : 1.45)
    if (!clear(x, z, 2.87 * k) || wet(x, z, (2.25 * k) / unit)) return false
    low(x, z, 0, () => feeder(m, species), mirror * 0.78, k)
    cast(x, z, 0.93 * k, 2.39 * k, 1.52 * k)
    return true
  }
  function log(x: number, z: number, yaw: number, fallen: boolean) {
    const k = size * 1.15
    for (let i = 0; i <= (fallen ? 6 : 0); i++) {
      const a = x + (i * k * Math.sin(yaw)) / unit,
        b = z + (i * k * Math.cos(yaw)) / unit
      if (!clear(a, b, 2.15 * k) || wet(a, b, (2.15 * k) / unit)) return
    }
    low(x, z, 0.025, () => snag(m, fallen), yaw, k)
    cast(x, z, k * 0.86, k, k)
  }
  function bank() {
    for (const pool of plan.water) {
      water(pool)
      const [cx, cz, w, d, bend, slope] = pool
      // Sedges follow the actual bank, on alternating sides of the inlet.
      for (let i = 0; i < Math.ceil(w * 0.49); i++) {
        const u = r() * 1.65 - 0.82
        const a = cx + w * u,
          b = cz + u * slope + bend * Math.sin(3.1 * u)
        const h = d * Math.sqrt(1 - u * u) * (i % 2 ? 1 : -1)
        const k = size * (0.8 + 0.6 * r())
        const z = b + 0.84 * h
        if (clear(a, z, 1.24 * k)) {
          m.surface = m.night ? tile.garden : tile.brush
          low(
            a,
            z,
            0.031,
            () => {
              for (let j = 0; j < 9; j++) {
                const [s, c] = arc(j, 9)
                m.tri(p.leaves[j % 3]!, [-0.28, 0, 0.17], [0.26, 0, -0.11], [s, 0.77 + 1.3 * r(), c])
              }
            },
            0.91,
            k,
          )
        }
        garden(a, b + h * 1.41, 1.32, i % 3 === 0)
      }
    }
    m.surface = m.night ? tile.outcrop : tile.enamel
    const [fx, fz] = plan.food
    if (!food(fx, fz)) {
      for (const x of [fx, 100 - fx, 40, 60, 20, 80]) if (food(x, 47)) break
    }
    const [x, z] = plan.stone
    if (apex || mesa) {
      // Tyrant tors climb toward the high point. The desert ridge breaks
      // into smaller tilted sandstone fins, right down to the floor.
      for (let j = -2; j <= 5; j++) {
        const u = j * 5,
          v = mesa ? j * 3.5 : Math.sin(j) * 5
        outcrop(x - u, z + v, (apex ? 2.2 : 1.72) - 0.22 * Math.abs(j))
        outcrop(x - u + 2, z + v + 5, 0.44 + 0.52 * r())
      }
    } else if (species === 'stegosaurus' || species === 'velociraptor') {
      outcrop(x, z, 1.28)
      outcrop(x - 4, z - 3, 0.91)
      outcrop(x + 4, z + 3, 0.63)
    }
    if (species === 'dilophosaurus') {
      for (let j = 0; j < 5; j++) canopy(14 + j * 17, 10 + 0.75 * (j % 3), 0.83)
    }
    const [first, second] = plan.stands
    for (const [a, b] of plan.stands) {
      canopy(a, b, runner ? 1.51 : 1.35)
      canopy(a - 6, b + 5, 0.8 + 0.35 * r())
      if (side >= 4 || marsh) canopy(a + 6, b - 6, 1.1)
      if (marsh) canopy(a - 6, b - 5, 0.95)
      garden(a - 3, b + 4, 1.38)
    }
    if (first && second) {
      if (species === 'triceratops') {
        for (let i = 0; i < 4; i++)
          log(first[0] + 5 * i, first[1] + 9 + 4 * Math.sin(i), i * 0.92, i === 3 || i === 1)
      } else if (!runner && species !== 'compy') {
        log(second[0] + 8, second[1] - 4, 0.52, true)
        log(first[0] - 9, first[1] + 3, 2.41, true)
      }
    }
    // One close landmark in the gate light, even with the resident gone.
    const east = Math.min(27, 19 / unit)
    const edge = mirror > 0 ? east : 100 - east
    if (hunter) {
      if (!wet(edge, 10, 2) && clear(edge, 10, 2 * size))
        low(edge, 10, 0.55 * size, () => m.at([0, 0, 0], -0.3, () => bone(m), 1.12 * size, -1.53))
    } else if (species === 'triceratops') log(edge, 10, 0.3, false)
    else if (species === 'stegosaurus') canopy(edge, 10, 0.82)
    else food(edge, 10)
    // Colour in groups in the gaps, never a row of identical specimens.
    for (let i = 0; i < Math.min(25, side * side) + 8; i++) {
      const a = 6 + 88 * r(),
        b = 6 + 42 * r()
      if (Math.hypot(a - fx, b - fz) < 7) continue
      garden(a, b, 0.85 + 0.54 * r())
      garden(a + 2.9, b - 2, 0.8, false)
      if (i % 4 === 0) outcrop(a - 2, b, 0.34)
    }
  }

  function flowers() {
    const [fx, fz] = plan.food
    m.surface = tile.brush
    for (let i = 0; i < Math.min(25, side * side) * 1.7 + 9; i++) {
      const a = 6 + 88 * r(),
        b = 48 + 46 * r()
      if (wet(a, b, 4) || breakInGrass(a, b) < 1 || Math.hypot(a - fx, b - fz) < 8) continue
      const bloom = i % 3 !== 0
      const k = size * (0.81 + 0.72 * r())
      low(
        a,
        b,
        0.045,
        () => {
          for (let j = 0; j < 6; j++) {
            const [s, c] = arc(j, 6)
            const radius = 1.2 + 1.28 * r()
            const l: V = [s * radius, 0.14 * r(), c * radius],
              base: V = [0, 0.08, 0]
            for (const f of [-1, 1])
              m.tri(p.leaves[f === 1 ? 1 : j % 3]!, base, l, [s + f * 0.52 * c, 0.17, c - f * 0.52 * s])
          }
          if (bloom)
            for (let k = 0; k < 3; k++) {
              const [s, c] = arc(k, 3)
              m.disc(k ? p.flower : p.dust, 0.81 * s, 0.22, 0.66 * c, 0.49, 0.42, 5)
            }
        },
        r() * 6,
        [k, size, k],
      )
    }
  }

  m.at(
    [0, 0, 0],
    0,
    () => {
      ground()
      bank()
      flowers()
    },
    [mirror / side, 1 / side, 1 / side],
  )
  m.shadowShape((a) =>
    a.at(
      [0, 0, 0],
      0,
      () => {
        for (const [[x, y, z], w, d] of shadows) a.disc(paper, x, y, z, w, d, w < 2.45 ? 4 : 6)
      },
      [mirror / side, 1 / side, 1 / side],
    ),
  )
  const mesh = m.finish()
  mesh.geometry.userData.parts = parts
  return instance(mesh)
})
