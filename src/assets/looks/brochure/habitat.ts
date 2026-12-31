// Draw in local metres. The caller puts these on the rear bank, clear of
// the animal's floor. Only the flat, grazed plants repeat in the foreground.
import { arc, type Cut, gold, growing, loft, lemon, paper, sea, tile, type V } from './ink.ts'
import type { Resident } from './exhibits.ts'

type Cluster = 'fan' | 'pine' | 'fern' | 'thorn' | 'orchard'
type Palette = {
  floor: string
  bed: string
  trail: string
  dust: string
  light: string
  shade: string
  rock: readonly string[]
  leaves: readonly string[]
  flower: string
  crown: Cluster
}
export const habitats: Record<Resident, Palette> = {
  gallimimus: {
    floor: '#efbc43',
    bed: '#cd9a35',
    trail: '#ffd366',
    dust: '#ffefa0',
    light: '#fbd857',
    shade: '#d5bb42',
    rock: ['#a26247', '#d38452', '#ffc079'],
    leaves: ['#467b48', '#81a841', '#ced860'],
    flower: '#fff0c2',
    crown: 'thorn',
  },
  stegosaurus: {
    floor: '#64cf48',
    bed: '#32a550',
    trail: '#a1df54',
    dust: '#efd160',
    light: '#82de50',
    shade: '#50ba4c',
    rock: ['#855e58', '#c07d61', '#efa879'],
    leaves: ['#216957', '#319366', '#73be56'],
    flower: '#ff793a',
    crown: 'pine',
  },
  triceratops: {
    floor: '#b2d839',
    bed: '#88bc2e',
    trail: '#f39b46',
    dust: '#ffe580',
    light: '#c8e747',
    shade: '#a1c82e',
    rock: ['#925441', '#c6744a', '#ffb673'],
    leaves: ['#275f51', '#458859', '#99be52'],
    flower: lemon,
    crown: 'thorn',
  },
  diplodocus: {
    floor: '#39d68b',
    bed: '#2baf7d',
    trail: '#89e26b',
    dust: '#f5db69',
    light: '#5ce599',
    shade: '#29c586',
    rock: ['#637774', '#a7a88a', '#fbe0ab'],
    leaves: ['#136855', '#18946b', '#77d76b'],
    flower: '#fffaba',
    crown: 'fan',
  },
  dilophosaurus: {
    floor: '#28c575',
    bed: '#148b5c',
    trail: '#76db69',
    dust: '#efe05c',
    light: '#3cd580',
    shade: '#17b474',
    rock: ['#5c6571', '#8d8992', '#d3bead'],
    leaves: ['#155650', '#20835a', '#78c755'],
    flower: '#ff7664',
    crown: 'fern',
  },
  velociraptor: {
    floor: '#f6a04d',
    bed: '#d47632',
    trail: '#ffc146',
    dust: '#ffe595',
    light: '#ffb54e',
    shade: '#ed8e3a',
    rock: ['#924e49', '#ca6043', '#f99252'],
    leaves: ['#196659', '#338b6e', '#88bd72'],
    flower: '#ffb727',
    crown: 'fan',
  },
  tyrannosaurus: {
    floor: '#74ce69',
    bed: '#4c9f5f',
    trail: '#e69249',
    dust: '#ffc365',
    light: '#8cda6c',
    shade: '#62bb67',
    rock: ['#4c505b', '#676c73', '#99918b'],
    leaves: ['#195f59', '#388060', '#79ad54'],
    flower: '#ff5d30',
    crown: 'pine',
  },
  compy: {
    floor: '#96e152',
    bed: '#66bb4c',
    trail: '#cdf158',
    dust: '#ffd262',
    light: '#acf161',
    shade: '#80d451',
    rock: ['#927858', '#beaa74', '#efd99a'],
    leaves: ['#1c755b', '#38a669', '#9cdb61'],
    flower: '#ff9685',
    crown: 'orchard',
  },
}

// Inclined strata. Reverse the cant of adjacent plates.
export function crag(m: Cut, p: Pick<Palette, 'rock'>, h: number, r: number, tilt: number) {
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

export const leaves = growing(function leaves(m: Cut, p: Pick<Palette, 'leaves'>, n: number, wide: number, high: number, drop: number) {
  for (let i = 0; i < n; i++) {
    const [s, c] = arc(i, n)
    const h = high * (1 + 0.21 * Math.sin(i * 9))
    const w = wide * (0.89 + 0.12 * Math.cos(i * 7))
    const k = ((wide > 2 ? 2.3 : 1.21) * w) / n
    const root: V = [0, 0, 0],
      tip: V = [w * s, h - drop, w * c]
    const mid: V = [0.49 * w * s, h, 0.49 * w * c]
    for (const a of [-1, 1]) {
      const edge: V = [mid[0] + a * c * k, h - 0.71 * k, mid[2] - a * s * k]
      m.tri(p.leaves[a === 1 ? 1 : 0]!, root, mid, edge)
      m.tri(p.leaves[a === 1 ? 2 : 1]!, mid, edge, tip)
    }
  }
})

const bark = '#874e37',
  wood = '#eab879'
export const tree = growing(function tree(m: Cut, p: Palette, n: number) {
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
        leaves(m, p, 10, 4.1, 0.52, 1.27)
        leaves(m, p, 7, 2.92, 1.54, 0.53)
        return
      }
      leaves(m, p, 9, 4.32, 1.08, 2.48)
      leaves(m, p, 6, 3.15, 1.77, 1.06)
    })
  } else {
    for (const s of [-1, 1]) {
      const x = lean + s * 1.62,
        y = h + s * 0.51
      const r = p.crown === 'thorn' ? 3.36 : 2.64
      m.beam(bark, [0, 1.9, 0], [x, y, 0], 0.28)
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
})

export const rosette = growing(function rosette(m: Cut, p: Palette, bloom: boolean) {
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
})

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
        m.tri(
          wood,
          [0.09, 2.3 - i * 0.29, 0.54],
          [0.36, 2.29 - i * 0.29, 0.51],
          [0.57, 2.76 - i * 0.29, 0.29],
        )
    },
    1,
    0,
    fallen ? 1.52 : 0,
  )
}

// Knuckles on both sides of a pale shaft, also used for picked bones.
export function bone(m: Cut) {
  m.post(paper, 0, 0, 0, 0.19, 2.15, 0.18, 6)
  for (const s of [-1, 1])
    for (const u of [-1, 1]) m.post(s === u ? paper : '#ffe3ac', s * 0.17, u * 1.12, 0, 0.265, 0.44, 0.26, 5)
}

export function carnivore(species: Resident) {
  return ['tyrannosaurus', 'velociraptor', 'dilophosaurus', 'compy'].includes(species)
}

// One bone-in joint, tipped up on a butcher's block. Two cuts of light
// across the fat cap give the red meat a round shoulder even on the plan.
export function haunch(m: Cut) {
  m.at([0.76, 1.44, 0], 0, () => bone(m), 1, -1.04)
  m.at(
    [-0.45, 0.98, 0],
    0,
    () => {
      m.lathe(
        (i, j) => (j === 2 ? '#f49264' : j === 0 ? '#9c3040' : i < 2 ? '#ff6843' : '#db3644'),
        [
          [-0.88, 0.49, 0.57],
          [-0.48, 1.03, 0.98],
          [0.35, 0.94, 0.86],
          [0.83, 0.49, 0.43],
        ],
        8,
      )
      m.lathe(
        '#fff0b4',
        [
          [0.72, 0.57, 0.49],
          [0.85, 0.51, 0.47],
        ],
        8,
      )
    },
    1,
    -1.04,
  )
}

export function browse(m: Cut) {
  for (const x of [-1.21, 0.53, 1.31])
    m.at([x, 0, 0], x, () => leaves(m, habitats.diplodocus, 7, 1.9, 1.83, 0.86))
}

export function feeder(m: Cut, species: Resident) {
  if (carnivore(species)) {
    m.lathe(
      (_, j) => (j === 0 ? '#793e2b' : '#d48a40'),
      [
        [0, 1.49, 1.09],
        [0.49, 1.73, 1.23],
        [0.66, 1.65, 1.17],
      ],
      8,
    )
    m.at([0, 0.62, 0], 0, () => haunch(m))
    return
  }
  const tall = species === 'diplodocus'
  const y = tall ? 4.1 : 0.96
  for (const s of [-1, 1]) {
    m.box(sea, 1.73 * s, y / 2, 0, 0.32, y, 0.61)
    m.box(gold, 1.73 * s, y - 0.29, 0, 0.38, 0.21, 0.66)
    for (const x of [-1.73, 0, 1.73]) m.beam(bark, [x, y - 0.25, -0.08 * s], [x, y + 1.19, s * 1.22], 0.17)
    m.box(wood, 0, y + 0.9, s * 0.98, 4.24, 0.22, 0.23)
  }
  m.box(bark, 0, y, 0, 4.25, 0.28, 1.05)
  if (tall) {
    m.at([0, y + 0.38, 0], 0, () => browse(m))
  } else {
    for (const x of [-0.98, 0.98]) {
      m.at([x, y + 0.88, 0], 0.16, () => {
        loft(
          m,
          [
            [-0.8, 0, 0.65, 0.55],
            [0.8, 0, 0.82, 0.76],
          ],
          (_, i) => (i % 2 ? lemon : '#ffbf31'),
          7,
        )
        for (const s of [-1, 1]) m.beam(lemon, [0, 0.45, 0], [0.99 * s, 1.33, 0.43 * s], 0.15)
      })
    }
  }
}
