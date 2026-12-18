import { Cut, arc, define, flat, instance, paper, random, tile, type V } from '../kit.ts'
import { exhibition, type Resident } from '../exhibits.ts'
import { crag, feeder, habitats, ribs, rosette, snag, tree } from '../habitat.ts'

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
          ? [[29, 26, 15, 13, -2, 4]]
          : b
            ? [[58, 32, 22, 9, 4, -3]]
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
          ? [[46, 27, 37, 9, 8, 3], [79, 18, 11, 9, -1, 1]]
          : b
            ? [[55, 26, 36, 15, 3, -1]]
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
          ? [[30, 20, 19, 8, 2, 3], [67, 34, 21, 9, -4, -1]]
          : b
            ? [[47, 27, 30, 7, 8, -3]]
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
          ? [[68, 29, 20, 12, 4, -3]]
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

export default define('ground.exhibit', (press, variant) => {
  const { species, side, layout, id, reserved } = exhibition(variant)
  const m = new Cut(press),
    p = habitats[species],
    plan = site(species, layout)
  const r = random(Math.imul((variant & 65535) + 37, 0x85ebca6b))
  const span = 24 * side,
    unit = span / 100,
    size = Math.min(1, side / 3)
  const apex = species === 'tyrannosaurus',
    runner = species === 'gallimimus'
  const marsh = species === 'diplodocus' || species === 'dilophosaurus'
  const hunter = apex || species === 'velociraptor' || species === 'dilophosaurus' || species === 'compy'
  const mesa = species === 'velociraptor' && layout === 1
  // Reverse the bank on alternate repeats. The north/south clearance is
  // unchanged. The complete seed, not just the layout, drives the details.
  const mirror = Math.floor(id / 3) % 2 === 0 ? -1 : 1
  const shadows: [V, number, number][] = []
  const pos = (x: number, z: number, y = 0): V => [(x - 50) * unit, y, (z - 50) * unit]
  const blocked = (x: number, z: number) =>
    reserved(Math.floor(((mirror > 0 ? x : 100 - x) * side) / 100), Math.floor((z * side) / 100))
  const low = (x: number, z: number, y: number, draw: () => void, angle = 0, scale: number | V = 1) => {
    if (m.surface === tile.paddock || !blocked(x, z)) m.at(pos(x, z, y), angle, draw, scale)
  }
  const cast = (x: number, z: number, y: number, w: number, d: number) => {
    if (!blocked(x, z)) shadows.push([pos(x, z, y), w, d])
  }

  function patch(x: number, z: number, w: number, d: number, y: number, color: string, angle = 0) {
    low(x, z, y, () => m.disc(color, 0, 0, 0, w * unit, d * unit, 15, 0.14), angle)
  }
  // Tapered, worn runs. The two edges share the same centre line and joints.
  function track(points: Point[], width: number, color: string, y: number) {
    // Round the individual changes of direction, then vary both lips.
    for (let pass = 0; pass < 2; pass++) {
      const curve: Point[] = [points[0]!]
      for (let j = 1; j < points.length; j++) {
        const [ax, az] = points[j - 1]!,
          [bx, bz] = points[j]!
        for (const t of [0.26, 0.74]) curve.push([ax + t * (bx - ax), az + t * (bz - az)])
      }
      curve.push(points.at(-1)!)
      points = curve
    }
    let prev: [V, V] | undefined
    points.forEach(([x, z], i) => {
      const a = points[Math.max(i - 1, 0)]!,
        b = points[Math.min(i + 1, points.length - 1)]!
      const dx = b[0] - a[0],
        dz = b[1] - a[1]
      const t = Math.sin((Math.PI * i) / (points.length - 1))
      const w =
        (width * (0.17 + Math.sqrt(t) * (0.72 + 0.23 * Math.sin(i * 0.53 + id) + 0.21 * r()))) / Math.hypot(dx, dz)
      const next: [V, V] = [pos(x - dz * w, z + dx * w, y), pos(x + dz * w, z - dx * w, y)]
      if (prev) m.quad(color, prev[0], prev[1], next[1], next[0])
      prev = next
    })
  }
  function ground() {
    m.surface = tile.paddock
    flat(m, p.floor, 0, 0, 0, span, span)
    for (let i = 0; i < side * side + 6; i++) {
      patch(14 + r() * 72, 14 + r() * 72, 4 + 8 * r(), 3 + 5 * r(), 0.003, p.bed, r() * 3)
    }
    const [fx, fz] = plan.food
    // prettier-ignore
    const runs: Record<Resident, Point[]> = {
      gallimimus: [],
      stegosaurus: [[fx, fz], [28, 48], [42, 63], [60, 68], [67, 77], [51, 84], [28, 76], [17, 87]],
      diplodocus: [[fx, fz], [46, 53], [54, 68], [80, 69], [88, 86]],
      triceratops: [[fx, fz], [31, 59], [31, 72], [64, 79], [79, 75], [82, 53]],
      dilophosaurus: [[fx, fz], [48, 51], [28, 56], [19, 66], [31, 81], [48, 76], [71, 54], [81, 62], [77, 85]],
      velociraptor: mesa
        ? [[fx, fz], [37, 60], [66, 57], [81, 71], [62, 83]]
        : [[fx, fz], [50, 58], [33, 71], [22, 66], [23, 54], [39, 54], [64, 75], [87, 68]],
      tyrannosaurus: [[fx, fz], [67, 54], [62, 74], [38, 80], [18, 68], [16, 47]],
      compy: [[fx, fz], [44, 53], [37, 71], [24, 69], [19, 61], [24, 50], [49, 56], [65, 53], [75, 73], [50, 87]],
    }
    const run = runs[species]
    if (species === 'stegosaurus') {
      // Two feeding grounds joined by intermittent wear across the clearing.
      patch(56, 76, 16, 9, 0.008, p.trail, 0.4)
      patch(56, 76, 12, 6, 0.012, p.dust, 0.4)
    }
    if (runner) {
      const points: Point[] = Array.from({ length: 28 }, (_, i) => {
        const [s, c] = arc(i - 1, 24)
        return [50 + 37 * s + 4 * c, 53 + (layout === 1 ? 35 : 30) * c + 6 * Math.sin(i * 0.5)]
      })
      track(points, 5, p.trail, 0.007)
      track(points, 2.7, p.dust, 0.011)
      patch(47, 57, 16, 13, 0.012, p.bed)
      patch(61, 44, 10, 8, 0.012, p.trail)
    } else {
      const w = apex ? 8 : marsh ? 6 : species === 'compy' ? 2.4 : mesa ? 3.1 : 4.8
      track(run, w, p.trail, 0.007)
      track(run, w * 0.58, p.dust, 0.011)
      patch(fx, fz, 6, 4, 0.012, p.dust)
      for (let j = 1; j < run.length; j += 2) {
        const [a, b] = run[j]!
        patch(a, b, w * 1.36, w * 0.78, 0.008, p.trail, j)
        if (j % 4 === 3 && !mesa) {
          patch(a + 1, b + 2, w * 0.87, w * 0.55, 0.012, p.floor, j)
          patch(a - 3, b + 1, w * 0.73, w * 0.28, 0.012, p.floor, j)
        }
      }
      if (species === 'diplodocus') {
        patch(27, 74, 15, 10, 0.008, p.trail, -0.6)
        patch(25, 73, 11, 6, 0.012, p.dust, -0.6)
      }
      if (mesa) {
        patch(68, 26, 22, 14, 0.007, p.bed)
        patch(22, 67, 10, 16, 0.007, p.trail)
        patch(19, 66, 8, 12, 0.009, p.dust)
      }
    }
    if (species === 'triceratops' || apex) {
      const x = layout === 0 ? 34 : layout === 1 ? 39 : 68
      const z = apex ? 59 : 64
      patch(x, z, 22, 14, 0.013, p.trail)
      patch(x, z, 19, 11, 0.015, apex ? '#b99978' : '#c0885a')
      patch(x - 2, z, 14, 8, 0.017, apex ? '#a08b78' : '#af734c')
      for (let i = 0; i < 8; i++)
        patch(x + r() * 21 - 11, z + r() * 8 - 4, 1 + r() * 3, 0.39, 0.019, '#e4ba87', 0.12)
    }
    if (species === 'velociraptor' || species === 'compy') {
      // Parallel scrapes down the dunes and shallow scraped nests.
      for (let i = 0; i < (species === 'compy' ? 6 : 3); i++) {
        const x = 23 + (i % 3) * 25 + r() * 6,
          z = 56 + r() * 28
        patch(x, z, 7, 4.2, 0.013, p.dust)
        patch(x + 1, z, 5.4, 3, 0.015, p.trail)
        for (let j = 0; j < 3; j++) patch(x - 2 + j, z, 1.9, 0.19, 0.017, p.bed, -0.94)
      }
    }
    m.surface = tile.enamel
  }
  function water([cx, cz, w, d, bend, slope]: Pool) {
    const count = w > 20 ? 40 : 28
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
        if (m.night) m.surface = j >= 3 ? tile.pond : tile.enamel
        m.quad(
          color,
          shore(i, outer),
          shore(i + 1, outer),
          shore(i + 1, inner),
          shore(i, inner),
        )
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
    for (let i = 0; i < w * d * 0.1 + 3; i++) {
      const [x, y, z] = point((r() - 0.5) * 1.23, (r() - 0.5) * 0.68, 0.025)
      m.at([x, y, z], mirror * 0.78, () =>
        flat(m, i % 4 ? '#72e3e2' : paper, 0, 0, 0, 0.53 + 1.87 * r(), 0.09 + 0.13 * r()),
      )
    }
    if (marsh)
      for (const s of [-0.55, 0.3, 0.48]) {
        const [x, y, z] = point(s, 0.37, 0.029)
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
  function outcrop(x: number, z: number, height: number) {
    const scale = size * height
    low(
      x,
      z,
      0,
      () => {
        crag(m, p, 3.7, 3.15, 1)
        m.at([2.8, 0, 0.68], 0.85, () => crag(m, p, 2.03, 2.45, -1))
        m.at([-0.75, 0, 2.26], 0.31, () => crag(m, p, 0.93, 1.72, -1))
      },
      r() * 0.9,
      scale,
    )
    cast(x, z, scale * 1.54, scale * 4.1, scale * 2.96)
  }
  function stand(x: number, z: number) {
    const n = Math.max(2, side - 1)
    for (let j = 0; j < n; j++) {
      const [s, c] = arc(j + 0.24, n)
      const a = x + 3.4 * s,
        b = z + 3.4 * c
      const u = size * (j ? 0.53 + 0.37 * r() : 1.03)
      low(a, b, 0, () => tree(m, p, j + id), r() * 6, u)
      cast(a, b, 5 * u, 3.18 * u, 2.64 * u)
    }
  }
  function garden(x: number, z: number, u: number) {
    const scale = size * u
    low(
      x,
      z,
      0.028,
      () => {
        rosette(m, p, true)
        m.at([1.44, 0, 0.92], 1, () => rosette(m, p, false), 0.68)
        m.at([-0.78, 0, 1.25], 2, () => crag(m, p, 0.66, 0.93, 1))
      },
      r() * 6,
      scale,
    )
    cast(x, z, 0.54 * scale, 1.7 * scale, 1.3 * scale)
  }

  m.at(
    [0, 0, 0],
    0,
    () => {
      ground()
      for (const pool of plan.water) water(pool)
      m.surface = m.night ? tile.outcrop : tile.enamel
      const [x, z] = plan.stone
      outcrop(x, z, apex ? 2.12 : species === 'velociraptor' ? 1.62 : 1.2)
      if (apex || species === 'velociraptor' || species === 'stegosaurus') {
        if (mesa) {
          for (let j = 1; j <= 4; j++) outcrop(x - 4 * j, z + 4 * j, 1.39 - j * 0.18)
        } else {
          outcrop(x + 8, z + 4, 0.84)
          outcrop(x - 7, z + 6, 0.71)
        }
      }
      for (const [a, b] of plan.stands) {
        stand(a, b)
        garden(a - 3, b + 4, 1.21)
      }
      for (const [cx, cz, w, d, bend, slope] of plan.water) {
        for (const u of [-0.74, 0.41]) {
          const a = cx + u * w,
            b = cz + d * Math.sqrt(1 - u * u) + slope * u + bend * Math.sin(u * 3.1)
          outcrop(a, b, 0.28 + r() * 0.23)
          garden(a + 3, b + 1, 0.73)
        }
      }
      const [fx, fz] = plan.food
      low(fx, fz, 0, () => feeder(m, species), 0.35 - layout * 0.51, size)
      cast(fx, fz, 0.86 * size, 2.7 * size, 1.44 * size)
      if (hunter) {
        low(fx + 6, fz + 1, 0, () => ribs(m), 0.53, (apex ? 1.63 : 1) * size)
        low(x - 4, z + 9, 0, () => ribs(m), 2.4, 0.79 * size)
      }
      for (let i = 0; i < (apex || species === 'diplodocus' ? 4 : 2); i++) {
        const [a, b] = plan.stands[i % plan.stands.length]!
        const u = size * (0.64 + 0.39 * r())
        low(a + 6, b + 4 + i, 0, () => snag(m, i % 2 === 0), i + layout, u)
        cast(a + 6, b + 4 + i, 0.59 * u, u, u)
      }
      // Near the north boundary a second feeding or rubbing site survives
      // even the narrow night sight distance. Leave all gate axes clear.
      const east = Math.min(27, 19 / unit)
      const edge = mirror > 0 ? east : 100 - east
      const landmark = (draw: () => void, scale = 1) => {
        low(edge, 10, 0, draw, (hunter ? -0.01 : 0.48) * mirror, size * scale)
        cast(edge, 10, 1.1 * scale * size, 2.2 * scale * size, 1.09 * size)
      }
      if (runner) landmark(() => feeder(m, species))
      else if (species === 'triceratops') landmark(() => snag(m, false))
      else if (species === 'diplodocus') landmark(() => feeder(m, species), 0.85)
      else if (species === 'stegosaurus') {
        landmark(() => tree(m, p, 1), 0.68)
        garden(edge + 3, 12, 1.14)
      } else if (species === 'dilophosaurus') {
        landmark(() => tree(m, p, 2), 0.7)
        garden(edge + 3, 13, 1.4)
      } else if (species === 'compy') {
        garden(edge - 2, 11, 1.22)
        landmark(() => ribs(m), 0.7)
      } else {
        landmark(() => ribs(m), apex ? 1.7 : 1.13)
        if (apex) outcrop(edge + 3, 14, 0.92)
      }
      // Short clumps and grazed swaths follow the edges at cell spacing.
      // Below the treeline only flat leaf litter crosses the figure of eight.
      for (let i = 0; i < side; i++) {
        const a = (100 * (i + 0.45 + r() * 0.1)) / side
        garden(a + 2, 9 + r() * 3, 0.96)
        garden(8 + r() * 2, a, 1.09)
        garden(90 + r() * 2, a, 0.87)
        garden(a, 92, 0.61)
        if (i % 2 === 0) outcrop(a - 3, 13, 0.44)
        garden(a + 4, 92, 0.47)
        if (i % 2) outcrop(a - 4, 91, 0.31)
        for (let j = 0; j < side; j++) {
          const u = (100 * (i + 0.24 + r() * 0.48)) / side,
            v = (100 * (j + 0.24 + r() * 0.48)) / side
          if (v < 50) continue
          // Grass blades, fruit and fallen flowers on the packed ground.
          const bloom = j % 2 === i % 2
          for (let k = 0; k < 8; k++) {
            const sx = u + r() * 6 - 3,
              sz = v + r() * 5 - 2
            low(
              sx,
              sz,
              0.03,
              () => {
                for (const s of [-1, 1]) {
                  m.tri(
                    s > 0 ? p.leaves[1]! : p.leaves[2]!,
                    [-0.21, 0, 0.14],
                    [0.28, 0, -0.1],
                    [s * 0.68, 0.24, 0.56],
                  )
                }
                if (bloom && k % 2) m.disc(p.flower, 0, 0.15, 0, 0.32, 0.28, 5)
              },
              r() * 6,
              size,
            )
          }
        }
      }
    },
    [mirror / side, 1 / side, 1 / side],
  )
  m.shadowShape((a) =>
    a.at(
      [0, 0, 0],
      0,
      () => {
        for (const [[x, y, z], w, d] of shadows) a.disc(paper, x, y, z, w, d, 7)
      },
      [mirror / side, 1 / side, 1 / side],
    ),
  )
  return instance(m.finish())
})
