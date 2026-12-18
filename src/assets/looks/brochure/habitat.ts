// Draw in local metres. The caller puts these on the rear bank, clear of
// the animal's floor. Only the flat, grazed plants repeat in the foreground.
import { arc, type Cut, gold, lemon, paper, sea, tile, type V } from './ink.ts'
import type { Resident } from './exhibits.ts'

type Cluster = 'fan' | 'pine' | 'fern' | 'thorn' | 'orchard'
type Palette = {
  floor: string
  bed: string
  trail: string
  dust: string
  rock: string[]
  leaves: string[]
  flower: string
  crown: Cluster
}
export const habitats: Record<Resident, Palette> = {
  gallimimus: {
    floor: '#dbcb73',
    bed: '#bcb95f',
    trail: '#edbc65',
    dust: '#ffe29a',
    rock: ['#a26247', '#d38452', '#ffc079'],
    leaves: ['#467b48', '#81a841', '#ced860'],
    flower: '#fff0c2',
    crown: 'thorn',
  },
  stegosaurus: {
    floor: '#91c776',
    bed: '#6eaf65',
    trail: '#c5cb77',
    dust: '#e8cf81',
    rock: ['#855e58', '#c07d61', '#efa879'],
    leaves: ['#216957', '#319366', '#73be56'],
    flower: '#ff793a',
    crown: 'pine',
  },
  triceratops: {
    floor: '#c2be70',
    bed: '#97ac5a',
    trail: '#e8ac69',
    dust: '#ffcf83',
    rock: ['#925441', '#c6744a', '#ffb673'],
    leaves: ['#275f51', '#458859', '#99be52'],
    flower: lemon,
    crown: 'thorn',
  },
  diplodocus: {
    floor: '#79c997',
    bed: '#56b786',
    trail: '#a9d287',
    dust: '#d2db92',
    rock: ['#637774', '#a7a88a', '#fbe0ab'],
    leaves: ['#136855', '#18946b', '#77d76b'],
    flower: '#fffaba',
    crown: 'fan',
  },
  dilophosaurus: {
    floor: '#63b98b',
    bed: '#4aa688',
    trail: '#8fc87c',
    dust: '#e9d688',
    rock: ['#5c6571', '#8d8992', '#d3bead'],
    leaves: ['#155650', '#20835a', '#78c755'],
    flower: '#ff7664',
    crown: 'fern',
  },
  velociraptor: {
    floor: '#eab178',
    bed: '#d88d59',
    trail: '#f4c47a',
    dust: '#ffe29d',
    rock: ['#924e49', '#ca6043', '#f99252'],
    leaves: ['#196659', '#338b6e', '#88bd72'],
    flower: '#ffb727',
    crown: 'fan',
  },
  tyrannosaurus: {
    floor: '#9ab788',
    bed: '#719b71',
    trail: '#c6bc89',
    dust: '#e1cb99',
    rock: ['#4c505b', '#676c73', '#99918b'],
    leaves: ['#195f59', '#388060', '#79ad54'],
    flower: '#ff5d30',
    crown: 'pine',
  },
  compy: {
    floor: '#aed693',
    bed: '#89c586',
    trail: '#d1db8c',
    dust: '#ffe9ac',
    rock: ['#927858', '#beaa74', '#efd99a'],
    leaves: ['#1c755b', '#38a669', '#9cdb61'],
    flower: '#ff9685',
    crown: 'orchard',
  },
}

// Inclined strata. Reverse the cant of adjacent plates.
export function crag(m: Cut, p: Palette, h: number, r: number, tilt: number) {
  const lean = tilt * r * 0.28
  m.lathe(
    (_, j) => p.rock[j]!,
    [
      [0, r, 0.78 * r],
      [0.29 * h, 0.94 * r, 0.81 * r, lean * 0.4],
      [0.87 * h, 0.68 * r, 0.56 * r, lean],
      [h, 0.53 * r, 0.42 * r, lean - 0.06 * r, -0.05 * r],
    ],
    6,
  )
}

function leaves(m: Cut, p: Palette, n: number, wide: number, high: number, drop: number) {
  for (let i = 0; i < n; i++) {
    const [s, c] = arc(i, n)
    const h = high * (1 + 0.21 * Math.sin(i * 9))
    const w = wide * (0.89 + 0.12 * Math.cos(i * 7))
    const k = (1.21 * w) / n
    const root: V = [0, 0, 0],
      tip: V = [w * s, h - drop, w * c]
    const mid: V = [0.49 * w * s, h, 0.49 * w * c]
    for (const a of [-1, 1]) {
      const edge: V = [mid[0] + a * c * k, h - 0.71 * k, mid[2] - a * s * k]
      m.tri(p.leaves[a === 1 ? 1 : 0]!, root, mid, edge)
      m.tri(p.leaves[a === 1 ? 2 : 1]!, mid, edge, tip)
    }
  }
}

const bark = '#874e37',
  wood = '#eab879'
export function tree(m: Cut, p: Palette, n: number) {
  const lean = 0.72 * Math.sin(n * 31)
  const tall = p.crown === 'pine',
    fan = p.crown === 'fan' || p.crown === 'fern'
  const h = tall ? 6 : fan ? 5.9 : 4
  m.lathe(
    bark,
    [
      [0, 0.52, 0.54],
      [h * 0.52, 0.24, 0.24, lean * 0.35],
      [h, 0.18, 0.17, lean],
    ],
    6,
  )
  if (tall) {
    for (let i = 0; i < 3; i++) {
      const y = 2.3 + 1.62 * i,
        r = 2.54 - 0.52 * i
      m.lathe(
        (k, j) => p.leaves[j ? ((k + i) % 3 === 1 ? 2 : 1) : 0]!,
        [
          [y, r * 0.74, r * 0.74, lean],
          [y + 0.49, r, r, lean],
          [y + 3.25, 0.17, 0.16, lean],
        ],
        7,
      )
    }
  } else if (fan) {
    m.at([lean, h, 0], n, () => {
      if (p.crown === 'fern') {
        leaves(m, p, 13, 3.3, 0.52, 1.27)
        leaves(m, p, 11, 2.28, 1.54, 0.53)
        return
      }
      leaves(m, p, 9, 3.73, 1.08, 2.48)
      leaves(m, p, 6, 2.52, 1.77, 1.06)
    })
  } else {
    for (const s of [-1, 1, 0]) {
      const x = lean + s * 1.62,
        y = h + (s ? s * 0.35 : 1.29)
      const r = p.crown === 'thorn' ? 2.91 : 1.94
      if (s) m.beam(bark, [0, 1.9, 0], [x, y, 0], 0.28)
      m.lathe(
        (_, j) => p.leaves[j]!,
        [
          [y - 0.6, 0.87 * r, 0.58 * r, x],
          [y, r, 0.93 * r, x],
          [y + 0.65, 0.91 * r, 0.81 * r, x],
          [y + 1.13, 0.59 * r, 0.52 * r, x],
        ],
        7,
      )
    }
  }
}

export function rosette(m: Cut, p: Palette, bloom: boolean) {
  const before = m.surface
  // Keep the same survey points on the plan and on foot. The night
  // press lays the three spikes low even at the 1.4× stand.
  m.surface = m.night ? tile.garden : tile.brush
  leaves(m, p, 7, 1.7, 1.13, 0.57)
  if (bloom)
    for (let i = 0; i < 3; i++) {
      const [s, c] = arc(i, 3)
      m.tri(
        m.night ? '#dfa16e' : p.flower,
        [0, 0.58, 0],
        [s * 0.48 + 0.21, 1.77 + i * 0.15, c * 0.53],
        [s * 0.42 - 0.21, 1.52, c * 0.42],
      )
    }
  m.surface = before
}

export function snag(m: Cut, fallen: boolean) {
  m.at(
    [0, fallen ? 0.76 : 0, 0],
    0,
    () => {
      m.lathe(
        (i, j) => (j === 2 || (i === 1 && j) ? wood : bark),
        [
          [0, 0.83, 0.76],
          [0.87, 0.57, 0.57],
          [4.9, 0.49, 0.46, 0.21],
          [5.13, 0.4, 0.39, 0.19],
        ],
        7,
      )
      m.beam(bark, [0.2, 2.46, 0], [1.5, 3.33, 0.46], 0.38)
      m.beam(wood, [1.5, 3.33, 0.46], [1.93, 3.84, 0.42], 0.26)
      for (let i = 0; i < 3; i++)
        m.tri(wood, [0.09, 2.3 - i * 0.29, 0.54], [0.36, 2.29 - i * 0.29, 0.51], [0.57, 2.76 - i * 0.29, 0.29])
    },
    1,
    0,
    fallen ? 1.52 : 0,
  )
}

// A length of spine with curved ivory ribs, picked clean.
export function ribs(m: Cut) {
  m.box('#e1b988', 0, 0.21, 0, 0.32, 0.42, 3.4)
  for (let j = 0; j < 5; j++) {
    const z = 1.35 - j * 0.65,
      a = 1.16 - 0.15 * Math.abs(j - 2)
    for (const s of [-1, 1]) {
      const edge = (x: number, y: number, dz: number): V => [a * s * x, y * a, z + dz]
      const pts = [
        [0, 0.2],
        [0.83, 0.42],
        [1.04, 1.11],
        [0.68, 1.53],
        [0.2, 1.67],
      ] as const
      for (let i = 1; i < pts.length; i++) {
        const [x, y] = pts[i - 1]!,
          [u, v] = pts[i]!
        m.quad(paper, edge(x, y, 0), edge(x, y, 0.22), edge(u, v, 0.16), edge(u, v, 0))
        m.quad('#caab7e', edge(x, y, 0), edge(x - 0.14, y + 0.04, 0), edge(u - 0.14, v + 0.04, 0), edge(u, v, 0))
      }
    }
  }
}

export function feeder(m: Cut, species: Resident) {
  const tall = species === 'diplodocus'
  const meat = ['tyrannosaurus', 'velociraptor', 'dilophosaurus', 'compy'].includes(species)
  const y = tall ? 3.7 : 0.73
  for (const s of [-1, 1]) {
    m.box(sea, s * 1.56, y / 2, 0, 0.34, y, 1.68)
    m.box(gold, s * 1.56, y - 0.26, 0, 0.39, 0.23, 1.72)
  }
  m.box('#35686a', 0, y, 0, 4.5, 0.46, 1.97)
  m.box(paper, 0, y + 0.24, 0, 4.68, 0.12, 2.15)
  m.box('#915532', 0, y + 0.306, 0, 4.25, 0.045, 1.7)
  if (meat) {
    for (let i = -1; i <= 1; i++) {
      m.lathe(
        (_, j) => (j ? '#ed8c63' : '#be4640'),
        [
          [y + 0.32, 0.66, 0.61, i * 1.24],
          [y + 0.68, 0.62, 0.56, i * 1.26],
          [y + 0.8, 0.48, 0.4, i * 1.27],
        ],
        6,
      )
      m.disc(paper, i * 1.27, y + 0.81, 0.08, 0.2, 0.21, 6)
    }
  } else {
    for (let i = -1; i <= 1; i++) {
      m.box(i ? '#e9ac36' : '#9fb84f', 1.33 * i, y + 0.67, 0, 1.26, 0.67, 1.48)
      for (const x of [-0.39, 0.39]) m.box(i ? lemon : '#6a952c', x + 1.33 * i, y + 0.69, 0, 0.14, 0.71, 1.53)
    }
    if (tall) m.at([0, y + 1, 0], 0, () => leaves(m, habitats.diplodocus, 8, 2, 1.38, 0.36))
  }
}
